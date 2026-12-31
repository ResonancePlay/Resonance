import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const REGISTRATIONS_FILE = path.resolve(DATA_DIR, 'registrations.json');

const MAX_STORED_REGISTRATIONS = 5000;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_PER_IP = 8;

const ipAttempts = new Map<string, number[]>();
let isFlushingQueue = false;

export interface PlayerRegistrationInput {
  nickname: unknown;
  phone: unknown;
  countryCode?: unknown;
  countryName?: unknown;
  gender?: unknown;
  ageConfirmed13Plus?: unknown;
  authMethod?: unknown;
  phoneVerified?: unknown;
  email?: unknown;
  playerId?: unknown;
  locale?: unknown;
}

export interface StoredRegistration {
  id: string;
  playerId: string;
  nickname: string;
  countryCode: string;
  countryName: string;
  phone: string;
  gender?: 'male' | 'female';
  ageConfirmed13Plus?: boolean;
  authMethod?: 'phone' | 'google' | 'apple';
  phoneVerified?: boolean;
  email?: string;
  locale: 'en' | 'ar' | 'pl' | 'es';
  createdAt: string;
  emailSent: boolean;
  deliveryMode: 'resend' | 'smtp' | 'queued';
}

export interface RegistrationResult {
  ok: true;
  nickname: string;
  countryCode: string;
  phone: string;
  gender?: 'male' | 'female';
  ageConfirmed13Plus: boolean;
  authMethod: 'phone' | 'google' | 'apple';
  phoneVerified: boolean;
  email?: string;
  emailSent: boolean;
}

/** Returns the notification recipient, or '' when OWNER_EMAIL is unset or invalid. */
function getOwnerEmail(): string {
  const raw = String(process.env.OWNER_EMAIL || '').trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return raw;
  return '';
}

function stripControls(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F\r\n]/g, '');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const key = (ip || 'unknown').slice(0, 64);
  const existing = (ipAttempts.get(key) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (existing.length >= RATE_LIMIT_MAX_PER_IP) {
    ipAttempts.set(key, existing);
    return true;
  }
  existing.push(now);
  ipAttempts.set(key, existing);

  if (ipAttempts.size > 2000) {
    for (const [k, timestamps] of ipAttempts.entries()) {
      if (timestamps.every((ts) => now - ts >= RATE_LIMIT_WINDOW_MS)) {
        ipAttempts.delete(k);
      }
    }
  }
  return false;
}

export function isNicknameTaken(rawNickname: string, excludePlayerId?: string): boolean {
  const cleaned = stripControls(String(rawNickname || '')).trim().toLowerCase();
  if (cleaned.length < 2) return false;
  const exclude = String(excludePlayerId || '').trim();
  for (const rec of readRegistrations()) {
    if (exclude && rec.playerId === exclude) continue;
    if (String(rec.nickname || '').trim().toLowerCase() === cleaned) return true;
  }
  return false;
}

