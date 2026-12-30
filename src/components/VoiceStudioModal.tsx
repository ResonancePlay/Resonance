import React from 'react';
import { AudioLines, Loader2, Play, Square, Volume2, X } from 'lucide-react';
import {
  VOICE_LANGUAGES,
  VOICE_PROFILES,
  type VoiceRole,
} from '../shared/voice';
import type { VoiceSettings } from '../hooks/useVoiceEngine';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppLocale } from '../i18n/translations';
import { StandalonePage } from './StandalonePage';
import { SpeechSpeedSlider } from './SpeechSpeedSlider';

interface VoiceStudioModalProps {
  open: boolean;
  settings: VoiceSettings;
  soundEnabled: boolean;
  studioAvailable: boolean | null;
  speakingRole: VoiceRole | null;
  isLoading: boolean;
  studioError: string | null;
  onUpdate: <K extends keyof VoiceSettings>(key: K, value: VoiceSettings[K]) => void;
  onPreviewSpeechRate?: (rate: number) => void;
  onSelectLocale?: (locale: AppLocale) => void;
  onToggleSound: () => void;
  onAudition: (role: VoiceRole) => void;
  onStop: () => void;
  onClearError: () => void;
  onClose: () => void;
}

const CHARACTER_ORDER: VoiceRole[] = ['announcer', 'atlas', 'zina', 'rami', 'nour', 'narrator'];

