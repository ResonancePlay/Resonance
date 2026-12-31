import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  PauseCircle,
  Settings,
  ShieldCheck,
  Trash2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppLocale } from '../shared/protocol';

export type DeletionReasonId =
  | 'break'
  | 'privacy'
  | 'notifications'
  | 'usability'
  | 'players'
  | 'other';

interface DeleteAccountFlowProps {
  open: boolean;
  onClose: () => void;
  onDeactivateTemporarily: () => void;
  onOpenSettings: () => void;
  onOpenVoiceStudio: () => void;
  onOpenCommunity: () => void;
  onConfirmDelete: (reason: DeletionReasonId, customReason?: string) => Promise<void>;
}

interface FlowCopy {
  modalTitle: string;
  stepLabel: (step: number) => string;
  close: string;
  back: string;
  next: string;
  cancel: string;
  step1Title: string;
  step1Desc: string;
  reasons: Record<DeletionReasonId, string>;
  otherPlaceholder: string;
  errPickReason: string;
  step2Title: string;
  step2Desc: string;
  suggestionLabels: {
    deactivateTitle: string;
    deactivateDesc: string;
    deactivateBtn: string;
    settingsTitle: string;
    settingsDesc: string;
    settingsBtn: string;
    voiceTitle: string;
    voiceDesc: string;
    voiceBtn: string;
    communityTitle: string;
    communityDesc: string;
    communityBtn: string;
  };
  continueDelete: string;
  step3Title: string;
  step3Desc: string;
  whatWillBeDeleted: string[];
  confirmCheck: string;
  deleteForeverBtn: string;
  deleting: string;
  errDeleteFailed: string;
}

