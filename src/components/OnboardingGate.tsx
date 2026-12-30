import React, { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, Loader2, User } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppLocale } from '../i18n/translations';
import {
  buildInternationalPhone,
  COUNTRY_DIAL_CODES,
  detectDefaultCountryIso,
} from '../utils/countryCodes';
import { LanguageSwitcher } from './LanguageSwitcher';

export interface PlayerProfile {
  nickname: string;
  countryCode: string;
  phone: string;
  registeredAt: string;
}

const PROFILE_STORAGE_KEY = 'resonance_player_profile_v1';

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

interface OnboardingGateProps {
  playerId: string;
  initialNickname?: string;
  onSelectLocale: (locale: AppLocale) => void;
  onComplete: (profile: PlayerProfile) => void;
}

const GATE_COPY = {
  en: {
    brand: 'Resonance',
    title: 'Welcome to Resonance',
    subtitle: 'Enter your nickname and phone number before entering the game tables.',
    nicknameLabel: 'Nickname',
    nicknamePlaceholder: 'e.g. Karim',
    phoneLabel: 'Phone Number',
    countryCodeLabel: 'Country code',
    phonePlaceholder: '600 000 000',
    phoneHint: 'Choose your country code from the list, then enter your phone number.',
    submit: 'Enter Resonance',
    submitting: 'Entering...',
    errNickname: 'Please enter a nickname with at least 2 characters.',
    errPhone: 'Please enter a valid phone number.',
    errServer: 'Could not save your details right now. Please try again.',
    privacyNote: 'Your details are submitted automatically and privately.',
  },
  ar: {
    brand: 'Resonance',
    title: 'مرحباً بك في ريزونانس (Resonance)',
    subtitle: 'أدخل لقبك ورقم هاتفك قبل الدخول إلى طاولات اللعب.',
    nicknameLabel: 'اللقب (الاسم المستعار)',
    nicknamePlaceholder: 'مثال: كريم',
    phoneLabel: 'رقم الهاتف',
    countryCodeLabel: 'رمز الدولة',
    phonePlaceholder: '600 000 000',
    phoneHint: 'اختر رمز دولتك من القائمة المنسدلة ثم أدخل رقم هاتفك.',
    submit: 'الدخول إلى ريزونانس',
    submitting: 'جارٍ الدخول...',
    errNickname: 'يرجى إدخال لقب لا يقل عن حرفين.',
    errPhone: 'يرجى إدخال رقم هاتف صحيح.',
    errServer: 'تعذر حفظ بياناتك حالياً. يرجى المحاولة مجدداً.',
    privacyNote: 'تُرسل بياناتك تلقائياً وبشكل خاص.',
  },
  pl: {
    brand: 'Resonance',
    title: 'Witamy w Resonance',
    subtitle: 'Podaj swój pseudonim oraz numer telefonu przed wejściem do stołów gry.',
    nicknameLabel: 'Pseudonim',
    nicknamePlaceholder: 'np. Karim',
    phoneLabel: 'Numer telefonu',
    countryCodeLabel: 'Kod kraju',
    phonePlaceholder: '600 000 000',
    phoneHint: 'Wybierz kod kraju z listy, a następnie wpisz swój numer telefonu.',
    submit: 'Wejdź do Resonance',
    submitting: 'Wchodzenie...',
    errNickname: 'Podaj pseudonim zawierający co najmniej 2 znaki.',
    errPhone: 'Podaj poprawny numer telefonu.',
    errServer: 'Nie udało się zapisać danych. Spróbuj ponownie.',
    privacyNote: 'Twoje dane są wysyłane automatycznie i prywatnie.',
  },
  es: {
    brand: 'Resonance',
    title: 'Bienvenido a Resonance',
    subtitle: 'Introduce tu apodo y número de teléfono antes de entrar a las mesas de juego.',
    nicknameLabel: 'Apodo',
    nicknamePlaceholder: 'ej. Karim',
    phoneLabel: 'Número de teléfono',
    countryCodeLabel: 'Prefijo de país',
    phonePlaceholder: '600 000 000',
    phoneHint: 'Elige tu prefijo de país en la lista y luego escribe tu número de teléfono.',
    submit: 'Entrar a Resonance',
    submitting: 'Entrando...',
    errNickname: 'Por favor, introduce un apodo de al menos 2 caracteres.',
    errPhone: 'Por favor, introduce un número de teléfono válido.',
    errServer: 'No se pudieron guardar tus datos ahora mismo. Inténtalo de nuevo.',
    privacyNote: 'Tus datos se envían de forma automática y privada.',
  },
} as const;

