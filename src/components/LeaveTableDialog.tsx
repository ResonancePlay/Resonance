import React, { useEffect, useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppLocale } from '../shared/protocol';

interface LeaveTableDialogProps {
  open: boolean;
  gameName: string;
  isMatchActive: boolean;
  fallbackFocusRef?: React.RefObject<HTMLElement | null>;
  onConfirm: () => void;
  onCancel: () => void;
  onAnnounce?: (message: string) => void;
}

interface DialogStrings {
  title: string;
  question: (gameName: string) => string;
  activeWarning: string;
  yes: string;
  yesAria: string;
  no: string;
  noAria: string;
  announcePrompt: (gameName: string, isMatchActive: boolean) => string;
  announceStay: string;
}

const STRINGS: Record<AppLocale, DialogStrings> = {
  en: {
    title: 'Leave Table?',
    question: (gameName) => `Are you sure you want to leave the ${gameName} table?`,
    activeWarning: 'Your current match is still active.',
    yes: 'Yes',
    yesAria: 'Yes, leave the table',
    no: 'No',
    noAria: 'No, stay at the table',
    announcePrompt: (gameName, isMatchActive) =>
      `Leave Table? Are you sure you want to leave the ${gameName} table?${
        isMatchActive ? ' Your current match is still active.' : ''
      } Choose Yes to leave, or No to stay in the match.`,
    announceStay: 'Staying at the table.',
  },
  es: {
    title: '¿Salir de la mesa?',
    question: (gameName) => `¿Seguro que quieres salir de la mesa de ${gameName}?`,
    activeWarning: 'Tu partida actual sigue en curso.',
    yes: 'Sí',
    yesAria: 'Sí, salir de la mesa',
    no: 'No',
    noAria: 'No, permanecer en la mesa',
    announcePrompt: (gameName, isMatchActive) =>
      `¿Salir de la mesa? ¿Seguro que quieres salir de la mesa de ${gameName}?${
        isMatchActive ? ' Tu partida actual sigue en curso.' : ''
      } Elige Sí para salir o No para quedarte en la partida.`,
    announceStay: 'Sigues en la mesa.',
  },
  ar: {
    title: 'مغادرة الطاولة؟',
    question: (gameName) => `هل أنت متأكد أنك تريد مغادرة طاولة ${gameName}؟`,
    activeWarning: 'مباراتك الحالية لا تزال جارية.',
    yes: 'نعم',
    yesAria: 'نعم، مغادرة الطاولة',
    no: 'لا',
    noAria: 'لا، البقاء على الطاولة',
    announcePrompt: (gameName, isMatchActive) =>
      `مغادرة الطاولة؟ هل أنت متأكد أنك تريد مغادرة طاولة ${gameName}؟${
        isMatchActive ? ' مباراتك الحالية لا تزال جارية.' : ''
      } اختر نعم للمغادرة، أو لا للبقاء في المباراة.`,
    announceStay: 'ستبقى على الطاولة.',
  },
  pl: {
    title: 'Opuścić stół?',
    question: (gameName) => `Czy na pewno chcesz opuścić stół ${gameName}?`,
    activeWarning: 'Twój obecny mecz nadal trwa.',
    yes: 'Tak',
    yesAria: 'Tak, opuść stół',
    no: 'Nie',
    noAria: 'Nie, zostań przy stole',
    announcePrompt: (gameName, isMatchActive) =>
      `Opuścić stół? Czy na pewno chcesz opuścić stół ${gameName}?${
        isMatchActive ? ' Twój obecny mecz nadal trwa.' : ''
      } Wybierz Tak, aby wyjść, lub Nie, aby zostać w meczu.`,
    announceStay: 'Zostajesz przy stole.',
  },
};