const COPY: Record<AppLocale, FlowCopy> = {
  en: {
    modalTitle: 'Delete Account',
    stepLabel: (s) => `Step ${s} of 3`,
    close: 'Close',
    back: 'Back',
    next: 'Continue',
    cancel: 'Cancel',
    step1Title: 'Why are you leaving Resonance?',
    step1Desc: 'Tell us what went wrong so we can suggest better options before you delete permanently.',
    reasons: {
      break: 'I am taking a break or spending too much time playing',
      privacy: 'I have privacy or data concerns',
      notifications: 'Too many sounds, messages, or notifications',
      usability: 'The app is hard to use or has technical issues',
      players: 'Not finding enough players or games I enjoy',
      other: 'Other reason',
    },
    otherPlaceholder: 'Tell us more (optional)...',
    errPickReason: 'Please choose a reason to continue.',
    step2Title: 'Before you delete permanently',
    step2Desc: 'You might prefer one of these alternatives instead of losing your account and data forever:',
    suggestionLabels: {
      deactivateTitle: 'Deactivate your account temporarily',
      deactivateDesc: 'Pause your account right now. Your profile, stats, and friends stay safe until you come back.',
      deactivateBtn: 'Deactivate Temporarily',
      settingsTitle: 'Review privacy & accessibility settings',
      settingsDesc: 'Adjust display contrast, screen-reader preferences, and app controls anytime.',
      settingsBtn: 'Open Settings',
      voiceTitle: 'Quiet sounds & tune voice playback',
      voiceDesc: 'Mute game alerts or lower speech volume and speed inside Voice Studio.',
      voiceBtn: 'Open Voice Studio',
      communityTitle: 'Find live players & friends',
      communityDesc: 'Check who is online right now or start a private table with friends or bots.',
      communityBtn: 'Open Community',
    },
    continueDelete: 'Continue to Permanent Deletion',
    step3Title: 'Final Confirmation',
    step3Desc: 'This action is permanent and cannot be undone. All of the following data will be removed:',
    whatWillBeDeleted: [
      'Your profile details (nickname and phone number)',
      'Your match history and win/loss stats',
      'Your friends list and pending friend requests',
      'Your direct message conversations',
    ],
    confirmCheck: 'I understand that deleting my account is permanent and cannot be undone.',
    deleteForeverBtn: 'Permanently Delete Account',
    deleting: 'Deleting...',
    errDeleteFailed: 'Could not complete deletion right now. Please try again.',
  },
  es: {
    modalTitle: 'Eliminar cuenta',
    stepLabel: (s) => `Paso ${s} de 3`,
    close: 'Cerrar',
    back: 'Atrás',
    next: 'Continuar',
    cancel: 'Cancelar',
    step1Title: '¿Por qué dejas Resonance?',
    step1Desc: 'Cuéntanos qué ocurrió para ofrecerte alternativas antes de eliminar tu cuenta para siempre.',
    reasons: {
      break: 'Necesito un descanso o juego demasiado tiempo',
      privacy: 'Tengo dudas de privacidad o de mis datos',
      notifications: 'Demasiados sonidos, mensajes o avisos',
      usability: 'La app es difícil de usar o tiene fallos técnicos',
      players: 'No encuentro suficientes jugadores o juegos',
      other: 'Otro motivo',
    },
    otherPlaceholder: 'Cuéntanos más (opcional)...',
    errPickReason: 'Por favor, selecciona un motivo para continuar.',
    step2Title: 'Antes de eliminar permanentemente',
    step2Desc: 'Quizá prefieras una de estas alternativas en lugar de perder tu cuenta para siempre:',
    suggestionLabels: {
      deactivateTitle: 'Desactiva tu cuenta temporalmente',
      deactivateDesc: 'Pausa tu cuenta ahora. Tu perfil, estadísticas y amigos seguirán a salvo hasta que vuelvas.',
      deactivateBtn: 'Desactivar temporalmente',
      settingsTitle: 'Revisar ajustes de privacidad y accesibilidad',
      settingsDesc: 'Ajusta el contraste, el lector de pantalla y tus preferencias cuando quieras.',
      settingsBtn: 'Abrir ajustes',
      voiceTitle: 'Silenciar sonidos y ajustar la voz',
      voiceDesc: 'Silencia alertas o ajusta la velocidad y el volumen en el estudio de voz.',
      voiceBtn: 'Abrir estudio de voz',
      communityTitle: 'Encuentra jugadores en línea',
      communityDesc: 'Mira quién está activo ahora mismo o abre una mesa con amigos o bots.',
      communityBtn: 'Ir a Comunidad',
    },
    continueDelete: 'Continuar a eliminación permanente',
    step3Title: 'Confirmación final',
    step3Desc: 'Esta acción es permanente y no se puede deshacer. Se eliminarán estos datos:',
    whatWillBeDeleted: [
      'Tus datos de perfil (apodo y número de teléfono)',
      'Tu historial y estadísticas de partidas',
      'Tu lista de amigos y solicitudes pendientes',
      'Tus conversaciones de mensajes directos',
    ],
    confirmCheck: 'Entiendo que eliminar mi cuenta es permanente y no se puede deshacer.',
    deleteForeverBtn: 'Eliminar cuenta permanentemente',
    deleting: 'Eliminando...',
    errDeleteFailed: 'No se pudo completar la eliminación ahora mismo. Inténtalo de nuevo.',
  },
  ar: {
    modalTitle: 'حذف الحساب',
    stepLabel: (s) => `الخطوة ${s} من 3`,
    close: 'إغلاق',
    back: 'رجوع',
    next: 'متابعة',
    cancel: 'إلغاء',
    step1Title: 'لماذا تريد مغادرة ريزونانس؟',
    step1Desc: 'أخبرنا بالسبب حتى نقترح لك بدائل أفضل قبل حذف حسابك نهائياً.',
    reasons: {
      break: 'أريد أخذ استراحة أو أقضي وقتاً طويلاً في اللعب',
      privacy: 'لدي مخاوف تتعلق بالخصوصية أو بياناتي',
      notifications: 'الكثير من الأصوات أو الرسائل أو التنبيهات',
      usability: 'التطبيق صعب الاستخدام أو أواجه مشاكل تقنية',
      players: 'لا أجد لاعبين أو ألعاباً كافية تعجبني',
      other: 'سبب آخر',
    },
    otherPlaceholder: 'أخبرنا بالمزيد (اختياري)...',
    errPickReason: 'يرجى اختيار سبب للمتابعة.',
    step2Title: 'قبل الحذف النهائي',
    step2Desc: 'قد تفضل أحد هذه البدائل بدلاً من فقدان حسابك وبياناتك إلى الأبد:',
    suggestionLabels: {
      deactivateTitle: 'تعطيل الحساب مؤقتاً',
      deactivateDesc: 'أوقف حسابك مؤقتاً الآن. سيظل ملفك وإحصاءاتك وأصدقاؤك محفوظين حتى تعود.',
      deactivateBtn: 'تعطيل مؤقت',
      settingsTitle: 'مراجعة إعدادات الخصوصية وإمكانية الوصول',
      settingsDesc: 'عدّل التباين وخيارات قارئ الشاشة وإعدادات التطبيق في أي وقت.',
      settingsBtn: 'فتح الإعدادات',
      voiceTitle: 'كتم الأصوات وضبط الصوت',
      voiceDesc: 'اكتم تنبيهات اللعبة أو عدّل سرعة القراءة الصوتية من استوديو الصوت.',
      voiceBtn: 'فتح استوديو الصوت',
      communityTitle: 'ابحث عن لاعبين متصلين الآن',
      communityDesc: 'شاهد من هو متصل حالياً أو أنشئ طاولة خاصة مع الأصدقاء أو البوتات.',
      communityBtn: 'فتح المجتمع',
    },
    continueDelete: 'المتابعة إلى الحذف النهائي',
    step3Title: 'التأكيد النهائي',
    step3Desc: 'هذا الإجراء نهائي ولا يمكن التراجع عنه. سيتم حذف البيانات التالية:',
    whatWillBeDeleted: [
      'بيانات ملفك الشخصي (اللقب ورقم الهاتف)',
      'سجل المباريات والإحصاءات',
      'قائمة الأصدقاء وطلبات الصداقة المعلّقة',
      'محادثات الرسائل المباشرة الخاصة بك',
    ],
    confirmCheck: 'أدرك أن حذف حسابي إجراء نهائي ولا يمكن التراجع عنه.',
    deleteForeverBtn: 'حذف الحساب نهائياً',
    deleting: 'جارٍ الحذف...',
    errDeleteFailed: 'تعذر إكمال الحذف حالياً. يرجى المحاولة مرة أخرى.',
  },
  pl: {
    modalTitle: 'Usuń konto',
    stepLabel: (s) => `Krok ${s} z 3`,
    close: 'Zamknij',
    back: 'Wstecz',
    next: 'Dalej',
    cancel: 'Anuluj',
    step1Title: 'Dlaczego opuszczasz Resonance?',
    step1Desc: 'Powiedz nam, co się stało, abyśmy mogli zaproponować lepsze opcje przed trwałym usunięciem.',
    reasons: {
      break: 'Robię sobie przerwę lub spędzam za dużo czasu na grze',
      privacy: 'Mam obawy dotyczące prywatności lub danych',
      notifications: 'Za dużo dźwięków, wiadomości lub powiadomień',
      usability: 'Aplikacja jest trudna w obsłudze lub ma problemy techniczne',
      players: 'Brakuje mi graczy lub ulubionych gier',
      other: 'Inny powód',
    },
    otherPlaceholder: 'Napisz więcej (opcjonalnie)...',
    errPickReason: 'Wybierz powód, aby przejść dalej.',
    step2Title: 'Zanim usuniesz konto na stałe',
    step2Desc: 'Możesz wybrać jedną z tych alternatyw zamiast tracić konto na zawsze:',
    suggestionLabels: {
      deactivateTitle: 'Tymczasowo dezaktywuj konto',
      deactivateDesc: 'Wstrzymaj konto. Twój profil, statystyki i znajomi pozostaną bezpieczni do powrotu.',
      deactivateBtn: 'Dezaktywuj tymczasowo',
      settingsTitle: 'Sprawdź prywatność i dostępność',
      settingsDesc: 'Zmień kontrast, ustawienia czytnika ekranu i preferencje aplikacji.',
      settingsBtn: 'Otwórz ustawienia',
      voiceTitle: 'Wycisz dźwięki i dostosuj głos',
      voiceDesc: 'Wycisz powiadomienia lub dostosuj prędkość lektora w Studiu Głosu.',
      voiceBtn: 'Otwórz Studio Głosu',
      communityTitle: 'Znajdź graczy online',
      communityDesc: 'Sprawdź, kto jest dostępny albo utwórz prywatny stół z botami.',
      communityBtn: 'Otwórz Społeczność',
    },
    continueDelete: 'Przejdź do trwałego usunięcia',
    step3Title: 'Ostateczne potwierdzenie',
    step3Desc: 'Ta operacja jest trwała i nie można jej cofnąć. Usunięte zostaną następujące dane:',
    whatWillBeDeleted: [
      'Twoje dane profilu (pseudonim i numer telefonu)',
      'Historia meczów i statystyki',
      'Lista znajomych oraz oczekujące zaproszenia',
      'Twoje prywatne rozmowy i wiadomości',
    ],
    confirmCheck: 'Rozumiem, że usunięcie konta jest trwałe i nieodwracalne.',
    deleteForeverBtn: 'Usuń konto na stałe',
    deleting: 'Usuwanie...',
    errDeleteFailed: 'Nie udało się usunąć konta. Spróbuj ponownie.',
  },
};

