import React from 'react';
import {
  Headphones,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  MicPermissionState,
  VoiceCallStatus,
  VoicePeerState,
} from '../hooks/useVoiceCall';
import { useLanguage } from '../i18n/LanguageContext';

interface VoiceChatPanelProps {
  status: VoiceCallStatus;
  peers: VoicePeerState[];
  humanCount: number;
  inVoiceCount: number;
  micEnabled: boolean;
  pttMode: boolean;
  pttActive: boolean;
  muteOnJoin: boolean;
  micPermission: MicPermissionState;
  listenOnly: boolean;
  isSpeakerMuted: boolean;
  localSpeaking: boolean;
  durationSeconds: number;
  errorMessage: string | null;
  audioContainerRef?: React.RefObject<HTMLDivElement | null>;
  onJoinVoice: () => void;
  onRetryMic: () => void;
  onLeaveVoice: () => void;
  onToggleMute: () => void;
  onTogglePttMode: () => void;
  onSetPttActive: (active: boolean) => void;
  onToggleMuteOnJoin: () => void;
  onToggleSpeaker: () => void;
  onClearError: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const VoiceBars: React.FC<{ active: boolean; colorClass: string }> = ({
  active,
  colorClass,
}) => (
  <span className="inline-flex items-end gap-[2.5px] h-3.5" aria-hidden="true">
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className={`w-[2.5px] rounded-full transition-opacity duration-150 ${colorClass} ${
          active ? 'h-full animate-voice-bar opacity-100' : 'h-1.5 opacity-30'
        }`}
        style={active ? { animationDelay: `${i * 95}ms` } : undefined}
      />
    ))}
  </span>
);

const COPY = {
  en: {
    title: 'Match Voice Channel',
    connectVoice: 'Connect Voice',
    joinChannel: 'Join Channel',
    directHint: 'Direct room audio — no call prompt or approval.',
    muteOnJoin: 'Mute mic on join',
    openMic: 'Open Mic',
    ptt: 'Push-to-Talk',
    holdToTalk: 'Hold to Talk',
    talking: 'Talking...',
    waitingOpponent: 'Channel open · waiting for opponent to connect',
    listenOnlyNotice: 'Listen-only mode — microphone access is blocked or unavailable.',
    enableMic: 'Enable Mic',
    reconnecting: 'Reconnecting...',
    disconnect: 'Leave',
  },
  ar: {
    title: 'القناة الصوتية للمباراة',
    connectVoice: 'اتصال بالصوت',
    joinChannel: 'انضم للقناة',
    directHint: 'صوت مباشر للغرفة — بدون رنين أو طلب قبول.',
    muteOnJoin: 'كتم المايك عند الدخول',
    openMic: 'مايك مفتوح',
    ptt: 'اضغط للتحدث',
    holdToTalk: 'اضغط مع الاستمرار',
    talking: 'يتحدث...',
    waitingOpponent: 'القناة مفتوحة · بانتظار اتصال الخصم',
    listenOnlyNotice: 'وضع الاستماع فقط — إذن الميكروفون مرفوض أو غير متوفر.',
    enableMic: 'تفعيل المايك',
    reconnecting: 'جارٍ إعادة الاتصال...',
    disconnect: 'مغادرة',
  },
  pl: {
    title: 'Kanał głosowy meczu',
    connectVoice: 'Połącz głos',
    joinChannel: 'Dołącz do kanału',
    directHint: 'Bezpośredni dźwięk pokoju — bez dzwonienia i akceptacji.',
    muteOnJoin: 'Wycisz mikrofon przy wejściu',
    openMic: 'Otwarty mikrofon',
    ptt: 'Naciśnij i mów',
    holdToTalk: 'Przytrzymaj, by mówić',
    talking: 'Mówisz...',
    waitingOpponent: 'Kanał aktywny · oczekiwanie na przeciwnika',
    listenOnlyNotice: 'Tryb tylko nasłuchu — mikrofon zablokowany lub niedostępny.',
    enableMic: 'Włącz mikrofon',
    reconnecting: 'Ponowne łączenie...',
    disconnect: 'Wyjdź',
  },
  es: {
    title: 'Canal de voz de la partida',
    connectVoice: 'Conectar voz',
    joinChannel: 'Unirse al canal',
    directHint: 'Audio directo de la sala, sin llamada ni aprobación.',
    muteOnJoin: 'Silenciar micro al entrar',
    openMic: 'Micro abierto',
    ptt: 'Pulsar para hablar',
    holdToTalk: 'Mantén para hablar',
    talking: 'Hablando...',
    waitingOpponent: 'Canal abierto · esperando al rival',
    listenOnlyNotice: 'Modo solo escucha: el micrófono está bloqueado o no disponible.',
    enableMic: 'Activar micro',
    reconnecting: 'Reconectando...',
    disconnect: 'Salir',
  },
} as const;

