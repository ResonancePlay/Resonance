import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { LOCALE_ORDER, LOCALES, type AppLocale } from '../i18n/translations';

interface LanguageSwitcherProps {
  onSelectLocale?: (locale: AppLocale) => void;
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  onSelectLocale,
  compact = false,
}) => {
  const { locale, meta, t, setLocale } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = Math.max(0, LOCALE_ORDER.indexOf(locale));
      window.setTimeout(() => itemRefs.current[idx]?.focus(), 10);
    }
  }, [open, locale]);

  const choose = (next: AppLocale) => {
    setLocale(next);
    onSelectLocale?.(next);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      itemRefs.current[(idx + 1) % LOCALE_ORDER.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      itemRefs.current[(idx - 1 + LOCALE_ORDER.length) % LOCALE_ORDER.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      itemRefs.current[LOCALE_ORDER.length - 1]?.focus();
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t.languageButtonLabel}: ${meta.nativeName}`}
        onClick={() => setOpen((v) => !v)}
        className={`min-h-[38px] ${compact ? 'px-2' : 'px-2.5'} rounded-lg bg-[#161B22] border border-[#262F3B] hover:border-[#2DC4B6]/60 text-xs font-bold text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B]`}
      >
        <Globe className="w-3.5 h-3.5 text-[#2DC4B6]" aria-hidden="true" />
        <span>{meta.shortLabel}</span>
        <ChevronDown className="w-3 h-3 text-[#94A3B8]" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t.languageMenuLabel}
          className="absolute end-0 mt-1.5 w-48 rounded-xl bg-[#161B22] border border-[#2C3746] shadow-2xl p-1.5 z-50"
        >
          {LOCALE_ORDER.map((code, idx) => {
            const item = LOCALES[code];
            const active = locale === code;
            return (
              <button
                key={code}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                lang={code}
                dir={item.dir}
                onClick={() => choose(code)}
                onKeyDown={(e) => handleMenuKeyDown(e, idx)}
                className={`w-full min-h-[44px] rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-start text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] ${
                  active
                    ? 'bg-[#1D2430] text-[#E5A93B] font-bold'
                    : 'text-[#E2E8F0] hover:bg-[#1E2530]'
                }`}
              >
                <span>
                  <span className="block leading-tight">{item.nativeName}</span>
                  <span className="block text-[11px] font-normal text-[#94A3B8]">
                    {item.englishName}
                  </span>
                </span>
                {active && <Check className="w-4 h-4 text-[#2DC4B6] shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
