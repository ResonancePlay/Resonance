import React, { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Eye,
  MessageSquare,
  Plus,
  Share2,
  SlidersHorizontal,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  QUICK_VOICE_REACTIONS,
  type QuickVoiceReaction,
} from '../shared/voice';
import type {
  AppLocale,
  ChatMessage,
  GameType,
  RoomSeat,
  RoomSpectator,
} from '../shared/protocol';
import type { MatchState } from '../shared/matchSystem';
import { MatchHud } from './MatchHud';
import { RoomChat } from './RoomChat';

interface TableOptionsDrawerProps {
  open: boolean;
  onClose: () => void;
  gameType: GameType;
  gameName: string;
  isOnline: boolean;
  isHost?: boolean;
  isSpectator?: boolean;
  roomCode?: string;
  roomStatus?: 'waiting' | 'playing' | 'finished';
  maxPlayers?: number;
  seats?: RoomSeat[];
  yourSeat?: number;
  spectators?: RoomSpectator[];
  messages?: ChatMessage[];
  playerId?: string;
  match?: MatchState | null;
  soundEnabled: boolean;
  copiedCode?: boolean;
  copiedLink?: boolean;
  onToggleSound: () => void;
  onCopyCode?: () => void;
  onShareInvite?: () => void;
  onAddBot?: () => void;
  onFillBots?: () => void;
  onInviteFriends?: () => void;
  onOpenRules: () => void;
  onTriggerReaction: (reaction: QuickVoiceReaction) => void;
  onSendChat?: (text: string) => void;
  onLeaveTable: () => void;
}

const LABELS: Record<
  AppLocale,
  {
    title: string;
    close: string;
    roomCode: string;
    soundEffects: string;
    soundOn: string;
    soundOff: string;
    howToPlay: string;
    quickReactions: string;
    matchScoreboard: string;
    tableActions: string;
    chatTitle: string;
    spectators: (n: number) => string;
    leaveTable: string;
  }
> = {
  en: {
    title: 'Table Options',
    close: 'Close',
    roomCode: 'Room Code',
    soundEffects: 'Game Audio',
    soundOn: 'On',
    soundOff: 'Muted',
    howToPlay: 'How to Play',
    quickReactions: 'Quick Reactions',
    matchScoreboard: 'Match Scoreboard',
    tableActions: 'Table Actions',
    chatTitle: 'Table Chat',
    spectators: (n) => `Spectators (${n})`,
    leaveTable: 'Leave Table',
  },
  es: {
    title: 'Opciones de mesa',
    close: 'Cerrar',
    roomCode: 'Código de sala',
    soundEffects: 'Audio del juego',
    soundOn: 'Activado',
    soundOff: 'Silenciado',
    howToPlay: 'Cómo jugar',
    quickReactions: 'Reacciones rápidas',
    matchScoreboard: 'Marcador de partida',
    tableActions: 'Acciones de mesa',
    chatTitle: 'Chat de la mesa',
    spectators: (n) => `Espectadores (${n})`,
    leaveTable: 'Salir de la mesa',
  },
  ar: {
    title: 'خيارات الطاولة',
    close: 'إغلاق',
    roomCode: 'رمز الغرفة',
    soundEffects: 'صوت اللعبة',
    soundOn: 'مُفعّل',
    soundOff: 'مكتوم',
    howToPlay: 'طريقة اللعب',
    quickReactions: 'ردود سريعة',
    matchScoreboard: 'نتيجة المباراة',
    tableActions: 'إجراءات الطاولة',
    chatTitle: 'دردشة الطاولة',
    spectators: (n) => `المشاهدون (${n})`,
    leaveTable: 'مغادرة الطاولة',
  },
  pl: {
    title: 'Opcje stołu',
    close: 'Zamknij',
    roomCode: 'Kod pokoju',
    soundEffects: 'Dźwięk gry',
    soundOn: 'Wł.',
    soundOff: 'Wyciszony',
    howToPlay: 'Jak grać',
    quickReactions: 'Szybkie reakcje',
    matchScoreboard: 'Tabela meczu',
    tableActions: 'Akcje stołu',
    chatTitle: 'Czat stołu',
    spectators: (n) => `Widzowie (${n})`,
    leaveTable: 'Opuść stół',
  },
};