export const VoiceStudioModal: React.FC<VoiceStudioModalProps> = ({
  open,
  settings,
  soundEnabled,
  studioAvailable,
  speakingRole,
  isLoading,
  studioError,
  onUpdate,
  onPreviewSpeechRate,
  onSelectLocale,
  onToggleSound,
  onAudition,
  onStop,
  onClearError,
  onClose,
}) => {
  const { t, setLocale } = useLanguage();
  if (!open) return null;

  const toggles: Array<{
    key: 'announcerEnabled' | 'botVoicesEnabled' | 'reactionsEnabled';
    title: string;
    description: string;
  }> = [
    {
      key: 'announcerEnabled',
      title: t.announcerTitle,
      description: t.announcerDesc,
    },
    {
      key: 'botVoicesEnabled',
      title: t.botVoicesTitle,
      description: t.botVoicesDesc,
    },
    {
      key: 'reactionsEnabled',
      title: t.reactionsTitle,
      description: t.reactionsDesc,
    },
  ];

  return (
    <StandalonePage
      title={t.voiceStudioTitle}
      subtitle={t.voiceStudioSubtitle}
      icon={<AudioLines className="w-5 h-5 text-[#2DC4B6]" aria-hidden="true" />}
      onBack={onClose}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Engine Mode */}
        <div>
          <div className="text-xs font-semibold text-[#CBD5E1] mb-2">{t.voiceEngine}</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onUpdate('engineMode', 'studio')}
              className={`min-h-[48px] rounded-xl border px-3 py-2 text-start transition-colors ${
                settings.engineMode === 'studio'
                  ? 'bg-[#1D2430] border-[#E5A93B] text-[#F8FAFC]'
                  : 'bg-[#11151B] border-[#262F3B] text-[#94A3B8] hover:border-[#3A4656]'
              }`}
            >
              <div className="text-sm font-semibold">{t.studioAiVoices}</div>
              <div className="text-[11px] text-[#94A3B8]">
                {studioAvailable === false ? t.studioUnavailable : t.studioAiDesc}
              </div>
            </button>
            <button
              type="button"
              onClick={() => onUpdate('engineMode', 'device')}
              className={`min-h-[48px] rounded-xl border px-3 py-2 text-start transition-colors ${
                settings.engineMode === 'device'
                  ? 'bg-[#1D2430] border-[#2DC4B6] text-[#F8FAFC]'
                  : 'bg-[#11151B] border-[#262F3B] text-[#94A3B8] hover:border-[#3A4656]'
              }`}
            >
              <div className="text-sm font-semibold">{t.deviceVoice}</div>
              <div className="text-[11px] text-[#94A3B8]">{t.deviceVoiceDesc}</div>
            </button>
          </div>
        </div>

        {studioError && (
          <div
            role="alert"
            className="mt-3 rounded-xl bg-[#3A1B1E] border border-[#E05252]/50 px-3.5 py-2.5 text-xs text-[#FECACA] flex items-start justify-between gap-2"
          >
            <span>{studioError}</span>
            <button
              type="button"
              onClick={onClearError}
              className="text-[#FCA5A5] hover:text-white shrink-0"
              aria-label={t.dismiss}
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Language (App & Voices synced) */}
        <div className="mt-4">
          <div className="text-xs font-semibold text-[#CBD5E1] mb-2">{t.appAndVoiceLanguage}</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label={t.languageMenuLabel}>
            {VOICE_LANGUAGES.map((lang) => {
              const active = settings.language === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  lang={lang.locale}
                  onClick={() => {
                    onUpdate('language', lang.id);
                    setLocale(lang.locale);
                    onSelectLocale?.(lang.locale);
                  }}
                  className={`min-h-[42px] rounded-xl border px-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] ${
                    active
                      ? 'bg-[#E5A93B] border-[#E5A93B] text-[#11151B]'
                      : 'bg-[#11151B] border-[#262F3B] text-[#CBD5E1] hover:border-[#3A4656]'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Volume */}
        <div className="mt-4 rounded-xl bg-[#11151B] border border-[#262F3B] p-3.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-[#CBD5E1] flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
              {t.voiceVolume}
            </span>
            <span className="font-mono text-[#94A3B8] tabular-nums">
              {Math.round(settings.volume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            aria-label={t.voiceVolume}
            onChange={(e) => onUpdate('volume', Number(e.target.value))}
            className="w-full accent-[#E5A93B] cursor-pointer"
          />
        </div>

        {/* Offline / Local TTS Playback Speed */}
        <div className="mt-3">
          <SpeechSpeedSlider
            value={settings.speechRate}
            onChange={(rate) => onUpdate('speechRate', rate)}
            onPreview={onPreviewSpeechRate}
            accent="teal"
          />
        </div>

        {/* Toggles */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            role="switch"
            aria-checked={soundEnabled}
            onClick={onToggleSound}
            className={`w-full rounded-xl border p-3 text-start flex items-start justify-between gap-3 transition-colors ${
              soundEnabled
                ? 'bg-[#1D2430] border-[#E5A93B]'
                : 'bg-[#11151B] border-[#262F3B] hover:border-[#3A4656]'
            }`}
          >
            <div>
              <div className="text-sm font-semibold text-[#F1F5F9]">{t.gameFoleyTitle}</div>
              <div className="text-xs text-[#94A3B8] mt-0.5">{t.gameFoleyDesc}</div>
            </div>
            <span
              aria-hidden="true"
              className={`mt-0.5 shrink-0 w-10 h-5 rounded-full flex items-center p-0.5 transition-colors ${
                soundEnabled ? 'bg-[#E5A93B] justify-end' : 'bg-[#334155] justify-start'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
            </span>
          </button>

          {toggles.map((item) => {
            const active = settings[item.key];
            return (
              <button
                key={item.key}
                type="button"
                role="switch"
                aria-checked={active}
                onClick={() => onUpdate(item.key, !active)}
                className={`w-full rounded-xl border p-3 text-start flex items-start justify-between gap-3 transition-colors ${
                  active
                    ? 'bg-[#1D2430] border-[#2DC4B6]'
                    : 'bg-[#11151B] border-[#262F3B] hover:border-[#3A4656]'
                }`}
              >
                <div>
                  <div className="text-sm font-semibold text-[#F1F5F9]">{item.title}</div>
                  <div className="text-xs text-[#94A3B8] mt-0.5">{item.description}</div>
                </div>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 shrink-0 w-10 h-5 rounded-full flex items-center p-0.5 transition-colors ${
                    active ? 'bg-[#2DC4B6] justify-end' : 'bg-[#334155] justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Audition Cast */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#CBD5E1]">{t.previewVoices}</span>
            {(speakingRole || isLoading) && (
              <button
                type="button"
                onClick={onStop}
                className="text-xs font-semibold text-[#FCA5A5] hover:text-white flex items-center gap-1"
              >
                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                {t.stop}
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CHARACTER_ORDER.map((role) => {
              const p = VOICE_PROFILES[role];
              const isPlaying = speakingRole === role;
              const charLabel = p.labels[settings.language] || p.label;
              const charSub = p.subtitles[settings.language] || p.subtitle;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => (isPlaying ? onStop() : onAudition(role))}
                  className={`rounded-xl border px-3 py-2.5 text-start flex items-center justify-between gap-2 transition-colors ${
                    isPlaying
                      ? 'bg-[#1D2430] border-[#E5A93B]'
                      : 'bg-[#11151B] border-[#262F3B] hover:border-[#3A4656]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F1F5F9] truncate">{charLabel}</div>
                    <div className="text-[11px] text-[#94A3B8] truncate">{charSub}</div>
                  </div>
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `${p.accent}22`,
                      color: p.accent,
                    }}
                  >
                    {isPlaying && isLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : isPlaying ? (
                      <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-xs text-[#94A3B8] leading-relaxed">
          {t.voiceStudioTip}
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