export function validateRegistrationInput(input: PlayerRegistrationInput): {
  nickname: string;
  countryCode: string;
  countryName: string;
  phone: string;
  gender: 'male' | 'female';
  ageConfirmed13Plus: boolean;
  authMethod: 'phone' | 'google' | 'apple';
  phoneVerified: boolean;
  email?: string;
  playerId: string;
  locale: 'en' | 'ar' | 'pl' | 'es';
} {
  if (typeof input?.nickname !== 'string' || typeof input?.phone !== 'string') {
    throw Object.assign(new Error('Please enter both your username and phone number.'), {
      statusCode: 400,
    });
  }

  const nickname = stripControls(input.nickname).trim().slice(0, 24);
  if (nickname.length < 2) {
    throw Object.assign(new Error('Username must be at least 2 characters.'), {
      statusCode: 400,
    });
  }

  const rawPhone = stripControls(input.phone).trim();
  if (!/^[+\d\s().-]+$/.test(rawPhone)) {
    throw Object.assign(new Error('Please enter a valid phone number.'), {
      statusCode: 400,
    });
  }
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 18) {
    throw Object.assign(new Error('Phone number must have between 7 and 16 digits.'), {
      statusCode: 400,
    });
  }
  const phone = rawPhone.slice(0, 28);

  const rawGender = typeof input.gender === 'string' ? input.gender.trim().toLowerCase() : '';
  if (rawGender !== 'male' && rawGender !== 'female') {
    throw Object.assign(new Error('Please select Male or Female.'), {
      statusCode: 400,
    });
  }
  const gender: 'male' | 'female' = rawGender;

  if (input.ageConfirmed13Plus !== true) {
    throw Object.assign(new Error('Please confirm that you are 13 years or older.'), {
      statusCode: 400,
    });
  }

  const authMethod: 'phone' | 'google' | 'apple' =
    input.authMethod === 'google' || input.authMethod === 'apple' ? input.authMethod : 'phone';

  const phoneVerified = input.phoneVerified === true;

  const rawEmail = typeof input.email === 'string' ? stripControls(input.email).trim().slice(0, 120) : '';
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : undefined;

  const rawCountryCode =
    typeof input.countryCode === 'string' ? stripControls(input.countryCode).trim() : '';
  const countryCode = /^\+\d{1,5}$/.test(rawCountryCode) ? rawCountryCode : '';

  const countryName =
    typeof input.countryName === 'string'
      ? stripControls(input.countryName).trim().slice(0, 60)
      : '';

  const playerId =
    typeof input.playerId === 'string'
      ? input.playerId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)
      : 'unknown';

  const locale: 'en' | 'ar' | 'pl' | 'es' =
    input.locale === 'ar' || input.locale === 'pl' || input.locale === 'es' ? input.locale : 'en';

  return {
    nickname,
    countryCode,
    countryName,
    phone,
    gender,
    ageConfirmed13Plus: true,
    authMethod,
    phoneVerified,
    email,
    playerId: playerId || 'unknown',
    locale,
  };
}

function getSafeStorePath(): string | null {
  const resolved = path.resolve(REGISTRATIONS_FILE);
  if (!resolved.startsWith(DATA_DIR + path.sep)) return null;
  return resolved;
}