export const TableOptionsDrawer: React.FC<TableOptionsDrawerProps> = ({
  open,
  onClose,
  gameType,
  gameName,
  isOnline,
  isHost = false,
  isSpectator = false,
  roomCode,
  roomStatus,
  maxPlayers = 0,
  seats = [],
  yourSeat = 0,
  spectators = [],
  messages = [],
  playerId = '',
  match = null,
  soundEnabled,
  copiedCode = false,
  copiedLink = false,
  onToggleSound,
  onCopyCode,
  onShareInvite,
  onAddBot,
  onFillBots,
  onInviteFriends,
  onOpenRules,
  onTriggerReaction,
  onSendChat,
  onLeaveTable,
}) => {
  const { locale, t } = useLanguage();
  const l = LABELS[locale];
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const reactions = QUICK_VOICE_REACTIONS.filter((r) => {
    if (r.id === 'uno') return gameType === 'uno';
    if (r.id === 'hez2') return gameType === 'lkarta';
    return true;
  }).map((r) => ({
    ...r,
    label: t.quickReactions[r.id].label,
    spoken: t.quickReactions[r.id].spoken,
  }));

  const canAddBot = isOnline && isHost && roomStatus === 'waiting' && seats.length < maxPlayers;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${l.title} — ${gameName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#141921] border border-[#262F3B] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3.5 border-b border-[#222B37] bg-[#10141B]">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#F8FAFC] truncate">{l.title}</h2>
              <p className="text-[11px] text-[#94A3B8] truncate">{gameName}</p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={l.close}
            className="min-w-[38px] min-h-[38px] rounded-xl bg-[#1B222C] border border-[#2C3746] text-[#CBD5E1] hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable table-specific controls inside the collapsed sheet */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {/* Room Code & Invite Controls (Online Only) */}
          {isOnline && roomCode && (
            <section className="rounded-2xl bg-[#0F131A] border border-[#222B37] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                  {l.roomCode}
                </span>
                <span className="font-mono text-base font-extrabold tracking-[0.18em] text-[#E5A93B] select-all">
                  {roomCode}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {onCopyCode && (
                  <button
                    type="button"
                    onClick={onCopyCode}
                    className="min-h-[40px] px-3 rounded-xl bg-[#161B22] border border-[#2C3746] text-xs font-semibold text-[#F1F5F9] flex items-center justify-center gap-1.5 hover:bg-[#1E2530]"
                  >
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5 text-[#2DC4B6]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {copiedCode ? t.copied : t.copyCode}
                  </button>
                )}
                {onShareInvite && (
                  <button
                    type="button"
                    onClick={onShareInvite}
                    className="min-h-[40px] px-3 rounded-xl bg-[#E5A93B] text-[#11151B] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#EEB651]"
                  >
                    {copiedLink ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {copiedLink ? t.linkCopied : t.shareInvite}
                  </button>
                )}
              </div>
              {(canAddBot || (roomStatus === 'waiting' && onInviteFriends)) && (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {canAddBot && onAddBot && (
                    <button
                      type="button"
                      onClick={onAddBot}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#161B22] border border-[#2C3746] text-xs font-semibold text-[#2DC4B6] flex items-center justify-center gap-1.5 hover:bg-[#1E2530]"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.addBot}
                    </button>
                  )}
                  {canAddBot && onFillBots && (
                    <button
                      type="button"
                      onClick={onFillBots}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#161B22] border border-[#2C3746] text-xs font-semibold text-[#F1F5F9] flex items-center justify-center gap-1.5 hover:bg-[#1E2530]"
                    >
                      {t.fillRemainingBots}
                    </button>
                  )}
                  {roomStatus === 'waiting' && onInviteFriends && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInviteFriends();
                      }}
                      className="w-full min-h-[38px] px-3 rounded-xl bg-[#1C2430] border border-[#2C3746] text-xs font-semibold text-[#6CE8DB] flex items-center justify-center gap-1.5 hover:bg-[#242E3D]"
                    >
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.inviteFriends}
                    </button>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Direct Table Actions: Audio + Rules */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
              {l.tableActions}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={!soundEnabled}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  soundEnabled
                    ? 'bg-[#161B22] border-[#2C3746] text-[#F1F5F9] hover:border-[#2DC4B6]/60'
                    : 'bg-[#2A1C1F] border-[#E05252]/50 text-[#FCA5A5]'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {l.soundEffects}: {soundEnabled ? l.soundOn : l.soundOff}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRules();
                }}
                className="min-h-[44px] px-3 rounded-xl bg-[#161B22] border border-[#2C3746] text-xs font-semibold text-[#6CE8DB] flex items-center justify-center gap-2 hover:border-[#2DC4B6]/60"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>{l.howToPlay}</span>
              </button>
            </div>
          </section>

          {/* Quick Spoken Reactions */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
              {l.quickReactions}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {reactions.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onTriggerReaction(r);
                    onClose();
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-[#0F131A] border border-[#262F3B] text-xs font-semibold text-[#E2E8F0] hover:border-[#E5A93B]/60 hover:text-white transition-colors"
                >
                  {r.label}
                </button>
              ))}
            </div>
          </section>

          {/* Full Match Scoreboard */}
          {match && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                {l.matchScoreboard}
              </h3>
              <MatchHud
                match={match}
                seats={seats}
                yourSeat={yourSeat}
                isSpectator={isSpectator}
              />
            </section>
          )}

          {/* Spectators List (Online) */}
          {isOnline && (isSpectator || spectators.length > 0) && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6CE8DB] flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                {l.spectators(spectators.length)}
              </h3>
              {spectators.length > 0 && (
                <ul className="space-y-1">
                  {spectators.map((sp) => (
                    <li
                      key={sp.id}
                      className="flex items-center justify-between rounded-xl bg-[#0F131A] border border-[#222B37] px-3 py-1.5 text-xs text-[#E2E8F0]"
                    >
                      <span className="truncate">
                        {sp.name}
                        {sp.id === playerId ? t.youTag : ''}
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full ${sp.connected ? 'bg-[#2DC4B6]' : 'bg-[#64748B]'}`}
                        aria-hidden="true"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Table Text Chat (Online) */}
          {isOnline && onSendChat && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#2DC4B6]" aria-hidden="true" />
                {l.chatTitle}
              </h3>
              <RoomChat messages={messages} yourId={playerId} onSend={onSendChat} />
            </section>
          )}
        </div>

        {/* Footer Leave Table Action */}
        <div className="shrink-0 p-3 border-t border-[#222B37] bg-[#10141B] pb-safe">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLeaveTable();
            }}
            className="w-full min-h-[44px] rounded-xl bg-[#2A1C1F] border border-[#E05252]/40 text-xs font-bold text-[#FCA5A5] hover:bg-[#3A2226] flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            <span>{l.leaveTable}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
