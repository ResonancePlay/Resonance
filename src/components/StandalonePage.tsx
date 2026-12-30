import React, { useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const BACK_LABELS = {
  en: 'Back',
  es: 'Atrás',
  ar: 'رجوع',
  pl: 'Wstecz',
} as const;

interface StandalonePageProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  icon?: React.ReactNode;
  backLabel?: string;
  headerAction?: React.ReactNode;
  maxWidthClass?: string;
  onBack: () => void;
  children: React.ReactNode;
}

export const StandalonePage: React.FC<StandalonePageProps> = ({
  title,
  subtitle,
  eyebrow,
  icon,
  backLabel,
  headerAction,
  maxWidthClass = 'max-w-2xl',
  onBack,
  children,
}) => {
  const { locale } = useLanguage();
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const resolvedBackLabel = backLabel || BACK_LABELS[locale];

  useEffect(() => {
    window.scrollTo(0, 0);
    const frame = window.requestAnimationFrame(() => {
      headingRef.current?.focus();
    });
    const prevTitle = document.title;
    document.title = `${title} — Resonance`;
    return () => {
      window.cancelAnimationFrame(frame);
      document.title = prevTitle;
    };
  }, [title]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onBack]);

  return (
    <div className="min-h-dvh flex flex-col bg-[#0E1116] text-[#F1F5F9]">
      <header className="sticky top-0 z-20 min-h-[56px] pt-safe bg-[#0E1116]/95 backdrop-blur-md border-b border-[#1E2530]">
        <div
          className={`${maxWidthClass} mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-3`}
        >
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-3 rounded-xl bg-[#161B22] border border-[#262F3B] text-sm font-semibold text-[#F1F5F9] hover:bg-[#1E2530] flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B]"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180 shrink-0" aria-hidden="true" />
            <span>{resolvedBackLabel}</span>
          </button>

          {headerAction ? (
            <div className="flex items-center gap-2 shrink-0">{headerAction}</div>
          ) : (
            <span className="font-display font-extrabold tracking-tight text-sm text-[#94A3B8]">
              Resonance
            </span>
          )}
        </div>
      </header>

      <main
        className={`flex-1 w-full ${maxWidthClass} mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-safe`}
      >
        <div className="flex items-start gap-3.5 pb-5 mb-5 border-b border-[#1E2530]">
          {icon && (
            <div className="w-11 h-11 rounded-xl bg-[#161B22] border border-[#262F3B] flex items-center justify-center shrink-0">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            {eyebrow && (
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2DC4B6] mb-0.5">
                {eyebrow}
              </div>
            )}
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F8FAFC] leading-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] rounded-md"
            >
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-sm text-[#94A3B8] leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {children}
      </main>
    </div>
  );
};
