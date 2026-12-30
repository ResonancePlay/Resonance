import React from 'react';
import { Gauge, Play } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppLocale } from '../shared/protocol';

export const SPEECH_RATE_MIN = 0.5;
export const SPEECH_RATE_MAX = 2.0;
export const SPEECH_RATE_STEP = 0.05;
export const SPEECH_RATE_PRESETS: readonly number[] = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

export function clampSpeechRate(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1.0;
  return Math.round(Math.max(SPEECH_RATE_MIN, Math.min(SPEECH_RATE_MAX, num)) * 100) / 100;
}

export function formatSpeechRate(rate: number): string {
  const clamped = clampSpeechRate(rate);
  return Number.isInteger(clamped) ? `${clamped.toFixed(1)}x` : `${clamped.toFixed(2).replace(/0$/, '')}x`;
}

const COPY: Record<
  AppLocale,
  {
    label: string;
    hint: string;
    slower: string;
    normal: string;
    faster: string;
    preview: string;
  }
> = {
  en: {
    label: 'Offline Voice Playback Speed',
    hint: 'Controls on-device speech rate and saved audio playback. Saved automatically.',
    slower: '0.5x Slower',
    normal: '1.0x Normal',
    faster: '2.0x Faster',
    preview: 'Test speed',
  },
  es: {
    label: 'Velocidad de voz sin conexión',
    hint: 'Controla la velocidad de lectura en el dispositivo y el audio guardado. Se guarda automáticamente.',
    slower: '0.5x Lento',
    normal: '1.0x Normal',
    faster: '2.0x Rápido',
    preview: 'Probar',
  },
  ar: {
    label: 'سرعة نطق الصوت بدون إنترنت',
    hint: 'تتحكم في سرعة القراءة المحلية والصوت المحفوظ داخل التطبيق. تُحفظ تلقائياً.',
    slower: '0.5x أبطأ',
    normal: '1.0x عادي',
    faster: '2.0x أسرع',
    preview: 'تجربة',
  },
  pl: {
    label: 'Prędkość głosu offline',
    hint: 'Steruje tempem mowy systemowej i zapisanego dźwięku w aplikacji. Zapisywane automatycznie.',
    slower: '0.5x Wolniej',
    normal: '1.0x Normalnie',
    faster: '2.0x Szybciej',
    preview: 'Testuj',
  },
};

interface SpeechSpeedSliderProps {
  value: number;
  onChange: (rate: number) => void;
  onPreview?: (rate: number) => void;
  accent?: 'amber' | 'teal';
}

export const SpeechSpeedSlider: React.FC<SpeechSpeedSliderProps> = ({
  value,
  onChange,
  onPreview,
  accent = 'teal',
}) => {
  const { locale } = useLanguage();
  const copy = COPY[locale];
  const rate = clampSpeechRate(value);

  const activePresetClass =
    accent === 'amber'
      ? 'bg-[#E5A93B] border-[#E5A93B] text-[#11151B]'
      : 'bg-[#2DC4B6] border-[#2DC4B6] text-[#0E1217]';

  const sliderAccent = accent === 'amber' ? 'accent-[#E5A93B]' : 'accent-[#2DC4B6]';

  return (
    <div className="rounded-xl bg-[#11151B] border border-[#262F3B] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#CBD5E1] flex items-center gap-1.5">
          <Gauge
            className={`w-3.5 h-3.5 ${accent === 'amber' ? 'text-[#E5A93B]' : 'text-[#2DC4B6]'}`}
            aria-hidden="true"
          />
          <span>{copy.label}</span>
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="font-mono font-bold text-[#F8FAFC] tabular-nums text-xs"
            aria-live="polite"
          >
            {formatSpeechRate(rate)}
          </span>
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(rate)}
              className="min-h-[28px] px-2 rounded-lg bg-[#161B22] border border-[#2C3746] text-[11px] font-semibold text-[#6CE8DB] hover:bg-[#1E2633] flex items-center gap-1"
            >
              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
              <span>{copy.preview}</span>
            </button>
          )}
        </div>
      </div>

      <p className="text-[11px] text-[#94A3B8] leading-snug">{copy.hint}</p>

      <input
        type="range"
        min={SPEECH_RATE_MIN}
        max={SPEECH_RATE_MAX}
        step={SPEECH_RATE_STEP}
        value={rate}
        aria-label={copy.label}
        aria-valuemin={SPEECH_RATE_MIN}
        aria-valuemax={SPEECH_RATE_MAX}
        aria-valuenow={rate}
        aria-valuetext={formatSpeechRate(rate)}
        onChange={(e) => onChange(clampSpeechRate(e.target.value))}
        className={`w-full cursor-pointer ${sliderAccent}`}
      />

      <div className="flex items-center justify-between text-[10px] text-[#64748B] tabular-nums">
        <span>{copy.slower}</span>
        <span>{copy.normal}</span>
        <span>{copy.faster}</span>
      </div>

      <div className="grid grid-cols-6 gap-1 pt-0.5" role="group" aria-label={copy.label}>
        {SPEECH_RATE_PRESETS.map((preset) => {
          const active = Math.abs(rate - preset) < 0.01;
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(preset)}
              className={`min-h-[34px] rounded-lg border text-[11px] font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] ${
                active
                  ? activePresetClass
                  : 'bg-[#161B22] border-[#262F3B] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#3A4656]'
              }`}
            >
              {formatSpeechRate(preset)}
            </button>
          );
        })}
      </div>
    </div>
  );
};
