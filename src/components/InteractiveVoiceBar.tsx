import React from 'react';
import { AudioLines, Loader2, Mic, MicOff, Square, Volume2, X } from 'lucide-react';
import {
  QUICK_VOICE_REACTIONS,
  type QuickVoiceReaction,
  VOICE_PROFILES,
  type VoiceRole,
} from '../shared/voice';
import type { GameType } from '../shared/protocol';
import { useLanguage } from '../i18n/LanguageContext';

interface InteractiveVoiceBarProps {
  gameType: GameType;
  isListening: boolean;
  micSupported: boolean;
  interimTranscript: string;
  lastTranscript: string;
  micError: string | null;
  speakingRole: VoiceRole | null;
  speakingText: string;
  isLoadingVoice: boolean;
  voiceError: string | null;
  onToggleMic: () => void;
  onReadBoard: () => void;
  onOpenVoiceStudio?: () => void;
  showVoiceStudioButton?: boolean;
  onStopVoice: () => void;
  onTriggerReaction: (reaction: QuickVoiceReaction) => void;
  onClearMicError: () => void;
  onClearVoiceError: () => void;
}

export const InteractiveVoiceBar: React.FC<InteractiveVoiceBarProps> = ({
  gameType,
  isListening,
  micSupported,
  interimTranscript,
  lastTranscript,
  micError,
  speakingRole,
  speakingText,
  isLoadingVoice,
  voiceError,
  onToggleMic,
  onReadBoard,
  onOpenVoiceStudio,
  showVoiceStudioButton = true,
  onStopVoice,
  onTriggerReaction,
  onClearMicError,
  onClearVoiceError,
}) => {
  const { meta, t } = useLanguage();
  const activeProfile = speakingRole ? VOICE_PROFILES[speakingRole] : null;
  const reactions = QUICK_VOICE_REACTIONS.filter((r) => {
    if (r.id === 'uno') return gameType === 'uno';
    if (r.id === 'hez2') return gameType === 'lkarta';
    return true;
  }).map((r) => ({
    ...r,
    label: t.quickReactions[r.id].label,
    spoken: t.quickReactions[r.id].spoken,
  }));

  return (
    <section
      aria-label={t.voiceStudioTitle}
      className="rounded-2xl bg-[#161B22]/95 border border-[#262F3B] p-3 space-y-2.5"
    >
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleMic}
          aria-pressed={isListening}
          aria-label={isListening ? t.listening : t.speakCommand}
          className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap ${
            isListening
              ? 'bg-[#2DC4B6] text-[#081214] ring-2 ring-[#2DC4B6]/50'
              : micSupported
                ? 'bg-[#11151B] border border-[#2C3746] text-[#F1F5F9] hover:border-[#2DC4B6]/60'
                : 'bg-[#11151B] border border-[#262F3B] text-[#64748B]'
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4 animate-pulse" aria-hidden="true" />
              {t.listening}
            </>
          ) : (
            <>
              <Mic className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
              {t.speakCommand}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onReadBoard}
          className="min-h-[42px] px-3 rounded-xl bg-[#11151B] border border-[#262F3B] text-xs font-semibold text-[#CBD5E1] hover:text-[#F1F5F9] hover:border-[#E5A93B]/60 flex items-center gap-1.5 whitespace-nowrap"
        >
          <Volume2 className="w-4 h-4 text-[#E5A93B]" aria-hidden="true" />
          {t.readTable}
        </button>

        {showVoiceStudioButton && onOpenVoiceStudio && (
          <button
            type="button"
            onClick={onOpenVoiceStudio}
            className="min-h-[42px] px-3 rounded-xl bg-[#11151B] border border-[#262F3B] text-xs font-semibold text-[#CBD5E1] hover:text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap"
          >
            <AudioLines className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
            {t.voicesShort}
          </button>
        )}

        {(speakingRole || isLoadingVoice) && (
          <button
            type="button"
            onClick={onStopVoice}
            aria-label={t.stop}
            className="min-h-[42px] px-3 rounded-xl bg-[#2A1C1F] border border-[#E05252]/40 text-xs font-semibold text-[#FCA5A5] hover:text-white flex items-center gap-1.5 ms-auto"
          >
            <Square className="w-3 h-3 fill-current" aria-hidden="true" />
            {t.stop}
          </button>
        )}
      </div>

      {/* Live Dialogue / Subtitle Strip */}
      {(isListening || speakingText || isLoadingVoice) && (
        <div
          className="rounded-xl bg-[#11151B] border border-[#262F3B] px-3 py-2 flex items-center gap-2.5 text-xs"
          role="status"
          aria-live="polite"
        >
          {isListening ? (
            <>
              <span className="w-2 h-2 rounded-full bg-[#2DC4B6] animate-pulse shrink-0" />
              <span className="text-[#CBD5E1] truncate">
                {interimTranscript || t.listeningHint}
              </span>
            </>
          ) : isLoadingVoice && !speakingText ? (
            <>
              <Loader2 className="w-3.5 h-3.5 text-[#E5A93B] animate-spin shrink-0" aria-hidden="true" />
              <span className="text-[#94A3B8]">{t.preparingVoice}</span>
            </>
          ) : (
            <>
              <span
                className="font-bold shrink-0"
                style={{ color: activeProfile?.accent || '#E5A93B' }}
              >
                {activeProfile?.labels[meta.voiceLocale] || activeProfile?.label || ''}:
              </span>
              <span className="text-[#F1F5F9] leading-snug">{speakingText}</span>
            </>
          )}
        </div>
      )}

      {!isListening && !speakingText && lastTranscript && (
        <div className="text-[11px] text-[#94A3B8] truncate px-0.5">
          {t.heardLabel}: &ldquo;{lastTranscript}&rdquo;
        </div>
      )}

      {/* Quick Spoken Reactions */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {reactions.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => onTriggerReaction(r)}
            className="min-h-[34px] px-2.5 rounded-lg bg-[#11151B] border border-[#262F3B] text-[11px] font-semibold text-[#CBD5E1] hover:border-[#E5A93B]/60 hover:text-[#F8FAFC] whitespace-nowrap shrink-0 transition-colors"
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Inline Errors */}
      {micError && (
        <div className="rounded-lg bg-[#3A1B1E] border border-[#E05252]/40 px-2.5 py-1.5 text-[11px] text-[#FECACA] flex items-center justify-between gap-2">
          <span>{micError}</span>
          <button type="button" onClick={onClearMicError} aria-label={t.dismiss}>
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
      {voiceError && (
        <div className="rounded-lg bg-[#3A1B1E] border border-[#E05252]/40 px-2.5 py-1.5 text-[11px] text-[#FECACA] flex items-center justify-between gap-2">
          <span>{voiceError}</span>
          <button type="button" onClick={onClearVoiceError} aria-label={t.dismiss}>
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
};