const REASON_ORDER: DeletionReasonId[] = [
  'break',
  'privacy',
  'notifications',
  'usability',
  'players',
  'other',
];

export const DeleteAccountFlow: React.FC<DeleteAccountFlowProps> = ({
  open,
  onClose,
  onDeactivateTemporarily,
  onOpenSettings,
  onOpenVoiceStudio,
  onOpenCommunity,
  onConfirmDelete,
}) => {
  const { locale } = useLanguage();
  const c = COPY[locale];
  const titleId = useId();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [reason, setReason] = useState<DeletionReasonId | null>(null);
  const [customReason, setCustomReason] = useState('');
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setReason(null);
    setCustomReason('');
    setConfirmedCheck(false);
    setError(null);
    setSubmitting(false);
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleStep1Next = () => {
    if (!reason) {
      setError(c.errPickReason);
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleFinalDelete = async () => {
    if (!confirmedCheck || submitting || !reason) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirmDelete(reason, customReason.trim() || undefined);
    } catch {
      setError(c.errDeleteFailed);
      setSubmitting(false);
    }
  };

  const renderSuggestions = () => {
    const s = c.suggestionLabels;
    const cards: Array<{
      key: string;
      icon: React.FC<{ className?: string; 'aria-hidden'?: boolean }>;
      title: string;
      desc: string;
      btn: string;
      action: () => void;
    }> = [];

    if (reason === 'break' || reason === 'other') {
      cards.push({
        key: 'deactivate',
        icon: PauseCircle,
        title: s.deactivateTitle,
        desc: s.deactivateDesc,
        btn: s.deactivateBtn,
        action: () => {
          onClose();
          onDeactivateTemporarily();
        },
      });
    }
    if (reason === 'privacy' || reason === 'usability' || reason === 'other') {
      cards.push({
        key: 'settings',
        icon: reason === 'privacy' ? ShieldCheck : Settings,
        title: s.settingsTitle,
        desc: s.settingsDesc,
        btn: s.settingsBtn,
        action: () => {
          onClose();
          onOpenSettings();
        },
      });
    }
    if (reason === 'notifications' || reason === 'usability') {
      cards.push({
        key: 'voice',
        icon: VolumeX,
        title: s.voiceTitle,
        desc: s.voiceDesc,
        btn: s.voiceBtn,
        action: () => {
          onClose();
          onOpenVoiceStudio();
        },
      });
    }
    if (reason === 'players') {
      cards.push({
        key: 'community',
        icon: Settings,
        title: s.communityTitle,
        desc: s.communityDesc,
        btn: s.communityBtn,
        action: () => {
          onClose();
          onOpenCommunity();
        },
      });
    }
    // Always offer temporary deactivation as a gentle option if not already added
    if (!cards.some((card) => card.key === 'deactivate')) {
      cards.push({
        key: 'deactivate',
        icon: PauseCircle,
        title: s.deactivateTitle,
        desc: s.deactivateDesc,
        btn: s.deactivateBtn,
        action: () => {
          onClose();
          onDeactivateTemporarily();
        },
      });
    }

    return cards.map((card) => {
      const Icon = card.icon;
      return (
        <div
          key={card.key}
          className="rounded-2xl bg-[#11151B] border border-[#262F3B] p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2DC4B6]/15 border border-[#2DC4B6]/35 flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5 text-[#2DC4B6]" aria-hidden />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#F8FAFC]">{card.title}</h3>
              <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">{card.desc}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={card.action}
            className="w-full min-h-[42px] rounded-xl bg-[#1C2430] border border-[#2C3746] text-xs font-bold text-[#6CE8DB] hover:bg-[#242F3F]"
          >
            {card.btn}
          </button>
        </div>
      );
    });
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#141921] border border-[#2C3746] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-[#222B37] bg-[#10141B]">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#E5A93B]">
              {c.stepLabel(step)}
            </div>
            <h2 id={titleId} className="font-display text-lg font-extrabold text-[#F8FAFC]">
              {c.modalTitle}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label={c.close}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#1B222C] border border-[#2C3746] text-[#CBD5E1] hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Step progress bar */}
        <div className="shrink-0 grid grid-cols-3 gap-1.5 px-5 pt-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              aria-hidden="true"
              className={`h-1.5 rounded-full transition-colors ${
                n <= step ? (step === 3 ? 'bg-[#E05252]' : 'bg-[#E5A93B]') : 'bg-[#262F3B]'
              }`}
            />
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          {step === 1 && (
            <>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#F8FAFC]">{c.step1Title}</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{c.step1Desc}</p>
              </div>

              <fieldset className="space-y-2">
                <legend className="sr-only">{c.step1Title}</legend>
                {REASON_ORDER.map((id) => {
                  const selected = reason === id;
                  return (
                    <label
                      key={id}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#1D2430] border-[#E5A93B] text-[#F8FAFC]'
                          : 'bg-[#11151B] border-[#262F3B] text-[#CBD5E1] hover:border-[#334155]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="deletion-reason"
                        value={id}
                        checked={selected}
                        onChange={() => {
                          setReason(id);
                          setError(null);
                        }}
                        className="w-4 h-4 accent-[#E5A93B] shrink-0"
                      />
                      <span className="text-sm leading-snug">{c.reasons[id]}</span>
                    </label>
                  );
                })}
              </fieldset>

              {reason === 'other' && (
                <textarea
                  rows={3}
                  maxLength={300}
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder={c.otherPlaceholder}
                  aria-label={c.otherPlaceholder}
                  className="w-full rounded-xl bg-[#11151B] border border-[#262F3B] p-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60 resize-none"
                />
              )}
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#F8FAFC]">{c.step2Title}</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{c.step2Desc}</p>
              </div>
              <div className="space-y-3">{renderSuggestions()}</div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex items-start gap-3 rounded-2xl bg-[#2A1C1F] border border-[#E05252]/45 p-4">
                <AlertTriangle className="w-5 h-5 text-[#FCA5A5] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#FEE2E2]">{c.step3Title}</h3>
                  <p className="text-xs text-[#FCA5A5] leading-relaxed">{c.step3Desc}</p>
                </div>
              </div>

              <ul className="space-y-2 rounded-2xl bg-[#11151B] border border-[#262F3B] p-4">
                {c.whatWillBeDeleted.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#CBD5E1]">
                    <Trash2 className="w-4 h-4 text-[#E05252] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <label className="flex items-start gap-3 rounded-xl bg-[#11151B] border border-[#2C3746] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedCheck}
                  onChange={(e) => setConfirmedCheck(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#E05252] shrink-0"
                />
                <span className="text-sm text-[#F1F5F9] leading-snug">{c.confirmCheck}</span>
              </label>
            </>
          )}

          {error && (
            <p role="alert" className="text-xs font-semibold text-[#FCA5A5]">
              {error}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 p-4 border-t border-[#222B37] bg-[#10141B] pb-safe flex items-center justify-between gap-2.5">
          {step === 1 ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-4 rounded-xl bg-[#1B222C] border border-[#2C3746] text-xs font-bold text-[#CBD5E1] hover:text-white"
              >
                {c.cancel}
              </button>
              <button
                type="button"
                onClick={handleStep1Next}
                className="min-h-[46px] px-5 rounded-xl bg-[#E5A93B] text-[#11151B] text-xs font-bold flex items-center gap-1.5 hover:bg-[#EEB651]"
              >
                <span>{c.next}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
              </button>
            </>
          ) : step === 2 ? (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[46px] px-4 rounded-xl bg-[#1B222C] border border-[#2C3746] text-xs font-bold text-[#CBD5E1] flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                <span>{c.back}</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="min-h-[46px] px-4 rounded-xl bg-[#2A1C1F] border border-[#E05252]/50 text-xs font-bold text-[#FCA5A5] hover:bg-[#3A2226]"
              >
                {c.continueDelete}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setStep(2)}
                className="min-h-[46px] px-4 rounded-xl bg-[#1B222C] border border-[#2C3746] text-xs font-bold text-[#CBD5E1] flex items-center gap-1.5 disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                <span>{c.back}</span>
              </button>
              <button
                type="button"
                disabled={!confirmedCheck || submitting}
                onClick={() => void handleFinalDelete()}
                className="min-h-[46px] px-5 rounded-xl bg-[#E05252] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#EB6464] disabled:opacity-45"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{submitting ? c.deleting : c.deleteForeverBtn}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
