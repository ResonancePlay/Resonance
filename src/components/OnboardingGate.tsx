import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Loader2,
  Smartphone,
  User,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppLocale } from '../i18n/translations';
import {
  buildInternationalPhone,
  COUNTRY_DIAL_CODES,
  detectDefaultCountryIso,
} from '../utils/countryCodes';

export type PlayerGender = 'male' | 'female';
export type PlayerAuthMethod = 'phone' | 'google' | 'apple';

export interface PlayerProfile {
  nickname: string;
  countryCode: string;
  phone: string;
  registeredAt: string;
  gender?: PlayerGender;
  ageConfirmed13Plus?: boolean;
  authMethod?: PlayerAuthMethod;
  phoneVerified?: boolean;
  email?: string;
  // Optional profile extras (managed later in the Profile tab)
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
}

const PROFILE_STORAGE_KEY = 'resonance_player_profile_v1';
const DEACTIVATED_STORAGE_KEY = 'resonance_account_deactivated_v1';

export function loadStoredProfile(): PlayerProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    if (
      typeof parsed?.nickname === 'string' &&
      parsed.nickname.trim().length >= 2 &&
      typeof parsed?.phone === 'string' &&
      parsed.phone.replace(/\D/g, '').length >= 7
    ) {
      return {
        nickname: parsed.nickname.trim(),
        countryCode: typeof parsed.countryCode === 'string' ? parsed.countryCode : '',
        phone: parsed.phone.trim(),
        registeredAt:
          typeof parsed.registeredAt === 'string'
            ? parsed.registeredAt
            : new Date().toISOString(),
        gender: parsed.gender === 'male' || parsed.gender === 'female' ? parsed.gender : undefined,
        ageConfirmed13Plus: parsed.ageConfirmed13Plus === true ? true : undefined,
        authMethod:
          parsed.authMethod === 'google' || parsed.authMethod === 'apple' || parsed.authMethod === 'phone'
            ? parsed.authMethod
            : 'phone',
        phoneVerified: parsed.phoneVerified === true,
        email: typeof parsed.email === 'string' ? parsed.email : undefined,
        displayName: typeof parsed.displayName === 'string' ? parsed.displayName : undefined,
        bio: typeof parsed.bio === 'string' ? parsed.bio : undefined,
        avatarUrl: typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function clearStoredProfile(): void {
  try {
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    localStorage.removeItem(DEACTIVATED_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function isAccountDeactivated(): boolean {
  try {
    return localStorage.getItem(DEACTIVATED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAccountDeactivated(deactivated: boolean): void {
  try {
    if (deactivated) localStorage.setItem(DEACTIVATED_STORAGE_KEY, '1');
    else localStorage.removeItem(DEACTIVATED_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

interface AuthProviderConfig {
  smsConfigured: boolean;
  previewOtpEnabled: boolean;
  googleConfigured: boolean;
  googleClientId?: string;
  appleConfigured: boolean;
}

interface OnboardingGateProps {
  playerId: string;
  initialNickname?: string;
  onSelectLocale?: (locale: AppLocale) => void;
  onComplete: (profile: PlayerProfile) => void;
}

const GATE_COPY = {
  en: {
    brand: 'Resonance',
    title: 'Join Resonance',
    subtitle: 'Quick sign-up — takes less than 30 seconds.',
    googleBtn: 'Continue with Google',
    appleBtn: 'Continue with Apple',
    orDivider: 'or use phone number',
    phoneLabel: 'Phone Number',
    countryCodeLabel: 'Country code',
    phonePlaceholder: '600 000 000',
    nicknameLabel: 'Username',
    nicknamePlaceholder: 'e.g. Karim',
    nicknameHint: 'Unique short name shown at tables and in Community.',
    nicknameAvailable: 'Username is available.',
    nicknameTaken: 'Username is already taken. Try another.',
    genderLabel: 'Gender',
    male: 'Male',
    female: 'Female',
    ageLabel: 'I confirm that I am 13 years old or older',
    continuePhone: 'Send Verification Code',
    continueDirect: 'Enter Resonance',
    sending: 'Sending code...',
    otpTitle: 'Verify Your Phone',
    otpSubtitle: (phone: string) => `Enter the 6-digit code sent to ${phone}.`,
    otpLabel: '6-digit verification code',
    otpPlaceholder: '123456',
    previewBanner: (code: string) => `SMS preview mode — your code is ${code}`,
    verifyBtn: 'Verify & Enter',
    verifying: 'Verifying...',
    resendBtn: 'Resend code',
    resendIn: (sec: number) => `Resend in ${sec}s`,
    changeNumber: 'Change phone number',
    errNickname: 'Please enter a username with at least 2 characters.',
    errPhone: 'Please enter a valid phone number.',
    errGender: 'Please select Male or Female.',
    errAge: 'Please confirm that you are 13 years old or older.',
    errOtp: 'Please enter the 6-digit verification code.',
    errServer: 'Could not complete sign-up right now. Please try again.',
    ssoUnavailable: (provider: string) =>
      `${provider} sign-in is not available right now. Please use your phone number below.`,
    ssoSetupBanner: (provider: string, email: string) =>
      `Signed in with ${provider} (${email}). Finish the quick setup below.`,
  },
  es: {
    brand: 'Resonance',
    title: 'Únete a Resonance',
    subtitle: 'Registro rápido en menos de 30 segundos.',
    googleBtn: 'Continuar con Google',
    appleBtn: 'Continuar con Apple',
    orDivider: 'o usa tu teléfono',
    phoneLabel: 'Número de teléfono',
    countryCodeLabel: 'Prefijo de país',
    phonePlaceholder: '600 000 000',
    nicknameLabel: 'Nombre de usuario',
    nicknamePlaceholder: 'ej. Karim',
    nicknameHint: 'Nombre corto único visible en mesas y en Comunidad.',
    nicknameAvailable: 'Nombre disponible.',
    nicknameTaken: 'Este nombre ya está en uso. Elige otro.',
    genderLabel: 'Género',
    male: 'Hombre',
    female: 'Mujer',
    ageLabel: 'Confirmo que tengo 13 años o más',
    continuePhone: 'Enviar código de verificación',
    continueDirect: 'Entrar a Resonance',
    sending: 'Enviando código...',
    otpTitle: 'Verifica tu teléfono',
    otpSubtitle: (phone: string) => `Introduce el código de 6 dígitos enviado a ${phone}.`,
    otpLabel: 'Código de verificación de 6 dígitos',
    otpPlaceholder: '123456',
    previewBanner: (code: string) => `Modo vista previa SMS — tu código es ${code}`,
    verifyBtn: 'Verificar y entrar',
    verifying: 'Verificando...',
    resendBtn: 'Reenviar código',
    resendIn: (sec: number) => `Reenviar en ${sec}s`,
    changeNumber: 'Cambiar número',
    errNickname: 'Introduce un usuario de al menos 2 caracteres.',
    errPhone: 'Introduce un número de teléfono válido.',
    errGender: 'Selecciona Hombre o Mujer.',
    errAge: 'Confirma que tienes 13 años o más.',
    errOtp: 'Introduce el código de 6 dígitos.',
    errServer: 'No se pudo completar el registro. Inténtalo de nuevo.',
    ssoUnavailable: (provider: string) =>
      `El acceso con ${provider} no está disponible ahora mismo. Usa tu número de teléfono abajo.`,
    ssoSetupBanner: (provider: string, email: string) =>
      `Conectado con ${provider} (${email}). Completa los datos rápidos abajo.`,
  },
  ar: {
    brand: 'Resonance',
    title: 'انضم إلى ريزونانس',
    subtitle: 'تسجيل سريع في أقل من 30 ثانية.',
    googleBtn: 'المتابعة باستخدام Google',
    appleBtn: 'المتابعة باستخدام Apple',
    orDivider: 'أو استخدم رقم الهاتف',
    phoneLabel: 'رقم الهاتف',
    countryCodeLabel: 'رمز الدولة',
    phonePlaceholder: '600 000 000',
    nicknameLabel: 'اسم المستخدم',
    nicknamePlaceholder: 'مثال: كريم',
    nicknameHint: 'اسم قصير فريد يظهر على الطاولات وفي المجتمع.',
    nicknameAvailable: 'الاسم متاح.',
    nicknameTaken: 'هذا الاسم مستخدم بالفعل. اختر اسماً آخر.',
    genderLabel: 'الجنس',
    male: 'ذكر',
    female: 'أنثى',
    ageLabel: 'أؤكد أن عمري 13 عاماً أو أكثر',
    continuePhone: 'إرسال رمز التحقق',
    continueDirect: 'الدخول إلى ريزونانس',
    sending: 'جارٍ الإرسال...',
    otpTitle: 'تأكيد رقم الهاتف',
    otpSubtitle: (phone: string) => `أدخل الرمز المكون من 6 أرقام المرسل إلى ${phone}.`,
    otpLabel: 'رمز التحقق من 6 أرقام',
    otpPlaceholder: '123456',
    previewBanner: (code: string) => `وضع معاينة الرسائل — رمزك هو ${code}`,
    verifyBtn: 'تأكيد والدخول',
    verifying: 'جارٍ التحقق...',
    resendBtn: 'إعادة إرسال الرمز',
    resendIn: (sec: number) => `إعادة الإرسال خلال ${sec}ث`,
    changeNumber: 'تغيير رقم الهاتف',
    errNickname: 'يرجى إدخال اسم مستخدم من حرفين على الأقل.',
    errPhone: 'يرجى إدخال رقم هاتف صحيح.',
    errGender: 'يرجى اختيار ذكر أو أنثى.',
    errAge: 'يرجى تأكيد أن عمرك 13 عاماً أو أكثر.',
    errOtp: 'يرجى إدخال رمز التحقق المكون من 6 أرقام.',
    errServer: 'تعذر إكمال التسجيل حالياً. يرجى المحاولة مجدداً.',
    ssoUnavailable: (provider: string) =>
      `تسجيل الدخول عبر ${provider} غير متاح حالياً. يرجى استخدام رقم هاتفك أدناه.`,
    ssoSetupBanner: (provider: string, email: string) =>
      `تم تسجيل الدخول عبر ${provider} (${email}). أكمل الإعداد السريع أدناه.`,
  },
  pl: {
    brand: 'Resonance',
    title: 'Dołącz do Resonance',
    subtitle: 'Szybka rejestracja — zajmuje mniej niż 30 sekund.',
    googleBtn: 'Kontynuuj przez Google',
    appleBtn: 'Kontynuuj przez Apple',
    orDivider: 'lub użyj numeru telefonu',
    phoneLabel: 'Numer telefonu',
    countryCodeLabel: 'Kod kraju',
    phonePlaceholder: '600 000 000',
    nicknameLabel: 'Nazwa użytkownika',
    nicknamePlaceholder: 'np. Karim',
    nicknameHint: 'Unikalna krótka nazwa widoczna przy stołach i w Społeczności.',
    nicknameAvailable: 'Nazwa jest dostępna.',
    nicknameTaken: 'Ta nazwa jest już zajęta. Wybierz inną.',
    genderLabel: 'Płeć',
    male: 'Mężczyzna',
    female: 'Kobieta',
    ageLabel: 'Potwierdzam, że mam co najmniej 13 lat',
    continuePhone: 'Wyślij kod weryfikacyjny',
    continueDirect: 'Wejdź do Resonance',
    sending: 'Wysyłanie kodu...',
    otpTitle: 'Zweryfikuj telefon',
    otpSubtitle: (phone: string) => `Wpisz 6-cyfrowy kod wysłany na numer ${phone}.`,
    otpLabel: '6-cyfrowy kod weryfikacyjny',
    otpPlaceholder: '123456',
    previewBanner: (code: string) => `Tryb podglądu SMS — Twój kod to ${code}`,
    verifyBtn: 'Zweryfikuj i wejdź',
    verifying: 'Weryfikacja...',
    resendBtn: 'Wyślij ponownie',
    resendIn: (sec: number) => `Ponownie za ${sec}s`,
    changeNumber: 'Zmień numer telefonu',
    errNickname: 'Podaj nazwę użytkownika (min. 2 znaki).',
    errPhone: 'Podaj poprawny numer telefonu.',
    errGender: 'Wybierz płeć.',
    errAge: 'Potwierdź, że masz co najmniej 13 lat.',
    errOtp: 'Wpisz 6-cyfrowy kod weryfikacyjny.',
    errServer: 'Nie udało się zakończyć rejestracji. Spróbuj ponownie.',
    ssoUnavailable: (provider: string) =>
      `Logowanie przez ${provider} jest obecnie niedostępne. Użyj numeru telefonu poniżej.`,
    ssoSetupBanner: (provider: string, email: string) =>
      `Zalogowano przez ${provider} (${email}). Uzupełnij szybkie dane poniżej.`,
  },
} as const;

export const OnboardingGate: React.FC<OnboardingGateProps> = ({
  playerId,
  initialNickname = '',
  onComplete,
}) => {
  const { locale } = useLanguage();
  const copy = GATE_COPY[locale];

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [authConfig, setAuthConfig] = useState<AuthProviderConfig>({
    smsConfigured: false,
    previewOtpEnabled: true,
    googleConfigured: false,
    appleConfigured: false,
  });

  const [ssoState, setSsoState] = useState<{
    method: 'google' | 'apple';
    email: string;
    verificationToken: string;
  } | null>(null);
  const [ssoNotice, setSsoNotice] = useState<string | null>(null);

  const [countryIso, setCountryIso] = useState<string>(() => detectDefaultCountryIso(locale));
  const [localPhone, setLocalPhone] = useState('');
  const [nickname, setNickname] = useState(
    initialNickname && !/^Player \d+$/i.test(initialNickname) ? initialNickname : ''
  );
  const [nickStatus, setNickStatus] = useState<'idle' | 'available' | 'taken'>('idle');
  const [gender, setGender] = useState<PlayerGender | null>(null);
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const otpInputRef = useRef<HTMLInputElement | null>(null);

  const selectedCountry = useMemo(
    () =>
      COUNTRY_DIAL_CODES.find((c) => c.iso === countryIso) || COUNTRY_DIAL_CODES[0],
    [countryIso]
  );

  // Fetch server auth provider availability
  useEffect(() => {
    let active = true;
    fetch('/api/auth/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setAuthConfig(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Debounced username uniqueness check
  useEffect(() => {
    const cleaned = nickname.trim();
    if (cleaned.length < 2) {
      setNickStatus('idle');
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/player/check-nickname?name=${encodeURIComponent(cleaned)}&playerId=${encodeURIComponent(playerId)}`
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled) {
          setNickStatus(data?.available === false ? 'taken' : 'available');
        }
      } catch {
        // ignore network hiccup during live hint
      }
    }, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [nickname, playerId]);

  // Countdown for OTP resend button
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  // WebOTP SMS auto-fill when on OTP step
  useEffect(() => {
    if (step !== 'otp') return;
    otpInputRef.current?.focus();
    if (!('OTPCredential' in window) || !navigator.credentials?.get) return;

    const ac = new AbortController();
    (navigator.credentials.get as (opts: unknown) => Promise<{ code?: string } | null>)({
      otp: { transport: ['sms'] },
      signal: ac.signal,
    })
      .then((cred) => {
        if (cred?.code) {
          setOtpCode(cred.code.replace(/\D/g, '').slice(0, 6));
        }
      })
      .catch(() => {
        // Silently ignore unsupported / aborted WebOTP prompts
      });

    return () => ac.abort();
  }, [step]);

  const validateRequiredForm = () => {
    const rawLocal = localPhone.trim();
    if (!rawLocal || !/^[+\d\s().-]+$/.test(rawLocal)) {
      setError(copy.errPhone);
      phoneInputRef.current?.focus();
      return null;
    }
    const fullPhone = buildInternationalPhone(selectedCountry.dialCode, rawLocal);
    const digits = fullPhone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 18) {
      setError(copy.errPhone);
      phoneInputRef.current?.focus();
      return null;
    }

    const cleanedNick = nickname.trim();
    if (cleanedNick.length < 2) {
      setError(copy.errNickname);
      return null;
    }
    if (nickStatus === 'taken') {
      setError(copy.nicknameTaken);
      return null;
    }
    if (!gender) {
      setError(copy.errGender);
      return null;
    }
    if (!ageConfirmed) {
      setError(copy.errAge);
      return null;
    }

    return { fullPhone, cleanedNick, gender };
  };

  const completeRegistration = async (params: {
    fullPhone: string;
    cleanedNick: string;
    gender: PlayerGender;
    verificationToken?: string;
    authMethod: PlayerAuthMethod;
    phoneVerified: boolean;
    email?: string;
  }) => {
    const res = await fetch('/api/player/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nickname: params.cleanedNick,
        countryCode: selectedCountry.dialCode,
        countryName: selectedCountry.name,
        phone: params.fullPhone,
        gender: params.gender,
        ageConfirmed13Plus: true,
        authMethod: params.authMethod,
        phoneVerified: params.phoneVerified,
        verificationToken: params.verificationToken,
        email: params.email,
        playerId,
        locale,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(typeof data?.error === 'string' ? data.error : copy.errServer);
      if (res.status === 409) setNickStatus('taken');
      return false;
    }

    const profile: PlayerProfile = {
      nickname: data.nickname || params.cleanedNick,
      countryCode: data.countryCode || selectedCountry.dialCode,
      phone: data.phone || params.fullPhone,
      gender: data.gender || params.gender,
      ageConfirmed13Plus: true,
      authMethod: data.authMethod || params.authMethod,
      phoneVerified: data.phoneVerified === true,
      email: data.email || params.email,
      registeredAt: new Date().toISOString(),
    };
    saveStoredProfile(profile);
    onComplete(profile);
    return true;
  };

  const requestOtpCode = async (fullPhone: string) => {
    const res = await fetch('/api/auth/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: fullPhone }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(typeof data?.error === 'string' ? data.error : copy.errServer);
    }
    setChallengeId(data.challengeId);
    setPreviewCode(typeof data.previewCode === 'string' ? data.previewCode : null);
    setResendCooldown(30);
    setOtpCode('');
    setStep('otp');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSsoNotice(null);

    const valid = validateRequiredForm();
    if (!valid) return;

    setSubmitting(true);
    try {
      // If user already signed in via SSO, finish quick setup directly
      if (ssoState) {
        await completeRegistration({
          fullPhone: valid.fullPhone,
          cleanedNick: valid.cleanedNick,
          gender: valid.gender,
          verificationToken: ssoState.verificationToken,
          authMethod: ssoState.method,
          phoneVerified: false,
          email: ssoState.email,
        });
        return;
      }

      // If OTP verification is active (Twilio SMS or dev preview), send code first
      if (authConfig.smsConfigured || authConfig.previewOtpEnabled) {
        await requestOtpCode(valid.fullPhone);
      } else {
        await completeRegistration({
          fullPhone: valid.fullPhone,
          cleanedNick: valid.cleanedNick,
          gender: valid.gender,
          authMethod: 'phone',
          phoneVerified: false,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.errServer);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanedOtp = otpCode.replace(/\D/g, '');
    if (cleanedOtp.length !== 6 || !challengeId) {
      setError(copy.errOtp);
      return;
    }

    const valid = validateRequiredForm();
    if (!valid) {
      setStep('form');
      return;
    }

    setSubmitting(true);
    try {
      const verifyRes = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId, code: cleanedOtp }),
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) {
        setError(typeof verifyData?.error === 'string' ? verifyData.error : copy.errOtp);
        return;
      }

      await completeRegistration({
        fullPhone: verifyData.phone || valid.fullPhone,
        cleanedNick: valid.cleanedNick,
        gender: valid.gender,
        verificationToken: verifyData.verificationToken,
        authMethod: 'phone',
        phoneVerified: true,
      });
    } catch {
      setError(copy.errServer);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setError(null);
    const fullPhone = buildInternationalPhone(selectedCountry.dialCode, localPhone.trim());
    setSubmitting(true);
    try {
      await requestOtpCode(fullPhone);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.errServer);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSsoClick = (provider: 'google' | 'apple') => {
    setError(null);
    const isReady = provider === 'google' ? authConfig.googleConfigured : authConfig.appleConfigured;
    if (!isReady) {
      setSsoNotice(copy.ssoUnavailable(provider === 'google' ? 'Google' : 'Apple'));
      phoneInputRef.current?.focus();
      return;
    }
    // When server client ID is configured, guide into provider prompt if script loaded
    const gsi = (window as unknown as {
      google?: {
        accounts?: {
          id?: {
            initialize: (cfg: {
              client_id: string;
              callback: (resp: { credential?: string }) => void;
            }) => void;
            prompt: () => void;
          };
        };
      };
    }).google;

    if (provider === 'google' && authConfig.googleClientId && gsi?.accounts?.id) {
      gsi.accounts.id.initialize({
        client_id: authConfig.googleClientId,
        callback: async (resp) => {
          if (!resp?.credential) return;
          setSubmitting(true);
          try {
            const res = await fetch('/api/auth/sso/google', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ idToken: resp.credential }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              setError(typeof data?.error === 'string' ? data.error : copy.errServer);
              return;
            }
            setSsoState({
              method: 'google',
              email: data.email || '',
              verificationToken: data.verificationToken,
            });
            if (data.name && !nickname.trim()) setNickname(data.name);
            setSsoNotice(copy.ssoSetupBanner('Google', data.email || ''));
            phoneInputRef.current?.focus();
          } catch {
            setError(copy.errServer);
          } finally {
            setSubmitting(false);
          }
        },
      });
      gsi.accounts.id.prompt();
      return;
    }

    setSsoNotice(copy.ssoUnavailable(provider === 'google' ? 'Google' : 'Apple'));
    phoneInputRef.current?.focus();
  };

  const fullPhonePreview = buildInternationalPhone(selectedCountry.dialCode, localPhone.trim());

  return (
    <div className="min-h-dvh flex flex-col bg-[#0E1116] text-[#F1F5F9]">
      {/* Minimal header — language is auto-detected from device OS (no clutter here) */}
      <header className="h-14 pt-safe px-4 sm:px-6 flex items-center justify-center border-b border-[#1E2530]">
        <div className="flex items-center gap-2">
          <img src="/icon.svg" alt="" className="w-7 h-7 rounded-lg" aria-hidden="true" />
          <span className="font-display font-extrabold tracking-tight text-base sm:text-lg text-[#F8FAFC]">
            {copy.brand}
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6">
        <section
          aria-labelledby="onboarding-title"
          className="w-full max-w-md rounded-3xl bg-[#161B22] border border-[#262F3B] p-5 sm:p-6 shadow-2xl"
        >
          {step === 'form' ? (
            <>
              <div className="text-center mb-5">
                <h1
                  id="onboarding-title"
                  className="font-display text-2xl font-extrabold text-[#F8FAFC] leading-tight"
                >
                  {copy.title}
                </h1>
                <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">{copy.subtitle}</p>
              </div>

              {/* 1-Tap SSO options (preferred for fast low-typing sign-in) */}
              {!ssoState && (
                <div className="space-y-2.5 mb-4">
                  <button
                    type="button"
                    onClick={() => handleSsoClick('google')}
                    className="w-full min-h-[48px] rounded-xl bg-[#F8FAFC] text-[#0F172A] font-bold text-sm flex items-center justify-center gap-2.5 hover:bg-white active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B]"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span>{copy.googleBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSsoClick('apple')}
                    className="w-full min-h-[48px] rounded-xl bg-[#0B0E14] border border-[#334155] text-[#F8FAFC] font-bold text-sm flex items-center justify-center gap-2.5 hover:bg-[#1E2530] active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B]"
                  >
                    <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                    </svg>
                    <span>{copy.appleBtn}</span>
                  </button>

                  <div className="flex items-center gap-3 pt-1">
                    <span className="h-px flex-1 bg-[#262F3B]" aria-hidden="true" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                      {copy.orDivider}
                    </span>
                    <span className="h-px flex-1 bg-[#262F3B]" aria-hidden="true" />
                  </div>
                </div>
              )}

              {ssoNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-4 rounded-xl bg-[#16272B] border border-[#2DC4B6]/45 px-3.5 py-2.5 text-xs text-[#E2E8F0]"
                >
                  {ssoNotice}
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
                {/* Phone Number with auto-detected country code */}
                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-sm font-semibold text-[#F1F5F9] mb-1.5"
                  >
                    {copy.phoneLabel}
                  </label>
                  <div
                    dir="ltr"
                    className="flex items-stretch rounded-xl bg-[#11151B] border border-[#262F3B] overflow-hidden focus-within:ring-2 focus-within:ring-[#2DC4B6]/70 focus-within:border-[#2DC4B6]/60"
                  >
                    <div className="relative flex items-center shrink-0 border-r border-[#262F3B] bg-[#171D26] hover:bg-[#1E2632] transition-colors">
                      <span
                        className="flex items-center gap-1.5 px-3 text-sm font-semibold text-[#F1F5F9] tabular-nums pointer-events-none select-none whitespace-nowrap"
                        aria-hidden="true"
                      >
                        <span className="text-base leading-none">{selectedCountry.flag}</span>
                        <span>{selectedCountry.dialCode}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
                      </span>
                      <select
                        id="reg-country-code"
                        name="countryCode"
                        aria-label={copy.countryCodeLabel}
                        value={countryIso}
                        onChange={(e) => setCountryIso(e.target.value)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer bg-[#161B22] text-[#F1F5F9]"
                      >
                        {COUNTRY_DIAL_CODES.map((c) => (
                          <option
                            key={c.iso}
                            value={c.iso}
                            className="bg-[#161B22] text-[#F1F5F9]"
                          >
                            {c.flag} {c.name} ({c.dialCode})
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      ref={phoneInputRef}
                      id="reg-phone"
                      name="phone"
                      type="tel"
                      required
                      maxLength={22}
                      autoComplete="tel-national"
                      inputMode="tel"
                      value={localPhone}
                      onChange={(e) => setLocalPhone(e.target.value)}
                      placeholder={copy.phonePlaceholder}
                      className="flex-1 min-w-0 min-h-[48px] bg-transparent px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none tabular-nums"
                    />
                  </div>
                </div>

                {/* Username (short unique nickname) */}
                <div>
                  <label
                    htmlFor="reg-nickname"
                    className="block text-sm font-semibold text-[#F1F5F9] mb-1.5"
                  >
                    {copy.nicknameLabel}
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-[#64748B] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="reg-nickname"
                      name="username"
                      type="text"
                      required
                      maxLength={24}
                      autoComplete="username"
                      aria-describedby="reg-nickname-hint"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder={copy.nicknamePlaceholder}
                      className="w-full min-h-[48px] rounded-xl bg-[#11151B] border border-[#262F3B] ps-10 pe-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/70"
                    />
                  </div>
                  <p
                    id="reg-nickname-hint"
                    aria-live="polite"
                    className={`text-[11px] mt-1 ${
                      nickStatus === 'taken'
                        ? 'text-[#FCA5A5] font-semibold'
                        : nickStatus === 'available'
                          ? 'text-[#2DC4B6]'
                          : 'text-[#94A3B8]'
                    }`}
                  >
                    {nickStatus === 'taken'
                      ? copy.nicknameTaken
                      : nickStatus === 'available'
                        ? copy.nicknameAvailable
                        : copy.nicknameHint}
                  </p>
                </div>

                {/* Gender Selection — simple single-tap selector */}
                <fieldset>
                  <legend className="block text-sm font-semibold text-[#F1F5F9] mb-1.5">
                    {copy.genderLabel}
                  </legend>
                  <div
                    role="radiogroup"
                    aria-label={copy.genderLabel}
                    className="grid grid-cols-2 gap-2.5"
                  >
                    {(['male', 'female'] as const).map((opt) => {
                      const selected = gender === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setGender(opt)}
                          className={`min-h-[48px] rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] ${
                            selected
                              ? 'bg-[#2DC4B6]/15 border-[#2DC4B6] text-[#F8FAFC]'
                              : 'bg-[#11151B] border-[#262F3B] text-[#CBD5E1] hover:border-[#3B4758]'
                          }`}
                        >
                          {selected && <Check className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />}
                          <span>{opt === 'male' ? copy.male : copy.female}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* 13+ Age Confirmation — single-tap accessible checkbox */}
                <label
                  htmlFor="reg-age-confirm"
                  className={`flex items-center gap-3 min-h-[48px] rounded-xl border px-3.5 py-3 cursor-pointer transition-colors ${
                    ageConfirmed
                      ? 'bg-[#16272B] border-[#2DC4B6]/60'
                      : 'bg-[#11151B] border-[#262F3B] hover:border-[#3B4758]'
                  }`}
                >
                  <input
                    id="reg-age-confirm"
                    type="checkbox"
                    required
                    checked={ageConfirmed}
                    onChange={(e) => setAgeConfirmed(e.target.checked)}
                    className="w-5 h-5 accent-[#2DC4B6] shrink-0 rounded"
                  />
                  <span className="text-sm font-semibold text-[#F8FAFC] leading-snug">
                    {copy.ageLabel}
                  </span>
                </label>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#7F1D1D]/25 border border-[#EF4444]/40 px-3.5 py-2.5 text-xs sm:text-sm text-[#FCA5A5]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[52px] rounded-xl bg-[#E5A93B] text-[#11151B] font-bold text-base flex items-center justify-center gap-2 hover:bg-[#EEB651] active:scale-[0.98] transition-all disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8FAFC]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>{copy.sending}</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {!ssoState && (authConfig.smsConfigured || authConfig.previewOtpEnabled)
                          ? copy.continuePhone
                          : copy.continueDirect}
                      </span>
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            /* Step 2: SMS OTP Verification with auto-fill support */
            <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  setError(null);
                  setOtpCode('');
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                <span>{copy.changeNumber}</span>
              </button>

              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#2DC4B6]/15 border border-[#2DC4B6]/40 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-[#2DC4B6]" aria-hidden="true" />
                </div>
                <div>
                  <h1
                    id="onboarding-title"
                    className="font-display text-xl font-extrabold text-[#F8FAFC]"
                  >
                    {copy.otpTitle}
                  </h1>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    {copy.otpSubtitle(fullPhonePreview)}
                  </p>
                </div>
              </div>

              {previewCode && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-xl bg-[#16272B] border border-[#2DC4B6]/50 px-3.5 py-2.5 text-xs font-semibold text-[#E2E8F0] tabular-nums"
                >
                  {copy.previewBanner(previewCode)}
                </div>
              )}

              <div>
                <label
                  htmlFor="reg-otp"
                  className="block text-sm font-semibold text-[#F1F5F9] mb-1.5"
                >
                  {copy.otpLabel}
                </label>
                <input
                  ref={otpInputRef}
                  id="reg-otp"
                  name="oneTimeCode"
                  type="text"
                  required
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={copy.otpPlaceholder}
                  className="w-full min-h-[54px] rounded-xl bg-[#11151B] border border-[#262F3B] px-4 text-center text-2xl font-bold tracking-[0.45em] text-[#F8FAFC] placeholder-[#475569] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2DC4B6]/70"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#7F1D1D]/25 border border-[#EF4444]/40 px-3.5 py-2.5 text-xs sm:text-sm text-[#FCA5A5]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || otpCode.length !== 6}
                className="w-full min-h-[52px] rounded-xl bg-[#2DC4B6] text-[#081214] font-bold text-base flex items-center justify-center gap-2 hover:bg-[#36D1C2] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>{copy.verifying}</span>
                  </>
                ) : (
                  <>
                    <span>{copy.verifyBtn}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={resendCooldown > 0 || submitting}
                onClick={handleResendOtp}
                className="w-full min-h-[42px] text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] disabled:opacity-50"
              >
                {resendCooldown > 0 ? copy.resendIn(resendCooldown) : copy.resendBtn}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
};