function readRegistrations(): StoredRegistration[] {
  try {
    const resolved = getSafeStorePath();
    if (!resolved || !fs.existsSync(resolved)) return [];
    const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRegistrations(records: StoredRegistration[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const resolved = getSafeStorePath();
    if (!resolved) return;
    const trimmed =
      records.length > MAX_STORED_REGISTRATIONS
        ? records.slice(-MAX_STORED_REGISTRATIONS)
        : records;
    fs.writeFileSync(resolved, JSON.stringify(trimmed, null, 2), { encoding: 'utf8', mode: 0o600 });
  } catch {
    // Do not crash registration flow if ephemeral disk rejects writes
  }
}

function buildMailContent(record: {
  nickname: string;
  countryName: string;
  countryCode: string;
  phone: string;
  gender?: 'male' | 'female';
  ageConfirmed13Plus?: boolean;
  authMethod?: 'phone' | 'google' | 'apple';
  phoneVerified?: boolean;
  email?: string;
  locale: string;
  createdAt: string;
}) {
  const countryLabel = record.countryName
    ? `${record.countryName}${record.countryCode ? ` (${record.countryCode})` : ''}`
    : record.countryCode || 'Unknown';
  const genderLabel = record.gender
    ? record.gender === 'male'
      ? 'Male'
      : 'Female'
    : 'Not provided';
  const authLabel = record.authMethod ? record.authMethod.toUpperCase() : 'PHONE';
  const verifiedLabel = record.phoneVerified ? 'Yes (OTP verified)' : 'No';
  const ageLabel = record.ageConfirmed13Plus ? 'Confirmed (13+)' : 'Not provided';

  const subject = `Resonance — New Player Joined: ${stripControls(record.nickname)}`;
  const text = [
    'A new player joined Resonance.',
    '',
    `Username: ${record.nickname}`,
    `Sign-In Method: ${authLabel}`,
    `Phone Number: ${record.phone} (Verified: ${verifiedLabel})`,
    ...(record.email ? [`Email: ${record.email}`] : []),
    `Gender: ${genderLabel}`,
    `Age 13+ Confirmed: ${ageLabel}`,
    `Country (Auto-detected): ${countryLabel}`,
    `Language (Auto-detected): ${record.locale.toUpperCase()}`,
    `Joined At: ${record.createdAt}`,
  ].join('\n');

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;background:#0e1116;color:#f1f5f9;padding:24px;border-radius:12px;max-width:480px">
      <h2 style="margin:0 0 12px;color:#e5a93b">New Player Joined Resonance</h2>
      <p style="margin:6px 0"><strong>Username:</strong> ${escapeHtml(record.nickname)}</p>
      <p style="margin:6px 0"><strong>Sign-In Method:</strong> ${escapeHtml(authLabel)}</p>
      <p style="margin:6px 0"><strong>Phone Number:</strong> ${escapeHtml(record.phone)} (${escapeHtml(verifiedLabel)})</p>
      ${record.email ? `<p style="margin:6px 0"><strong>Email:</strong> ${escapeHtml(record.email)}</p>` : ''}
      <p style="margin:6px 0"><strong>Gender:</strong> ${escapeHtml(genderLabel)}</p>
      <p style="margin:6px 0"><strong>Age 13+:</strong> ${escapeHtml(ageLabel)}</p>
      <p style="margin:6px 0"><strong>Country (Auto-detected):</strong> ${escapeHtml(countryLabel)}</p>
      <p style="margin:6px 0"><strong>Language (Auto-detected):</strong> ${escapeHtml(record.locale.toUpperCase())}</p>
      <p style="margin:12px 0 0;font-size:12px;color:#94a3b8">Joined at ${escapeHtml(record.createdAt)}</p>
    </div>
  `.trim();

  return { subject, text, html };
}

async function sendViaResend(
  ownerEmail: string,
  subject: string,
  text: string,
  html: string
): Promise<boolean> {
  const apiKey = String(process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return false;
  const from =
    String(process.env.SMTP_FROM || '').trim() || 'Resonance <onboarding@resend.dev>';

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [ownerEmail],
      subject,
      text,
      html,
    }),
  });
  return response.ok;
}

async function sendViaSmtp(
  ownerEmail: string,
  subject: string,
  text: string,
  html: string
): Promise<boolean> {
  const host = String(process.env.SMTP_HOST || '').trim();
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').trim();
  if (!host || !user || !pass) return false;

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = port === 465;
  const from = String(process.env.SMTP_FROM || '').trim() || user;

  const transporter = nodemailer.createTransport({
    host,
    port: Number.isFinite(port) ? port : 587,
    secure,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  await transporter.sendMail({
    from,
    to: ownerEmail,
    subject,
    text,
    html,
  });
  return true;
}

async function tryDeliverEmail(record: {
  nickname: string;
  countryName: string;
  countryCode: string;
  phone: string;
  gender?: 'male' | 'female';
  ageConfirmed13Plus?: boolean;
  authMethod?: 'phone' | 'google' | 'apple';
  phoneVerified?: boolean;
  email?: string;
  locale: string;
  createdAt: string;
}): Promise<{ emailSent: boolean; deliveryMode: 'resend' | 'smtp' | 'queued' }> {
  const ownerEmail = getOwnerEmail();
  if (!ownerEmail) return { emailSent: false, deliveryMode: 'queued' };
  const { subject, text, html } = buildMailContent(record);

  if (String(process.env.RESEND_API_KEY || '').trim()) {
    try {
      const ok = await sendViaResend(ownerEmail, subject, text, html);
      if (ok) return { emailSent: true, deliveryMode: 'resend' };
    } catch {
      // fall through to SMTP or queued retry
    }
  }

  if (
    String(process.env.SMTP_HOST || '').trim() &&
    String(process.env.SMTP_USER || '').trim() &&
    String(process.env.SMTP_PASS || '').trim()
  ) {
    try {
      const ok = await sendViaSmtp(ownerEmail, subject, text, html);
      if (ok) return { emailSent: true, deliveryMode: 'smtp' };
    } catch {
      // fall through to queued retry
    }
  }

  return { emailSent: false, deliveryMode: 'queued' };
}

export function isEmailDeliveryConfigured(): boolean {
  if (!getOwnerEmail()) return false;
  const hasResend = Boolean(String(process.env.RESEND_API_KEY || '').trim());
  const hasSmtp = Boolean(
    String(process.env.SMTP_HOST || '').trim() &&
      String(process.env.SMTP_USER || '').trim() &&
      String(process.env.SMTP_PASS || '').trim()
  );
  return hasResend || hasSmtp;
}

/** Automatically retries any queued registrations once email credentials are configured. */
export async function flushPendingRegistrationEmails(): Promise<number> {
  if (isFlushingQueue || !isEmailDeliveryConfigured()) return 0;
  isFlushingQueue = true;
  let deliveredCount = 0;
  try {
    const records = readRegistrations();
    let dirty = false;
    for (const rec of records) {
      if (rec.emailSent) continue;
      const result = await tryDeliverEmail(rec);
      if (result.emailSent) {
        rec.emailSent = true;
        rec.deliveryMode = result.deliveryMode;
        deliveredCount += 1;
        dirty = true;
      } else {
        // Avoid hammering provider if credentials are failing
        break;
      }
    }
    if (dirty) writeRegistrations(records);
  } finally {
    isFlushingQueue = false;
  }
  return deliveredCount;
}

export async function registerPlayerAndNotify(
  input: PlayerRegistrationInput
): Promise<RegistrationResult> {
  const {
    nickname,
    countryCode,
    countryName,
    phone,
    gender,
    ageConfirmed13Plus,
    authMethod,
    phoneVerified,
    email,
    playerId,
    locale,
  } = validateRegistrationInput(input);

  if (isNicknameTaken(nickname, playerId)) {
    throw Object.assign(
      new Error('That username is already taken. Please choose another one.'),
      { statusCode: 409 }
    );
  }

  const createdAt = new Date().toISOString();
  const delivery = await tryDeliverEmail({
    nickname,
    countryName,
    countryCode,
    phone,
    gender,
    ageConfirmed13Plus,
    authMethod,
    phoneVerified,
    email,
    locale,
    createdAt,
  });

  const records = readRegistrations();
  records.push({
    id: `reg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    playerId,
    nickname,
    countryCode,
    countryName,
    phone,
    gender,
    ageConfirmed13Plus,
    authMethod,
    phoneVerified,
    email,
    locale,
    createdAt,
    emailSent: delivery.emailSent,
    deliveryMode: delivery.deliveryMode,
  });
  writeRegistrations(records);

  return {
    ok: true,
    nickname,
    countryCode,
    phone,
    gender,
    ageConfirmed13Plus,
    authMethod,
    phoneVerified,
    email,
    emailSent: delivery.emailSent,
  };
}

