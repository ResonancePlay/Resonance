import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  AudioLines,
  Camera,
  Check,
  Edit3,
  PauseCircle,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppLocale } from '../shared/protocol';
import {
  buildInternationalPhone,
  COUNTRY_DIAL_CODES,
  detectDefaultCountryIso,
} from '../utils/countryCodes';
import type { LocalStats } from './LobbyView';
import type { PlayerGender, PlayerProfile } from './OnboardingGate';

interface ProfileViewProps {
  playerId: string;
  profile: PlayerProfile | null;
  playerName: string;
  stats: LocalStats;
  onSaveProfile: (next: PlayerProfile) => void;
  onOpenSettings: () => void;
  onOpenVoiceStudio: () => void;
  onDeactivateAccount: () => void;
  onOpenDeleteAccount: () => void;
}

const COPY: Record<
  AppLocale,
  {
    title: string;
    subtitle: string;
    nicknameLabel: string;
    displayNameLabel: string;
    displayNamePlaceholder: string;
    bioLabel: string;
    bioPlaceholder: string;
    avatarLabel: string;
    uploadAvatar: string;
    removeAvatar: string;
    invalidAvatar: string;
    genderLabel: string;
    male: string;
    female: string;
    ageBadge: string;
    authLabel: string;
    optionalTag: string;
    phoneLabel: string;
    countryCodeLabel: string;
    memberSince: string;
    editProfile: string;
    saveChanges: string;
    cancel: string;
    savedNotice: string;
    errNickname: string;
    errPhone: string;
    statsTitle: string;
    wins: string;
    draws: string;
    losses: string;
    preferencesTitle: string;
    settingsBtn: string;
    settingsDesc: string;
    voiceBtn: string;
    voiceDesc: string;
    accountActionsTitle: string;
    deactivateBtn: string;
    deactivateDesc: string;
    deleteBtn: string;
    deleteDesc: string;
    notSet: string;
  }