export const VoiceChatPanel: React.FC<VoiceChatPanelProps> = ({
  status,
  peers,
  humanCount,
  inVoiceCount,
  micEnabled,
  pttMode,
  pttActive,
  muteOnJoin,
  micPermission,
  listenOnly,
  isSpeakerMuted,
  localSpeaking,
  durationSeconds,
  errorMessage,
  audioContainerRef,
  onJoinVoice,
  onRetryMic,
  onLeaveVoice,
  onToggleMute,
  onTogglePttMode,
  onSetPttActive,
  onToggleMuteOnJoin,
  onToggleSpeaker,
  onClearError,
}) => {
  const { locale, t } = useLanguage();
  const c = COPY[locale];
  const hasOtherHumans = humanCount > 1;
  const isJoined = status === 'connected' || status === 'joining' || status === 'reconnecting';
  const isMuted = !micEnabled;

  return (
    <section
      aria-label={c.title}
      className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-4"
    >
      {audioContainerRef && <div ref={audioContainerRef} className="hidden" aria-hidden="true" />}

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Radio
              className={`w-4 h-4 shrink-0 ${
                isJoined ? 'text-[#2DC4B6]' : 'text-[#64748B]'
              }`}
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-[#F1F5F9] truncate">{c.title}</h2>
          </div>
          <p className="text-xs text-[#94A3B8] mt-0.5 tabular-nums flex items-center gap-1.5">
            {status === 'reconnecting' ? (
              <>
                <RefreshCw
                  className="w-3 h-3 text-[#E5A93B] animate-spin shrink-0"
                  aria-hidden="true"
                />
                <span className="text-[#E5A93B]">{c.reconnecting}</span>
              </>
            ) : isJoined ? (
              peers.length === 0 ? (
                c.waitingOpponent
              ) : (
                t.liveInVoice(formatDuration(durationSeconds), peers.length + 1)
              )
            ) : hasOtherHumans ? (
              inVoiceCount > 0 ? t.playersTalking(inVoiceCount) : c.directHint
            ) : (
              t.inviteToTalk
            )}
          </p>
        </div>
      </div>

      {isJoined && (
        <div className="mt-3 flex flex-wrap gap-2">
          <div className="inline-flex items-center gap-2 rounded-lg bg-[#11151B] border border-[#222B36] px-2.5 py-1.5 text-xs">
            <span className="text-[#E5A93B] font-semibold">{t.you}</span>
            {listenOnly ? (
              <Headphones className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
            ) : isMuted ? (
              <MicOff className="w-3 h-3 text-[#94A3B8]" aria-hidden="true" />
            ) : (
              <VoiceBars active={localSpeaking} colorClass="bg-[#E5A93B]" />
            )}
          </div>

          {peers.map((peer) => (
            <div
              key={peer.id}
              className="inline-flex items-center gap-2 rounded-lg bg-[#11151B] border border-[#222B36] px-2.5 py-1.5 text-xs"
            >
              <span className="text-[#E2E8F0] font-medium max-w-[96px] truncate">
                {peer.name}
              </span>
              {peer.reconnecting ? (
                <RefreshCw
                  className="w-3 h-3 text-[#E5A93B] animate-spin"
                  aria-hidden="true"
                />
              ) : peer.muted ? (
                <MicOff className="w-3 h-3 text-[#94A3B8]" aria-hidden="true" />
              ) : (
                <VoiceBars
                  active={peer.speaking && !isSpeakerMuted}
                  colorClass="bg-[#2DC4B6]"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {isJoined && listenOnly && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#E5A93B]/10 border border-[#E5A93B]/35 px-3 py-2 text-xs text-[#FCD34D]">
          <span className="leading-snug">{c.listenOnlyNotice}</span>
          {micPermission !== 'unavailable' && (
            <button
              type="button"
              onClick={onRetryMic}
              className="shrink-0 whitespace-nowrap rounded-lg bg-[#E5A93B] px-2.5 py-1.5 font-semibold text-[#11151B] hover:bg-[#F5B94E]"
            >
              {c.enableMic}
            </button>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-xl bg-[#7F1D1D]/25 border border-[#EF4444]/30 px-3 py-2.5 text-xs text-[#FCA5A5]">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-[#F8FAFC] underline underline-offset-2 shrink-0 whitespace-nowrap"
          >
            {t.dismiss}
          </button>
        </div>
      )}

      <div className="mt-3.5 space-y-2.5">
        {!isJoined ? (
          <>
            <button
              type="button"
              disabled={!hasOtherHumans}
              onClick={onJoinVoice}
              className="w-full min-h-[46px] rounded-xl bg-[#2DC4B6] text-[#081214] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#36D1C2] active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Mic className="w-4 h-4" aria-hidden="true" />
              {inVoiceCount > 0 ? c.joinChannel : c.connectVoice}
            </button>

            <label className="flex items-center justify-between gap-2 px-1 text-xs text-[#94A3B8] cursor-pointer select-none">
              <span>{c.muteOnJoin}</span>
              <input
                type="checkbox"
                checked={muteOnJoin}
                onChange={onToggleMuteOnJoin}
                className="h-4 w-4 accent-[#2DC4B6] rounded cursor-pointer"
              />
            </label>
          </>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              {pttMode ? (
                <button
                  type="button"
                  onPointerDown={() => onSetPttActive(true)}
                  onPointerUp={() => onSetPttActive(false)}
                  onPointerLeave={() => onSetPttActive(false)}
                  onPointerCancel={() => onSetPttActive(false)}
                  aria-pressed={pttActive}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all select-none touch-none whitespace-nowrap ${
                    pttActive
                      ? 'bg-[#2DC4B6] border-[#2DC4B6] text-[#081214]'
                      : 'bg-[#11151B] border-[#262F3B] text-[#E2E8F0] hover:bg-[#1D2430]'
                  }`}
                >
                  <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{pttActive ? c.talking : c.holdToTalk}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-pressed={isMuted}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all active:scale-[0.98] whitespace-nowrap ${
                    isMuted
                      ? 'bg-[#E5A93B]/18 border-[#E5A93B]/60 text-[#F5C563]'
                      : 'bg-[#11151B] border-[#262F3B] text-[#E2E8F0] hover:bg-[#1D2430]'
                  }`}
                >
                  {isMuted ? (
                    <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  {isMuted ? t.unmute : t.mute}
                </button>
              )}

              <button
                type="button"
                onClick={onToggleSpeaker}
                aria-pressed={isSpeakerMuted}
                className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all active:scale-[0.98] whitespace-nowrap ${
                  isSpeakerMuted
                    ? 'bg-[#E5A93B]/18 border-[#E5A93B]/60 text-[#F5C563]'
                    : 'bg-[#11151B] border-[#262F3B] text-[#E2E8F0] hover:bg-[#1D2430]'
                }`}
              >
                {isSpeakerMuted ? (
                  <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                {isSpeakerMuted ? t.deafened : t.speaker}
              </button>

              <button
                type="button"
                onClick={onLeaveVoice}
                className="min-h-[44px] rounded-xl bg-[#DC2626] text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#EF4444] active:scale-[0.98] transition-all whitespace-nowrap"
              >
                {c.disconnect}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#11151B] border border-[#222B36] p-1">
              <button
                type="button"
                onClick={() => {
                  if (pttMode) onTogglePttMode();
                }}
                aria-pressed={!pttMode}
                className={`min-h-[34px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  !pttMode
                    ? 'bg-[#262F3B] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:text-[#CBD5E1]'
                }`}
              >
                {c.openMic}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!pttMode) onTogglePttMode();
                }}
                aria-pressed={pttMode}
                className={`min-h-[34px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  pttMode
                    ? 'bg-[#262F3B] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:text-[#CBD5E1]'
                }`}
              >
                {c.ptt}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
};