export const LeaveTableDialog: React.FC<LeaveTableDialogProps> = ({
  open,
  gameName,
  isMatchActive,
  fallbackFocusRef,
  onConfirm,
  onCancel,
  onAnnounce,
}) => {
  const { locale } = useLanguage();
  const s = STRINGS[locale];
  const titleId = useId();
  const descId = useId();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const noBtnRef = useRef<HTMLButtonElement | null>(null);
  const yesBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const skipRestoreFocusRef = useRef(false);

  const onCancelRef = useRef(onCancel);
  const onAnnounceRef = useRef(onAnnounce);
  const stringsRef = useRef(s);
  const gameNameRef = useRef(gameName);
  const isMatchActiveRef = useRef(isMatchActive);

  useEffect(() => {
    onCancelRef.current = onCancel;
    onAnnounceRef.current = onAnnounce;
    stringsRef.current = s;
    gameNameRef.current = gameName;
    isMatchActiveRef.current = isMatchActive;
  }, [onCancel, onAnnounce, s, gameName, isMatchActive]);

  useEffect(() => {
    if (!open) return;

    skipRestoreFocusRef.current = false;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    // Focus the safe default ("No") button immediately and confirm on next frame
    // in case a drawer just closed in the same render pass.
    noBtnRef.current?.focus();
    const rafId = window.requestAnimationFrame(() => {
      if (dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
        noBtnRef.current?.focus();
      }
    });

    onAnnounceRef.current?.(
      stringsRef.current.announcePrompt(gameNameRef.current, isMatchActiveRef.current)
    );

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onAnnounceRef.current?.(stringsRef.current.announceStay);
        onCancelRef.current();
        return;
      }

      if (e.key === 'Tab') {
        const focusables = [noBtnRef.current, yesBtnRef.current].filter(
          (el): el is HTMLButtonElement => Boolean(el)
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (e.shiftKey) {
          if (active === first || !dialogRef.current?.contains(active)) {
            e.preventDefault();
            e.stopPropagation();
            last.focus();
          }
        } else if (active === last || !dialogRef.current?.contains(active)) {
          e.preventDefault();
          e.stopPropagation();
          first.focus();
        }
        return;
      }

      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown'
      ) {
        // Keep arrow navigation inside the dialog and prevent underlying game controls
        e.preventDefault();
        e.stopPropagation();
        if (document.activeElement === noBtnRef.current) {
          yesBtnRef.current?.focus();
        } else {
          noBtnRef.current?.focus();
        }
        return;
      }

      // Prevent game-table single-key shortcuts while the confirmation dialog is active
      if (e.key !== 'Enter' && e.key !== ' ') {
        e.stopPropagation();
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (!dialogRef.current) return;
      const target = e.target;
      if (target instanceof Node && !dialogRef.current.contains(target)) {
        noBtnRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('focusin', handleFocusIn, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('focusin', handleFocusIn, true);

      if (skipRestoreFocusRef.current) return;
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected && prev !== document.body) {
        prev.focus();
      } else {
        fallbackFocusRef?.current?.focus();
      }
    };
  }, [open, fallbackFocusRef]);

  if (!open) return null;

  const handleStay = () => {
    onAnnounce?.(s.announceStay);
    onCancel();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleStay();
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="w-full max-w-sm rounded-3xl bg-[#141921] border border-[#2C3746] shadow-2xl p-6 space-y-5"
      >
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#2A1C1F] border border-[#E05252]/40 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-[#FCA5A5]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2
              id={titleId}
              className="font-display text-xl font-extrabold text-[#F8FAFC] tracking-tight"
            >
              {s.title}
            </h2>
            <p id={descId} className="text-sm text-[#CBD5E1] leading-relaxed">
              {s.question(gameName)}
              {isMatchActive ? ` ${s.activeWarning}` : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            ref={noBtnRef}
            type="button"
            onClick={handleStay}
            aria-label={s.noAria}
            className="min-h-[48px] rounded-2xl bg-[#1C2430] border border-[#2C3746] text-sm font-bold text-[#F8FAFC] hover:bg-[#253041] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DC4B6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141921] transition-colors"
          >
            {s.no}
          </button>
          <button
            ref={yesBtnRef}
            type="button"
            onClick={() => {
              skipRestoreFocusRef.current = true;
              onConfirm();
            }}
            aria-label={s.yesAria}
            className="min-h-[48px] rounded-2xl bg-[#E05252] text-sm font-bold text-white hover:bg-[#EB6464] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCA5A5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141921] transition-colors"
          >
            {s.yes}
          </button>
        </div>
      </div>
    </div>
  );
};
