import crypto from 'crypto';

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
const PHONE_RATE_WINDOW_MS = 10 * 60 * 1000;
const PHONE_RATE_MAX = 5;
const TOKEN_TTL_MS = 20 * 60 * 1000;

export type AuthMethod = 'phone' | 'google' | 'apple';

interface OtpChallenge {
  id: string;
  phone: string;
  salt: string;
  codeHash: Buffer;
  attempts: number;
  expiresAt: number;
  createdAt: number;
}

const challenges = new Map<string, OtpChallenge>();
const phoneAttempts = new Map<string, number[]>();

// Ephemeral in-memory signing secret fallback when AUTH_SESSION_SECRET is not set
const signingSecret =
  String(process.env.AUTH_SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

export function getAuthProviderConfig() {
  const twilioSid = String(process.env.TWILIO_ACCOUNT_SID || '').trim();
  const twilioToken = String(process.env.TWILIO_AUTH_TOKEN || '').trim();
  const twilioFrom = String(process.env.TWILIO_FROM_NUMBER || '').trim();
  const smsConfigured = Boolean(twilioSid && twilioToken && twilioFrom);
  const googleClientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  const appleClientId = String(process.env.APPLE_CLIENT_ID || '').trim();
  const isProd = process.env.NODE_ENV === 'production';

  return {
    smsConfigured,
    previewOtpEnabled: !smsConfigured && !isProd,
    googleConfigured: Boolean(googleClientId),
    googleClientId: googleClientId || undefined,
    appleConfigured: Boolean(appleClientId),
  };
}

export function normalizePhoneForOtp(rawPhone: string): string {
  const trimmed = String(rawPhone || '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!/^[+\d\s().-]+$/.test(trimmed)) return '';
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 18) return '';
  return `+${digits}`;
}

function hashOtpCode(code: string, salt: string): Buffer {
  return crypto.scryptSync(code, salt, 32);
}

function cleanupExpiredChallenges(now = Date.now()): void {
  for (const [id, ch] of challenges.entries()) {
    if (now > ch.expiresAt) challenges.delete(id);
  }
  if (phoneAttempts.size > 2000) {
    for (const [key, list] of phoneAttempts.entries()) {
      if (list.every((ts) => now - ts >= PHONE_RATE_WINDOW_MS)) {
        phoneAttempts.delete(key);
      }
    }
  }
}

function isPhoneRateLimited(phone: string, now = Date.now()): { limited: boolean; retryAfterSec?: number } {
  const existing = (phoneAttempts.get(phone) || []).filter((ts) => now - ts < PHONE_RATE_WINDOW_MS);
  if (existing.length > 0 && now - existing[existing.length - 1] < OTP_RESEND_COOLDOWN_MS) {
    const retryAfterSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing[existing.length - 1])) / 1000);
    phoneAttempts.set(phone, existing);
    return { limited: true, retryAfterSec };
  }
  if (existing.length >= PHONE_RATE_MAX) {
    phoneAttempts.set(phone, existing);
    return { limited: true, retryAfterSec: 60 };
  }
  existing.push(now);
  phoneAttempts.set(phone, existing);
  return { limited: false };
}

async function sendTwilioSms(toPhone: string, code: string): Promise<boolean> {
  const sid = String(process.env.TWILIO_ACCOUNT_SID || '').trim();
  const token = String(process.env.TWILIO_AUTH_TOKEN || '').trim();
  const from = String(process.env.TWILIO_FROM_NUMBER || '').trim();
  if (!sid || !token || !from) return false;

  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;
  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const body = new URLSearchParams({
    To: toPhone,
    From: from,
    Body: `Your Resonance verification code is ${code}. It expires in 5 minutes.`,
  });

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });
  return resp.ok;
}

export interface SendOtpResult {
  ok: true;
  challengeId: string;
  expiresInSeconds: number;
  smsSent: boolean;
  previewCode?: string;
}