> = {
  en: {
    title: 'Profile',
    subtitle: 'Manage your account details, optional extras, preferences, and privacy.',
    nicknameLabel: 'Username',
    displayNameLabel: 'Display Name',
    displayNamePlaceholder: 'Optional full or display name',
    bioLabel: 'Bio',
    bioPlaceholder: 'Optional short bio about you',
    avatarLabel: 'Profile Picture',
    uploadAvatar: 'Upload Photo',
    removeAvatar: 'Remove',
    invalidAvatar: 'Please choose a PNG, JPEG, or WebP image under 250 KB.',
    genderLabel: 'Gender',
    male: 'Male',
    female: 'Female',
    ageBadge: '13+ Confirmed',
    authLabel: 'Sign-in method',
    optionalTag: '(optional)',
    phoneLabel: 'Phone Number',
    countryCodeLabel: 'Country code',
    memberSince: 'Member since',
    editProfile: 'Edit Profile',
    saveChanges: 'Save Changes',
    cancel: 'Cancel',
    savedNotice: 'Your profile details have been updated.',
    errNickname: 'Username must be at least 2 characters.',
    errPhone: 'Please enter a valid phone number.',
    statsTitle: 'Match Record',
    wins: 'Wins',
    draws: 'Draws',
    losses: 'Losses',
    preferencesTitle: 'App Preferences',
    settingsBtn: 'Accessibility & Settings',
    settingsDesc: 'Display contrast, screen-reader controls, and language.',
    voiceBtn: 'Voice Studio',
    voiceDesc: 'Offline playback speed slider and spoken feedback.',
    accountActionsTitle: 'Account Management',
    deactivateBtn: 'Deactivate Temporarily',
    deactivateDesc: 'Pause your account without losing your details or stats.',
    deleteBtn: 'Delete Account',
    deleteDesc: 'Permanently remove your profile, friends, messages, and match history.',
    notSet: 'Not set',
  },
  es: {
    title: 'Perfil',
    subtitle: 'Administra tu cuenta, extras opcionales, preferencias y privacidad.',
    nicknameLabel: 'Usuario',
    displayNameLabel: 'Nombre visible',
    displayNamePlaceholder: 'Nombre opcional',
    bioLabel: 'Biografía',
    bioPlaceholder: 'Breve descripción opcional',
    avatarLabel: 'Foto de perfil',
    uploadAvatar: 'Subir foto',
    removeAvatar: 'Quitar',
    invalidAvatar: 'Elige una imagen PNG, JPEG o WebP menor de 250 KB.',
    genderLabel: 'Género',
    male: 'Hombre',
    female: 'Mujer',
    ageBadge: '13+ Confirmado',
    authLabel: 'Método de acceso',
    optionalTag: '(opcional)',
    phoneLabel: 'Número de teléfono',
    countryCodeLabel: 'Prefijo de país',
    memberSince: 'Miembro desde',
    editProfile: 'Editar perfil',
    saveChanges: 'Guardar cambios',
    cancel: 'Cancelar',
    savedNotice: 'Tus datos de perfil se han actualizado.',
    errNickname: 'El usuario debe tener al menos 2 caracteres.',
    errPhone: 'Introduce un número de teléfono válido.',
    statsTitle: 'Historial de partidas',
    wins: 'Victorias',
    draws: 'Empates',
    losses: 'Derrotas',
    preferencesTitle: 'Preferencias de la app',
    settingsBtn: 'Accesibilidad y ajustes',
    settingsDesc: 'Contraste, lector de pantalla e idioma.',
    voiceBtn: 'Estudio de voz',
    voiceDesc: 'Velocidad de voz sin conexión y narración.',
    accountActionsTitle: 'Gestión de la cuenta',
    deactivateBtn: 'Desactivar temporalmente',
    deactivateDesc: 'Pausa tu cuenta sin perder tus datos ni estadísticas.',
    deleteBtn: 'Eliminar cuenta',
    deleteDesc: 'Elimina permanentemente tu perfil, amigos, mensajes e historial.',
    notSet: 'Sin configurar',
  },
  ar: {
    title: 'الملف الشخصي',
    subtitle: 'إدارة بيانات حسابك والمعلومات الاختيارية والتفضيلات والخصوصية.',
    nicknameLabel: 'اسم المستخدم',
    displayNameLabel: 'الاسم المعروض',
    displayNamePlaceholder: 'اسم عرض اختياري',
    bioLabel: 'نبذة عنك',
    bioPlaceholder: 'نبذة قصيرة اختيارية',
    avatarLabel: 'صورة الملف الشخصي',
    uploadAvatar: 'رفع صورة',
    removeAvatar: 'إزالة',
    invalidAvatar: 'يرجى اختيار صورة PNG أو JPEG أو WebP أقل من 250 كيلوبايت.',
    genderLabel: 'الجنس',
    male: 'ذكر',
    female: 'أنثى',
    ageBadge: 'تم تأكيد 13+',
    authLabel: 'طريقة الدخول',
    optionalTag: '(اختياري)',
    phoneLabel: 'رقم الهاتف',
    countryCodeLabel: 'رمز الدولة',
    memberSince: 'عضو منذ',
    editProfile: 'تعديل الملف',
    saveChanges: 'حفظ التغييرات',
    cancel: 'إلغاء',
    savedNotice: 'تم تحديث بيانات ملفك الشخصي.',
    errNickname: 'يجب أن يتكون اسم المستخدم من حرفين على الأقل.',
    errPhone: 'يرجى إدخال رقم هاتف صحيح.',
    statsTitle: 'سجل المباريات',
    wins: 'فوز',
    draws: 'تعادل',
    losses: 'خسارة',
    preferencesTitle: 'تفضيلات التطبيق',
    settingsBtn: 'إمكانية الوصول والإعدادات',
    settingsDesc: 'التباين وخيارات قارئ الشاشة واللغة.',
    voiceBtn: 'استوديو الصوت',
    voiceDesc: 'سرعة القراءة الصوتية دون إنترنت والتعليق الصوتي.',
    accountActionsTitle: 'إدارة الحساب',
    deactivateBtn: 'تعطيل مؤقت',
    deactivateDesc: 'أوقف حسابك مؤقتاً دون فقدان بياناتك أو إحصاءاتك.',
    deleteBtn: 'حذف الحساب',
    deleteDesc: 'احذف ملفك الشخصي وأصدقاءك ورسائلك وسجلك بشكل نهائي.',
    notSet: 'غير محدد',
  },
  pl: {
    title: 'Profil',
    subtitle: 'Zarządzaj kontem, opcjonalnymi danymi, preferencjami i prywatnością.',
    nicknameLabel: 'Nazwa użytkownika',
    displayNameLabel: 'Nazwa wyświetlana',
    displayNamePlaceholder: 'Opcjonalna nazwa wyświetlana',
    bioLabel: 'Bio',
    bioPlaceholder: 'Opcjonalny krótki opis',
    avatarLabel: 'Zdjęcie profilowe',
    uploadAvatar: 'Wgraj zdjęcie',
    removeAvatar: 'Usuń',
    invalidAvatar: 'Wybierz obraz PNG, JPEG lub WebP poniżej 250 KB.',
    genderLabel: 'Płeć',
    male: 'Mężczyzna',
    female: 'Kobieta',
    ageBadge: '13+ Potwierdzone',
    authLabel: 'Metoda logowania',
    optionalTag: '(opcjonalne)',
    phoneLabel: 'Numer telefonu',
    countryCodeLabel: 'Kod kraju',
    memberSince: 'Członek od',
    editProfile: 'Edytuj profil',
    saveChanges: 'Zapisz zmiany',
    cancel: 'Anuluj',
    savedNotice: 'Dane profilu zostały zaktualizowane.',
    errNickname: 'Nazwa użytkownika musi mieć co najmniej 2 znaki.',
    errPhone: 'Podaj poprawny numer telefonu.',
    statsTitle: 'Statystyki meczów',
    wins: 'Wygrane',
    draws: 'Remisy',
    losses: 'Porażki',
    preferencesTitle: 'Preferencje aplikacji',
    settingsBtn: 'Dostępność i ustawienia',
    settingsDesc: 'Kontrast, czytnik ekranu i język.',
    voiceBtn: 'Studio Głosu',
    voiceDesc: 'Prędkość mowy offline i komunikaty głosowe.',
    accountActionsTitle: 'Zarządzanie kontem',
    deactivateBtn: 'Dezaktywuj tymczasowo',
    deactivateDesc: 'Wstrzymaj konto bez utraty danych i statystyk.',
    deleteBtn: 'Usuń konto',
    deleteDesc: 'Trwale usuń profil, znajomych, wiadomości i historię meczów.',
    notSet: 'Brak',
  },
};

