import React, { useEffect, useRef } from 'react';
import {
  Headphones,
  Loader2,
  Mic,
  MicOff,
  Phone,
  SlidersHorizontal,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { VOICE_PROFILES, type VoiceRole } from '../shared/voice';
import type {
  MicPermissionState,
  VoiceCallStatus,
  VoicePeerState,
} from '../hooks/useVoiceCall';
import type { AppLocale } from '../shared/protocol';
import { VoiceChatPanel } from './VoiceChatPanel';

interface GameVoiceDockProps {
  isListening: boolean;
  micSupported: boolean;
  interimTranscript: string;
  micError: string | null;
  speakingRole: VoiceRole | null;
  speakingText: string;
  isLoadingVoice: boolean;
  voiceError: string | null;
  onToggleMic: () => void;
  onReadBoard: () => void;
  onStopVoice: () => void;
  onClearMicError: () => void;
  onClearVoiceError: () => void;
  // Optional live voice chat (online non-spectator only)
  showVoiceChat?: boolean;
  voiceSheetOpen?: boolean;
  onSetVoiceSheetOpen?: (open: boolean) => void;
  voiceStatus?: VoiceCallStatus;
  peers?: VoicePeerState[];
  humanCount?: number;
  inVoiceCount?: number;
  micEnabled?: boolean;
  pttMode?: boolean;
  pttActive?: boolean;
  muteOnJoin?: boolean;
  micPermission?: MicPermissionState;
  listenOnly?: boolean;
  isSpeakerMuted?: boolean;
  localSpeaking?: boolean;
  durationSeconds?: number;
  voiceCallError?: string | null;
  onJoinVoice?: () => void;
  onRetryMic?: () => void;
  onLeaveVoice?: () => void;
  onToggleMute?: () => void;
  onTogglePttMode?: () => void;
  onSetPttActive?: (active: boolean) => void;
  onToggleMuteOnJoin?: () => void;
  onToggleSpeaker?: () => void;
  onClearVoiceCallError?: () => void;
}

const LABELS: Record<
  AppLocale,
  {
    cmdBtn: string;
    voiceJoin: string;
    voiceMicOn: string;
    voiceMicOff: string;
    voiceHold: string;
    voiceSettings: string;
    voiceSheetTitle: string;
    close: string;
  }
> = {
  en: {
    cmdBtn: 'Command',
    voiceJoin: 'Voice',
    voiceMicOn: 'Mic On',
    voiceMicOff: 'Muted',
    voiceHold: 'Hold',
    voiceSettings: 'Voice chat controls',
    voiceSheetTitle: 'Voice Chat',
    close: 'Close',
  },
  es: {
    cmdBtn: 'Comando',
    voiceJoin: 'Voz',
    voiceMicOn: 'Micro',
    voiceMicOff: 'Silencio',
    voiceHold: 'Mantener',
    voiceSettings: 'Controles de voz',
    voiceSheetTitle: 'Chat de voz',
    close: 'Cerrar',
  },
  ar: {
    cmdBtn: 'أمر صوتي',
    voiceJoin: 'دردشة',
    voiceMicOn: 'المايك',
    voiceMicOff: 'مكتوم',
    voiceHold: 'اضغط',
    voiceSettings: 'إعدادات الدردشة الصوتية',
    voiceSheetTitle: 'الدردشة الصوتية',
    close: 'إغلاق',
  },
  pl: {
    cmdBtn: 'Polecenie',
    voiceJoin: 'Głos',
    voiceMicOn: 'Mikr.',
    voiceMicOff: 'Wycisz.',
    voiceHold: 'Trzymaj',
    voiceSettings: 'Sterowanie czatem głosowym',
    voiceSheetTitle: 'Czat głosowy',
    close: 'Zamknij',
  },
};

export const GameVoiceDock: React.FC<GameVoiceDockProps> = ({
  isListening,
  micSupported,
  interimTranscript,
  micError,
  speakingRole,
  speakingText,
  isLoadingVoice,
  voiceError,
  onToggleMic,
  onReadBoard,
  onStopVoice,
  onClearMicError,
  onClearVoiceError,
  showVoiceChat = false,
  voiceSheetOpen = false,
  onSetVoiceSheetOpen,
  voiceStatus = 'idle',
  peers = [],
  humanCount = 0,
  inVoiceCount = 0,
  micEnabled = false,
  pttMode = false,
  pttActive = false,
  muteOnJoin = false,
  micPermission = 'unknown',
  listenOnly = false,
  isSpeakerMuted = false,
  localSpeaking = false,
  durationSeconds = 0,
  voiceCallError = null,
  onJoinVoice,
  onRetryMic,
  onLeaveVoice,
  onToggleMute,
  onTogglePttMode,
  onSetPttActive,
  onToggleMuteOnJoin,
  onToggleSpeaker,
  onClearVoiceCallError,
}) => {
  const { locale, meta, t } = useLanguage();
  const l = LABELS[locale];
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const activeProfile = speakingRole ? VOICE_PROFILES[speakingRole] : null;
  const isJoined =
    voiceStatus === 'connected' ||
    voiceStatus === 'joining' ||
    voiceStatus === 'reconnecting';
  const hasOtherHumans = humanCount > 1;
  const anyTalking =
    localSpeaking || peers.some((p) => p.speaking && !isSpeakerMuted);

  useEffect(() => {
    if (!voiceSheetOpen || !onSetVoiceSheetOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSetVoiceSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [voiceSheetOpen, onSetVoiceSheetOpen]);

  const showFloatingStatus =
    isListening || Boolean(speakingText) || isLoadingVoice || Boolean(micError) || Boolean(voiceError);

  return (
    <>
      <div className="relative shrink-0">
        {/* Ephemeral floating status / subtitle pill (takes 0px layout height) */}
        {showFloatingStatus && (
          <div className="pointer-events-auto absolute bottom-full inset-x-0 mb-1.5 z-20 space-y-1">
            {(isListening || speakingText || isLoadingVoice) && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl bg-[#0F131A]/95 backdrop-blur-md border border-[#2C3746] px-3 py-1.5 flex items-center gap-2 text-xs shadow-lg"
              >
                {isListening ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-[#2DC4B6] animate-pulse shrink-0" />
                    <span className="text-[#E2E8F0] truncate">
                      {interimTranscript || t.listeningHint}
                    </span>
                  </>
                ) : isLoadingVoice && !speakingText ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 text-[#E5A93B] animate-spin shrink-0" aria-hidden="true" />
                    <span className="text-[#94A3B8] truncate">{t.preparingVoice}</span>
                  </>
                ) : (
                  <>
                    <span
                      className="font-bold shrink-0"
                      style={{ color: activeProfile?.accent || '#E5A93B' }}
                    >
                      {activeProfile?.labels[meta.voiceLocale] || activeProfile?.label || ''}:
                    </span>
                    <span className="text-[#F8FAFC] truncate">{speakingText}</span>
                  </>
                )}
              </div>
            )}
            {micError && (
              <div className="rounded-xl bg-[#3A1B1E]/95 border border-[#E05252]/50 px-3 py-1.5 text-[11px] text-[#FECACA] flex items-center justify-between gap-2 shadow-lg">
                <span className="truncate">{micError}</span>
                <button type="button" onClick={onClearMicError} aria-label={t.dismiss}>
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            {voiceError && (
              <div className="rounded-xl bg-[#3A1B1E]/95 border border-[#E05252]/50 px-3 py-1.5 text-[11px] text-[#FECACA] flex items-center justify-between gap-2 shadow-lg">
                <span className="truncate">{voiceError}</span>
                <button type="button" onClick={onClearVoiceError} aria-label={t.dismiss}>
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Compact Single-Row Dock */}
        <section
          aria-label={t.voiceStudioTitle}
          className="rounded-2xl bg-[#141921]/95 border border-[#262F3B] p-1.5 flex items-center gap-1.5"
        >
          {/* Voice Command Mic */}
          <button
            type="button"
            onClick={onToggleMic}
            aria-pressed={isListening}
            aria-label={isListening ? t.listening : t.speakCommand}
            className={`min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all shrink-0 ${
              isListening
                ? 'bg-[#2DC4B6] text-[#081214] ring-2 ring-[#2DC4B6]/50'
                : micSupported
                  ? 'bg-[#0F131A] border border-[#2C3746] text-[#F1F5F9] hover:border-[#2DC4B6]/60'
                  : 'bg-[#0F131A] border border-[#262F3B] text-[#64748B]'
            }`}
          >
            {isListening ? (
              <MicOff className="w-4 h-4 animate-pulse" aria-hidden="true" />
            ) : (
              <Mic className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
            )}
            <span>{isListening ? t.listening : l.cmdBtn}</span>
          </button>

          {/* Direct Room Voice Chat Controls (online human matches) */}
          {showVoiceChat && onSetVoiceSheetOpen && (
            <div className="flex items-center gap-1 min-w-0 flex-1 justify-center">
              {!isJoined ? (
                <button
                  type="button"
                  disabled={!hasOtherHumans}
                  onClick={onJoinVoice}
                  aria-label={l.voiceSettings}
                  className={`min-h-[42px] flex-1 max-w-[160px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                    inVoiceCount > 0
                      ? 'bg-[#102A2C] border-[#2DC4B6]/60 text-[#6CE8DB]'
                      : 'bg-[#0F131A] border-[#2C3746] text-[#CBD5E1] hover:border-[#2DC4B6]/60'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5 text-[#2DC4B6] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {l.voiceJoin}
                    {inVoiceCount > 0 ? ` (${inVoiceCount})` : ''}
                  </span>
                </button>
              ) : pttMode && onSetPttActive ? (
                <button
                  type="button"
                  onPointerDown={() => onSetPttActive(true)}
                  onPointerUp={() => onSetPttActive(false)}
                  onPointerLeave={() => onSetPttActive(false)}
                  onPointerCancel={() => onSetPttActive(false)}
                  aria-pressed={pttActive}
                  className={`min-h-[42px] flex-1 max-w-[160px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 select-none touch-none whitespace-nowrap ${
                    pttActive
                      ? 'bg-[#2DC4B6] border-[#2DC4B6] text-[#081214]'
                      : 'bg-[#102A2C] border-[#2DC4B6]/50 text-[#6CE8DB]'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{l.voiceHold}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-pressed={!micEnabled}
                  className={`min-h-[42px] flex-1 max-w-[160px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    listenOnly
                      ? 'bg-[#2A2112] border-[#E5A93B]/50 text-[#FCD34D]'
                      : !micEnabled
                        ? 'bg-[#2A2112] border-[#E5A93B]/60 text-[#F5C563]'
                        : anyTalking
                          ? 'bg-[#102A2C] border-[#2DC4B6] text-[#6CE8DB] ring-1 ring-[#2DC4B6]/40'
                          : 'bg-[#102A2C] border-[#2DC4B6]/50 text-[#E2E8F0]'
                  }`}
                >
                  {listenOnly ? (
                    <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : !micEnabled ? (
                    <MicOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-[#2DC4B6] shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {!micEnabled || listenOnly ? l.voiceMicOff : l.voiceMicOn}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onSetVoiceSheetOpen(true)}
                aria-label={l.voiceSettings}
                aria-haspopup="dialog"
                aria-expanded={voiceSheetOpen}
                className={`min-w-[38px] min-h-[42px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                  isJoined
                    ? 'bg-[#102A2C] border-[#2DC4B6]/40 text-[#6CE8DB]'
                    : 'bg-[#0F131A] border-[#2C3746] text-[#94A3B8] hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Spacer when offline */}
          {!showVoiceChat && <div className="flex-1" />}

          {/* Read Table Aloud */}
          <button
            type="button"
            onClick={onReadBoard}
            aria-label={t.readTable}
            className="min-h-[42px] px-2.5 rounded-xl bg-[#0F131A] border border-[#2C3746] text-xs font-semibold text-[#CBD5E1] hover:text-[#F1F5F9] hover:border-[#E5A93B]/60 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-4 h-4 text-[#E5A93B]" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">{t.readTable}</span>
          </button>

          {/* Stop Speech */}
          {(speakingRole || isLoadingVoice) && (
            <button
              type="button"
              onClick={onStopVoice}
              aria-label={t.stop}
              className="min-w-[42px] min-h-[42px] rounded-xl bg-[#2A1C1F] border border-[#E05252]/40 text-[#FCA5A5] hover:text-white flex items-center justify-center shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            </button>
          )}
        </section>
      </div>

      {/* Collapsed Full Voice Chat Controls Sheet */}
      {showVoiceChat && voiceSheetOpen && onSetVoiceSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={l.voiceSheetTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) onSetVoiceSheetOpen(false);
          }}
        >
          <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-[#141921] border border-[#262F3B] shadow-2xl overflow-hidden pb-safe">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#222B37] bg-[#10141B]">
              <h2 className="text-sm font-bold text-[#F8FAFC]">{l.voiceSheetTitle}</h2>
              <button
                ref={closeRef}
                type="button"
                onClick={() => onSetVoiceSheetOpen(false)}
                aria-label={l.close}
                className="min-w-[36px] min-h-[36px] rounded-xl bg-[#1B222C] border border-[#2C3746] text-[#CBD5E1] hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-3">
              <VoiceChatPanel
                status={voiceStatus}
                peers={peers}
                humanCount={humanCount}
                inVoiceCount={inVoiceCount}
                micEnabled={micEnabled}
                pttMode={pttMode}
                pttActive={pttActive}
                muteOnJoin={muteOnJoin}
                micPermission={micPermission}
                listenOnly={listenOnly}
                isSpeakerMuted={isSpeakerMuted}
                localSpeaking={localSpeaking}
                durationSeconds={durationSeconds}
                errorMessage={voiceCallError}
                onJoinVoice={onJoinVoice || (() => {})}
                onRetryMic={onRetryMic || (() => {})}
                onLeaveVoice={onLeaveVoice || (() => {})}
                onToggleMute={onToggleMute || (() => {})}
                onTogglePttMode={onTogglePttMode || (() => {})}
                onSetPttActive={onSetPttActive || (() => {})}
                onToggleMuteOnJoin={onToggleMuteOnJoin || (() => {})}
                onToggleSpeaker={onToggleSpeaker || (() => {})}
                onClearError={onClearVoiceCallError || (() => {})}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
