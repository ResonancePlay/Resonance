import React from 'react';
import { Accessibility, AudioLines, Globe, Volume2 } from 'lucide-react';
import type { AccessibilitySettings } from '../hooks/useAccessibility';
import { useLanguage } from '../i18n/LanguageContext';
import { LOCALE_ORDER, LOCALES, type AppLocale } from '../i18n/translations';
import { StandalonePage } from './StandalonePage';
import { SpeechSpeedSlider } from './SpeechSpeedSlider';

interface AccessibilityModalProps {
  open: boolean;
  settings: AccessibilitySettings;
  onUpdate: <K extends keyof AccessibilitySettings>(
    key: K,
    value: AccessibilitySettings[K]
  ) => void;
  onTestSpeech: () => void;
  onPreviewSpeechRate?: (rate: number) => void;
  onSelectLocale?: (locale: AppLocale) => void;
  onOpenVoiceStudio?: () => void;
  onClose: () => void;
}

export const AccessibilityModal: React.FC<AccessibilityModalProps> = ({
  open,
  settings,
  onUpdate,
  onTestSpeech,
  onPreviewSpeechRate,
  onSelectLocale,
  onOpenVoiceStudio,
  onClose,
}) => {
  const { locale, t, setLocale } = useLanguage();
  if (!open) return null;

  const toggles: Array<{
    key: 'speechEnabled' | 'highContrast' | 'largeText' | 'reduceMotion';
    title: string;
    description: string;
  }> = [
    {
      key: 'speechEnabled',
      title: t.a11ySpeechTitle,
      description: t.a11ySpeechDesc,
    },
    {
      key: 'highContrast',
      title: t.a11yContrastTitle,
      description: t.a11yContrastDesc,
    },
    {
      key: 'largeText',
      title: t.a11yLargeTextTitle,
      description: t.a11yLargeTextDesc,
    },
    {
      key: 'reduceMotion',
      title: t.a11yReduceMotionTitle,
      description: t.a11yReduceMotionDesc,
    },
  ];

  return (
    <StandalonePage
      title={t.a11yTitle}
      subtitle={t.a11ySubtitle}
      icon={<Accessibility className="w-5 h-5 text-[#E5A93B]" aria-hidden="true" />}
      onBack={onClose}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Accessible Direct Language Key */}
        <section className="rounded-xl bg-[#161B22] border border-[#262F3B] p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#F1F5F9]">
            <Globe className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
            {t.a11yLanguageTitle}
          </div>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-2.5">{t.a11yLanguageDesc}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label={t.languageMenuLabel}>
            {LOCALE_ORDER.map((code) => {
              const item = LOCALES[code];
              const active = locale === code;
              return (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  lang={code}
                  dir={item.dir}
                  onClick={() => {
                    setLocale(code);
                    onSelectLocale?.(code);
                  }}
                  className={`min-h-[42px] rounded-lg border px-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] ${
                    active
                      ? 'bg-[#E5A93B] border-[#E5A93B] text-[#11151B]'
                      : 'bg-[#161B22] border-[#262F3B] text-[#E2E8F0] hover:border-[#3A4656]'
                  }`}
                >
                  {item.nativeName}
                </button>
              );
            })}
          </div>
        </section>

        <div className="space-y-2.5">
          {toggles.map((item) => {
            const active = settings[item.key];
            return (
              <button
                key={item.key}
                type="button"
                role="switch"
                aria-checked={active}
                onClick={() => onUpdate(item.key, !active)}
                className={`w-full rounded-xl border p-3.5 text-start flex items-start justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] ${
                  active
                    ? 'bg-[#1D2430] border-[#E5A93B]'
                    : 'bg-[#11151B] border-[#262F3B] hover:border-[#3A4656]'
                }`}
              >
                <div>
                  <div className="text-sm font-semibold text-[#F1F5F9]">{item.title}</div>
                  <div className="text-xs text-[#94A3B8] mt-0.5 leading-relaxed">
                    {item.description}
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 shrink-0 w-11 h-6 rounded-full flex items-center p-0.5 transition-colors ${
                    active ? 'bg-[#E5A93B] justify-end' : 'bg-[#334155] justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Offline / Local TTS Playback Speed Slider */}
        <SpeechSpeedSlider
          value={settings.speechRate}
          onChange={(rate) => onUpdate('speechRate', rate)}
          onPreview={onPreviewSpeechRate}
          accent="teal"
        />

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onTestSpeech}
            className="min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] text-xs font-semibold text-[#2DC4B6] flex items-center justify-center gap-2 hover:bg-[#1C2430]"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            {t.testVoiceReader}
          </button>
          {onOpenVoiceStudio && (
            <button
              type="button"
              onClick={() => onOpenVoiceStudio()}
              className="min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] text-xs font-semibold text-[#E5A93B] flex items-center justify-center gap-2 hover:bg-[#1C2430]"
            >
              <AudioLines className="w-4 h-4" aria-hidden="true" />
              {t.openVoicesStudio}
            </button>
          )}
        </div>

        <p className="text-xs text-[#94A3B8] leading-relaxed">
          {t.a11yFooterNote}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-[#E5A93B] text-[#11151B] text-sm font-bold hover:bg-[#EEB651]"
        >
          {t.done}
        </button>
      </div>
    </StandalonePage>
  );
};