function stripDialCode(fullPhone: string, dialCode: string): string {
  const cleaned = fullPhone.trim();
  if (dialCode && cleaned.startsWith(dialCode)) {
    return cleaned.slice(dialCode.length).trim();
  }
  return cleaned;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  playerId,
  profile,
  playerName,
  stats,
  onSaveProfile,
  onOpenSettings,
  onOpenVoiceStudio,
  onDeactivateAccount,
  onOpenDeleteAccount,
}) => {
  const { locale } = useLanguage();
  const c = COPY[locale];
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  const initialIso = useMemo(() => {
    if (profile?.countryCode) {
      const found = COUNTRY_DIAL_CODES.find((item) => item.dialCode === profile.countryCode);
      if (found) return found.iso;
    }
    return detectDefaultCountryIso(locale);
  }, [profile?.countryCode, locale]);

  const [editing, setEditing] = useState(false);
  const [nickname, setNickname] = useState(profile?.nickname || playerName || '');
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || '');
  const [gender, setGender] = useState<PlayerGender | undefined>(profile?.gender);
  const [countryIso, setCountryIso] = useState(initialIso);
  const [localPhone, setLocalPhone] = useState(
    profile?.phone ? stripDialCode(profile.phone, profile.countryCode) : ''
  );
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!editing) {
      setNickname(profile?.nickname || playerName || '');
      setDisplayName(profile?.displayName || '');
      setBio(profile?.bio || '');
      setAvatarUrl(profile?.avatarUrl || '');
      setGender(profile?.gender);
      setCountryIso(initialIso);
      setLocalPhone(profile?.phone ? stripDialCode(profile.phone, profile.countryCode) : '');
    }
  }, [editing, profile, playerName, initialIso]);

  const selectedCountry =
    COUNTRY_DIAL_CODES.find((item) => item.iso === countryIso) || COUNTRY_DIAL_CODES[0];

  const isSafeAvatarDataUrl = (url?: string) =>
    Boolean(url && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url));

  const displayNick = profile?.nickname || playerName || 'Player';
  const memberDate = profile?.registeredAt
    ? new Date(profile.registeredAt).toLocaleDateString(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '—';

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 250 * 1024) {
      setError(c.invalidAvatar);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (isSafeAvatarDataUrl(result)) setAvatarUrl(result);
      else setError(c.invalidAvatar);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(false);

    const cleanedNick = nickname.trim();
    if (cleanedNick.length < 2) {
      setError(c.errNickname);
      return;
    }
    const rawLocal = localPhone.trim();
    if (!rawLocal || !/^[+\d\s().-]+$/.test(rawLocal)) {
      setError(c.errPhone);
      return;
    }
    const fullPhone = buildInternationalPhone(selectedCountry.dialCode, rawLocal);
    const digits = fullPhone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 18) {
      setError(c.errPhone);
      return;
    }

    onSaveProfile({
      ...profile,
      nickname: cleanedNick,
      countryCode: selectedCountry.dialCode,
      phone: fullPhone,
      gender,
      displayName: displayName.trim().slice(0, 40) || undefined,
      bio: bio.trim().slice(0, 160) || undefined,
      avatarUrl: isSafeAvatarDataUrl(avatarUrl) ? avatarUrl : undefined,
      registeredAt: profile?.registeredAt || new Date().toISOString(),
    });
    setEditing(false);
    setSavedMsg(true);
  };

  return (
    <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-24 space-y-5">
      <header>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] rounded-md"
        >
          <User className="w-6 h-6 text-[#E5A93B]" aria-hidden="true" />
          <span>{c.title}</span>
        </h1>
        <p className="text-sm text-[#94A3B8] mt-1">{c.subtitle}</p>
      </header>

      {savedMsg && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-2 rounded-xl bg-[#16272B] border border-[#2DC4B6]/40 px-4 py-3 text-sm text-[#E2E8F0]"
        >
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
            {c.savedNotice}
          </span>
          <button
            type="button"
            onClick={() => setSavedMsg(false)}
            aria-label="Dismiss"
            className="text-[#94A3B8] hover:text-white"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Account Info & Edit Card */}
      <section className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {isSafeAvatarDataUrl(profile?.avatarUrl) ? (
              <img
                src={profile?.avatarUrl}
                alt={displayNick}
                className="w-14 h-14 rounded-2xl object-cover border border-[#2C3746] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#E5A93B] to-[#F472B6] text-[#11151B] font-display font-extrabold text-xl flex items-center justify-center shrink-0">
                {displayNick.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[#F8FAFC] truncate">
                {profile?.displayName || displayNick}
              </h2>
              <p className="text-xs text-[#94A3B8] truncate">
                @{displayNick} · {c.memberSince}: {memberDate}
              </p>
              {profile?.bio && !editing && (
                <p className="text-xs text-[#CBD5E1] mt-1 line-clamp-2">{profile.bio}</p>
              )}
            </div>
          </div>

          {!editing && (
            <button
              type="button"
              onClick={() => {
                setSavedMsg(false);
                setError(null);
                setEditing(true);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#1C2430] border border-[#2C3746] text-xs font-bold text-[#F8FAFC] hover:bg-[#242F3F] flex items-center gap-1.5 shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
              <span>{c.editProfile}</span>
            </button>
          )}
        </div>

        {!editing ? (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl bg-[#11151B] border border-[#222B36] p-3.5">
              <dt className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                {c.nicknameLabel}
              </dt>
              <dd className="text-sm font-semibold text-[#F8FAFC] mt-1 truncate">
                {displayNick}
              </dd>
            </div>
            <div className="rounded-xl bg-[#11151B] border border-[#222B36] p-3.5">
              <dt className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] flex items-center gap-1">
                <Phone className="w-3 h-3" aria-hidden="true" />
                <span>{c.phoneLabel}</span>
              </dt>
              <dd className="text-sm font-semibold text-[#F8FAFC] mt-1 font-mono" dir="ltr">
                {profile?.phone || c.notSet}
              </dd>
            </div>
            <div className="rounded-xl bg-[#11151B] border border-[#222B36] p-3.5">
              <dt className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                {c.genderLabel}
              </dt>
              <dd className="text-sm font-semibold text-[#F8FAFC] mt-1">
                {profile?.gender === 'male'
                  ? c.male
                  : profile?.gender === 'female'
                    ? c.female
                    : c.notSet}
              </dd>
            </div>
            <div className="rounded-xl bg-[#11151B] border border-[#222B36] p-3.5">
              <dt className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                {c.authLabel}
              </dt>
              <dd className="text-sm font-semibold text-[#F8FAFC] mt-1 flex items-center gap-2 flex-wrap">
                <span className="capitalize">{profile?.authMethod || 'phone'}</span>
                {profile?.ageConfirmed13Plus && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2DC4B6]">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    {c.ageBadge}
                  </span>
                )}
              </dd>
            </div>
            <div className="sm:col-span-2 rounded-xl bg-[#11151B] border border-[#222B36] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
              <span>ID</span>
              <span className="font-mono text-[#CBD5E1] truncate select-all">{playerId}</span>
            </div>
          </dl>
        ) : (
          <form onSubmit={handleSave} className="space-y-3.5 pt-1">
            {/* Optional Avatar Picture */}
            <div>
              <span className="block text-xs font-bold text-[#CBD5E1] mb-1.5">
                {c.avatarLabel} <span className="text-[#64748B] font-normal">{c.optionalTag}</span>
              </span>
              <div className="flex items-center gap-3">
                {isSafeAvatarDataUrl(avatarUrl) ? (
                  <img
                    src={avatarUrl}
                    alt=""
                    className="w-12 h-12 rounded-xl object-cover border border-[#2C3746]"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-[#11151B] border border-[#2C3746] flex items-center justify-center text-[#94A3B8]">
                    <User className="w-5 h-5" aria-hidden="true" />
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3 rounded-xl bg-[#1C2430] border border-[#2C3746] text-xs font-bold text-[#F8FAFC] hover:bg-[#242F3F] flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5 text-[#2DC4B6]" aria-hidden="true" />
                  <span>{c.uploadAvatar}</span>
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#FCA5A5] hover:bg-[#7F1D1D]/20"
                  >
                    {c.removeAvatar}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="profile-nickname"
                  className="block text-xs font-bold text-[#CBD5E1] mb-1.5"
                >
                  {c.nicknameLabel}
                </label>
                <input
                  id="profile-nickname"
                  type="text"
                  maxLength={24}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] px-3.5 text-sm text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-display-name"
                  className="block text-xs font-bold text-[#CBD5E1] mb-1.5"
                >
                  {c.displayNameLabel} <span className="text-[#64748B] font-normal">{c.optionalTag}</span>
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  maxLength={40}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={c.displayNamePlaceholder}
                  className="w-full min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] px-3.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-bio"
                className="block text-xs font-bold text-[#CBD5E1] mb-1.5"
              >
                {c.bioLabel} <span className="text-[#64748B] font-normal">{c.optionalTag}</span>
              </label>
              <textarea
                id="profile-bio"
                rows={2}
                maxLength={160}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={c.bioPlaceholder}
                className="w-full rounded-xl bg-[#11151B] border border-[#2C3746] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60"
              />
            </div>

            <div>
              <span className="block text-xs font-bold text-[#CBD5E1] mb-1.5">{c.genderLabel}</span>
              <div role="radiogroup" aria-label={c.genderLabel} className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={gender === opt}
                    onClick={() => setGender(opt)}
                    className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors ${
                      gender === opt
                        ? 'bg-[#2DC4B6]/15 border-[#2DC4B6] text-[#F8FAFC]'
                        : 'bg-[#11151B] border-[#2C3746] text-[#CBD5E1]'
                    }`}
                  >
                    {opt === 'male' ? c.male : c.female}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="block text-xs font-bold text-[#CBD5E1] mb-1.5"
              >
                {c.phoneLabel}
              </label>
              <div className="flex gap-2" dir="ltr">
                <select
                  aria-label={c.countryCodeLabel}
                  value={countryIso}
                  onChange={(e) => setCountryIso(e.target.value)}
                  className="w-[120px] min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] px-2.5 text-xs text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60"
                >
                  {COUNTRY_DIAL_CODES.map((cc) => (
                    <option key={cc.iso} value={cc.iso}>
                      {cc.iso} {cc.dialCode}
                    </option>
                  ))}
                </select>
                <input
                  id="profile-phone"
                  type="tel"
                  value={localPhone}
                  onChange={(e) => setLocalPhone(e.target.value)}
                  className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] px-3.5 text-sm text-[#F8FAFC] font-mono focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-[#FCA5A5]">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setError(null);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#1B222C] border border-[#2C3746] text-xs font-bold text-[#CBD5E1]"
              >
                {c.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-[#E5A93B] text-[#11151B] text-xs font-bold flex items-center gap-1.5 hover:bg-[#EEB651]"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{c.saveChanges}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Match Stats */}
      <section className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#F8FAFC]">{c.statsTitle}</h2>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-[#11151B] border border-[#222B36] py-3">
            <div className="text-2xl font-extrabold font-display text-[#E5A93B] tabular-nums">
              {stats.wins}
            </div>
            <div className="text-xs text-[#94A3B8] mt-0.5">{c.wins}</div>
          </div>
          <div className="rounded-xl bg-[#11151B] border border-[#222B36] py-3">
            <div className="text-2xl font-extrabold font-display text-[#CBD5E1] tabular-nums">
              {stats.draws}
            </div>
            <div className="text-xs text-[#94A3B8] mt-0.5">{c.draws}</div>
          </div>
          <div className="rounded-xl bg-[#11151B] border border-[#222B36] py-3">
            <div className="text-2xl font-extrabold font-display text-[#2DC4B6] tabular-nums">
              {stats.losses}
            </div>
            <div className="text-xs text-[#94A3B8] mt-0.5">{c.losses}</div>
          </div>
        </div>
      </section>

      {/* App Preferences */}
      <section className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-5 space-y-2.5">
        <h2 className="text-sm font-bold text-[#F8FAFC]">{c.preferencesTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded-xl bg-[#11151B] border border-[#262F3B] hover:border-[#E5A93B]/60 p-3.5 text-start flex items-start gap-3 transition-colors"
          >
            <Accessibility className="w-5 h-5 text-[#E5A93B] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#F8FAFC]">{c.settingsBtn}</div>
              <p className="text-xs text-[#94A3B8] mt-0.5">{c.settingsDesc}</p>
            </div>
          </button>
          <button
            type="button"
            onClick={onOpenVoiceStudio}
            className="rounded-xl bg-[#11151B] border border-[#262F3B] hover:border-[#2DC4B6]/60 p-3.5 text-start flex items-start gap-3 transition-colors"
          >
            <AudioLines className="w-5 h-5 text-[#2DC4B6] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#F8FAFC]">{c.voiceBtn}</div>
              <p className="text-xs text-[#94A3B8] mt-0.5">{c.voiceDesc}</p>
            </div>
          </button>
        </div>
      </section>

      {/* Account Management & Danger Zone */}
      <section className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#F8FAFC]">{c.accountActionsTitle}</h2>

        <button
          type="button"
          onClick={onDeactivateAccount}
          className="w-full rounded-xl bg-[#11151B] border border-[#2C3746] hover:border-[#E5A93B]/50 p-3.5 text-start flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-start gap-3 min-w-0">
            <PauseCircle className="w-5 h-5 text-[#E5A93B] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#F8FAFC]">{c.deactivateBtn}</div>
              <p className="text-xs text-[#94A3B8] mt-0.5">{c.deactivateDesc}</p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenDeleteAccount}
          className="w-full rounded-xl bg-[#2A1C1F] border border-[#E05252]/45 hover:bg-[#3A2226] p-3.5 text-start flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-start gap-3 min-w-0">
            <Trash2 className="w-5 h-5 text-[#FCA5A5] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#FEE2E2]">{c.deleteBtn}</div>
              <p className="text-xs text-[#FCA5A5]/90 mt-0.5">{c.deleteDesc}</p>
            </div>
          </div>
        </button>
      </section>
    </main>
  );
};