export async function createAndSendOtpChallenge(rawPhone: string): Promise<SendOtpResult> {
  const now = Date.now();
  cleanupExpiredChallenges(now);

  const normalizedPhone = normalizePhoneForOtp(rawPhone);
  if (!normalizedPhone) {
    throw Object.assign(new Error('Please enter a valid phone number.'), { statusCode: 400 });
  }

  const rate = isPhoneRateLimited(normalizedPhone, now);
  if (rate.limited) {
    throw Object.assign(
      new Error(`Please wait ${rate.retryAfterSec || 30}s before requesting another code.`),
      { statusCode: 429 }
    );
  }

  const config = getAuthProviderConfig();
  if (!config.smsConfigured && !config.previewOtpEnabled) {
    throw Object.assign(
      new Error('SMS verification is not configured on this server yet.'),
      { statusCode: 503 }
    );
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const salt = crypto.randomBytes(16).toString('hex');
  const codeHash = hashOtpCode(code, salt);
  const id = `otp-${crypto.randomBytes(12).toString('hex')}`;

  challenges.set(id, {
    id,
    phone: normalizedPhone,
    salt,
    codeHash,
    attempts: 0,
    createdAt: now,
    expiresAt: now + OTP_TTL_MS,
  });

  if (config.smsConfigured) {
    let sent = false;
    try {
      sent = await sendTwilioSms(normalizedPhone, code);
    } catch {
      sent = false;
    }
    if (!sent) {
      challenges.delete(id);
      throw Object.assign(
        new Error('Could not send verification SMS right now. Please try again.'),
        { statusCode: 502 }
      );
    }
    return {
      ok: true,
      challengeId: id,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      smsSent: true,
    };
  }

  return {
    ok: true,
    challengeId: id,
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    smsSent: false,
    previewCode: code,
  };
}

export interface VerificationTokenPayload {
  method: AuthMethod;
  phone?: string;
  email?: string;
  sub?: string;
  exp: number;
}

export function signVerificationToken(payload: Omit<VerificationTokenPayload, 'exp'>): string {
  const fullPayload: VerificationTokenPayload = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', signingSecret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyVerificationToken(token: unknown): VerificationTokenPayload | null {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto.createHmac('sha256', signingSecret).update(encoded).digest();
  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(providedSig, 'base64url');
  } catch {
    return null;
  }
  if (actualSig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(actualSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as VerificationTokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    if (parsed.method !== 'phone' && parsed.method !== 'google' && parsed.method !== 'apple') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function verifyOtpChallenge(
  challengeId: unknown,
  rawCode: unknown
): { ok: true; phone: string; verificationToken: string } {
  const id = typeof challengeId === 'string' ? challengeId.trim() : '';
  const code = typeof rawCode === 'string' ? rawCode.replace(/\D/g, '').trim() : '';
  if (!id || !/^\d{6}$/.test(code)) {
    throw Object.assign(new Error('Please enter the 6-digit verification code.'), {
      statusCode: 400,
    });
  }

  const ch = challenges.get(id);
  if (!ch || Date.now() > ch.expiresAt) {
    if (ch) challenges.delete(id);
    throw Object.assign(new Error('Verification code expired. Please request a new code.'), {
      statusCode: 400,
    });
  }

  ch.attempts += 1;
  const candidateHash = hashOtpCode(code, ch.salt);
  const matches =
    candidateHash.length === ch.codeHash.length &&
    crypto.timingSafeEqual(candidateHash, ch.codeHash);

  if (!matches) {
    if (ch.attempts >= OTP_MAX_ATTEMPTS) {
      challenges.delete(id);
      throw Object.assign(
        new Error('Too many incorrect attempts. Please request a new code.'),
        { statusCode: 429 }
      );
    }
    throw Object.assign(new Error('Incorrect verification code. Please try again.'), {
      statusCode: 400,
    });
  }

  challenges.delete(id);
  const verificationToken = signVerificationToken({
    method: 'phone',
    phone: ch.phone,
  });

  return {
    ok: true,
    phone: ch.phone,
    verificationToken,
  };
}

export async function verifyGoogleIdToken(idToken: unknown): Promise<{
  ok: true;
  email: string;
  name: string;
  sub: string;
  verificationToken: string;
}> {
  const expectedAud = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  if (!expectedAud) {
    throw Object.assign(
      new Error('Google Sign-In is not configured on this server yet.'),
      { statusCode: 503 }
    );
  }
  const token = typeof idToken === 'string' ? idToken.trim() : '';
  if (!token || token.length < 40 || token.length > 4096) {
    throw Object.assign(new Error('Invalid Google sign-in token.'), { statusCode: 400 });
  }

  const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw Object.assign(new Error('Google verification failed. Please try again.'), {
      statusCode: 401,
    });
  }
  const data = (await resp.json()) as {
    aud?: string;
    email?: string;
    email_verified?: string;
    name?: string;
    sub?: string;
    exp?: string;
  };
  if (data.aud !== expectedAud || data.email_verified !== 'true' || !data.sub || !data.email) {
    throw Object.assign(new Error('Google account could not be verified.'), { statusCode: 401 });
  }
  const expSec = Number(data.exp);
  if (!Number.isFinite(expSec) || expSec * 1000 < Date.now()) {
    throw Object.assign(new Error('Google sign-in session expired.'), { statusCode: 401 });
  }

  const safeName = String(data.name || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 24);
  const safeEmail = String(data.email).trim().slice(0, 120);

  return {
    ok: true,
    email: safeEmail,
    name: safeName,
    sub: String(data.sub).slice(0, 64),
    verificationToken: signVerificationToken({
      method: 'google',
      email: safeEmail,
      sub: String(data.sub).slice(0, 64),
    }),
  };
}