export const OnboardingGate: React.FC<OnboardingGateProps> = ({
  playerId,
  initialNickname = '',
  onSelectLocale,
  onComplete,
}) => {
  const { locale } = useLanguage();
  const copy = GATE_COPY[locale];

  const [nickname, setNickname] = useState(
    initialNickname && !/^Player \d+$/i.test(initialNickname) ? initialNickname : ''
  );
  const [countryIso, setCountryIso] = useState<string>(() => detectDefaultCountryIso(locale));
  const [localPhone, setLocalPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCountry = useMemo(
    () =>
      COUNTRY_DIAL_CODES.find((c) => c.iso === countryIso) || COUNTRY_DIAL_CODES[0],
    [countryIso]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanedNick = nickname.trim();
    if (cleanedNick.length < 2) {
      setError(copy.errNickname);
      return;
    }

    const rawLocal = localPhone.trim();
    if (!rawLocal || !/^[+\d\s().-]+$/.test(rawLocal)) {
      setError(copy.errPhone);
      return;
    }

    const fullPhone = buildInternationalPhone(selectedCountry.dialCode, rawLocal);
    const digits = fullPhone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 18) {
      setError(copy.errPhone);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/player/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: cleanedNick,
          countryCode: selectedCountry.dialCode,
          countryName: selectedCountry.name,
          phone: fullPhone,
          playerId,
          locale,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data?.error === 'string' ? data.error : copy.errServer);
        setSubmitting(false);
        return;
      }

      const profile: PlayerProfile = {
        nickname: data.nickname || cleanedNick,
        countryCode: data.countryCode || selectedCountry.dialCode,
        phone: data.phone || fullPhone,
        registeredAt: new Date().toISOString(),
      };
      saveStoredProfile(profile);
      onComplete(profile);
    } catch {
      setError(copy.errServer);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#0E1116] text-[#F1F5F9]">
      <header className="h-14 pt-safe px-4 sm:px-6 flex items-center justify-between border-b border-[#1E2530]">
        <div className="flex items-center gap-2">
          <img src="/icon.svg" alt="" className="w-7 h-7 rounded-lg" aria-hidden="true" />
          <span className="font-display font-extrabold tracking-tight text-base sm:text-lg text-[#F8FAFC]">
            {copy.brand}
          </span>
        </div>
        <LanguageSwitcher onSelectLocale={onSelectLocale} compact />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <section
          aria-labelledby="onboarding-title"
          className="w-full max-w-md rounded-3xl bg-[#161B22] border border-[#262F3B] p-6 sm:p-7 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E5A93B]/15 border border-[#E5A93B]/40 flex items-center justify-center shrink-0">
              <img src="/icon.svg" alt="Resonance" className="w-8 h-8 rounded-lg" />
            </div>
            <div>
              <h1
                id="onboarding-title"
                className="font-display text-2xl font-extrabold text-[#F8FAFC] leading-tight"
              >
                {copy.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">{copy.subtitle}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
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
                  name="nickname"
                  type="text"
                  required
                  maxLength={24}
                  autoComplete="nickname"
                  autoFocus
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder={copy.nicknamePlaceholder}
                  className="w-full min-h-[48px] rounded-xl bg-[#11151B] border border-[#262F3B] ps-10 pe-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/70"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="block text-sm font-semibold text-[#F1F5F9] mb-1.5"
              >
                {copy.phoneLabel}
              </label>
              {/* Unified phone bar: collapsed worldwide country code dropdown + number input */}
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
                  id="reg-phone"
                  name="phone"
                  type="tel"
                  required
                  maxLength={22}
                  autoComplete="tel-national"
                  inputMode="tel"
                  aria-describedby="reg-phone-hint"
                  value={localPhone}
                  onChange={(e) => setLocalPhone(e.target.value)}
                  placeholder={copy.phonePlaceholder}
                  className="flex-1 min-w-0 min-h-[48px] bg-transparent px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none tabular-nums"
                />
              </div>
              <p id="reg-phone-hint" className="text-xs text-[#64748B] mt-1.5">
                {copy.phoneHint}
              </p>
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
              disabled={submitting}
              className="w-full min-h-[50px] rounded-xl bg-[#E5A93B] text-[#11151B] font-bold text-base flex items-center justify-center gap-2 hover:bg-[#EEB651] active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>{copy.submitting}</span>
                </>
              ) : (
                <>
                  <span>{copy.submit}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                </>
              )}
            </button>

            <p className="text-center text-xs text-[#64748B]">{copy.privacyNote}</p>
          </form>
        </section>
      </main>
    </div>
  );
};