export function deletePlayerRegistration(playerId: string): number {
  const cleanedId = String(playerId || '').trim();
  if (!cleanedId || cleanedId === 'unknown') return 0;
  const records = readRegistrations();
  const remaining = records.filter((r) => r.playerId !== cleanedId);
  const removed = records.length - remaining.length;
  if (removed > 0) {
    writeRegistrations(remaining);
  }
  return removed;
}

export function getRecentRegisteredPlayers(
  windowMs: number
): Array<{ playerId: string; nickname: string; lastActiveAt: number }> {
  const cutoff = Date.now() - Math.max(0, windowMs);
  const latest = new Map<string, { playerId: string; nickname: string; lastActiveAt: number }>();
  for (const r of readRegistrations()) {
    if (!r?.playerId || r.playerId === 'unknown' || !r.nickname) continue;
    const ts = Date.parse(r.createdAt);
    if (!Number.isFinite(ts) || ts < cutoff) continue;
    const prev = latest.get(r.playerId);
    if (!prev || ts > prev.lastActiveAt) {
      latest.set(r.playerId, {
        playerId: r.playerId,
        nickname: r.nickname,
        lastActiveAt: ts,
      });
    }
  }
  return Array.from(latest.values()).sort((a, b) => b.lastActiveAt - a.lastActiveAt);
}
