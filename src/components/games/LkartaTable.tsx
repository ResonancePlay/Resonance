import React, { useState } from 'react';
import { Eye, Layers, Volume2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  canPlayLkartaCard,
  LKARTA_SUIT_INFO,
  LKARTA_SUITS,
} from '../../shared/games/lkarta';
import type {
  LkartaCard,
  LkartaSuit,
  LkartaViewState,
  RoomSeat,
} from '../../shared/protocol';

interface LkartaTableProps {
  view: LkartaViewState;
  seats: RoomSeat[];
  yourSeat: number;
  isSpectator?: boolean;
  onPlay: (cardId: string, chosenSuit?: LkartaSuit) => void;
  onDraw: () => void;
  onPass: () => void;
  onReadBoard?: (summary: string) => void;
}

const SPECTATOR_COPY = {
  en: {
    title: 'Spectator View',
    hiddenHands: 'Watching live — player hands are hidden for fair play.',
    won: (name: string) => `${name} won this Lkarta round!`,
    turn: (name: string) => `${name}'s turn`,
    readSummary: (top: string, suit: string, penalty: string, turnName: string, counts: string) =>
      `Spectating Moroccan Lkarta. Top card is ${top}. Active suit is ${suit}.${penalty} It is ${turnName}'s turn. Card counts: ${counts}.`,
  },
  es: {
    title: 'Vista de espectador',
    hiddenHands: 'Viendo en vivo — las manos de los jugadores están ocultas por juego limpio.',
    won: (name: string) => `¡${name} ganó esta ronda de Lkarta!`,
    turn: (name: string) => `Turno de ${name}`,
    readSummary: (top: string, suit: string, penalty: string, turnName: string, counts: string) =>
      `Viendo Lkarta marroquí como espectador. La carta superior es ${top}. Palo activo: ${suit}.${penalty} Turno de ${turnName}. Cartas: ${counts}.`,
  },
  ar: {
    title: 'عرض المشاهد',
    hiddenHands: 'مشاهدة مباشرة — أوراق اللاعبين مخفية لضمان اللعب العادل.',
    won: (name: string) => `فاز ${name} بهذه الجولة من الكارطة!`,
    turn: (name: string) => `دور ${name}`,
    readSummary: (top: string, suit: string, penalty: string, turnName: string, counts: string) =>
      `مشاهدة الكارطة مباشرة. البطاقة العلوية هي ${top}. النوع النشط ${suit}.${penalty} دور ${turnName}. عدد البطاقات: ${counts}.`,
  },
  pl: {
    title: 'Widok widza',
    hiddenHands: 'Oglądasz na żywo — karty graczy są ukryte dla uczciwej gry.',
    won: (name: string) => `${name} wygrał tę rundę Lkarta!`,
    turn: (name: string) => `Tura: ${name}`,
    readSummary: (top: string, suit: string, penalty: string, turnName: string, counts: string) =>
      `Oglądasz marokańską Lkartę na żywo. Górna karta to ${top}. Aktywny kolor: ${suit}.${penalty} Tura: ${turnName}. Liczba kart: ${counts}.`,
  },
};

const ZELLIGE_BG = '/src/assets/images/table_moroccan_zellige_1798290069921.jpg';

const SuitEmblem: React.FC<{ suit: LkartaSuit; className?: string }> = ({
  suit,
  className = 'w-6 h-6',
}) => {
  const color = LKARTA_SUIT_INFO[suit].color;
  if (suit === 'oros') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="32" cy="32" r="25" fill={color} stroke="#8B5E10" strokeWidth="4" />
        <circle cx="32" cy="32" r="16" fill="none" stroke="#FFF4D2" strokeWidth="2.8" />
        <circle cx="32" cy="32" r="6" fill="#C98A1B" stroke="#8B5E10" strokeWidth="2" />
      </svg>
    );
  }
  if (suit === 'copas') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path
          d="M16 12h32v14c0 10-7 17-16 17s-16-7-16-17V12z"
          fill={color}
          stroke="#7E2020"
          strokeWidth="3.5"
        />
        <rect x="28" y="42" width="8" height="10" rx="2" fill={color} stroke="#7E2020" strokeWidth="2" />
        <rect x="19" y="50" width="26" height="6" rx="3" fill="#7E2020" />
        <path d="M22 17h20" stroke="#FFD6D6" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (suit === 'espadas') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path
          d="M32 6l9 13-5 25h-8l-5-25L32 6z"
          fill={color}
          stroke="#235473"
          strokeWidth="3"
        />
        <line x1="32" y1="12" x2="32" y2="41" stroke="#D9EFFC" strokeWidth="2" />
        <rect x="18" y="41" width="28" height="6" rx="3" fill="#235473" />
        <rect x="29" y="47" width="6" height="11" rx="2" fill="#E5A93B" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M32 8c9 0 14 7 12 16-1 8-6 14-8 29h-8c-2-15-7-21-8-29-2-9 3-16 12-16z"
        fill={color}
        stroke="#225B3C"
        strokeWidth="3.5"
      />
      <circle cx="27" cy="20" r="2.6" fill="#D5F5E3" />
      <circle cx="37" cy="26" r="2.6" fill="#D5F5E3" />
      <path d="M23 53h18" stroke="#225B3C" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
};

function describeLkarta(card: LkartaCard): string {
  const info = LKARTA_SUIT_INFO[card.suit];
  const power =
    card.rank === 2
      ? ', Hez 2 draw two card'
      : card.rank === 7
        ? ', Badel wild card to change suit'
        : card.rank === 1
          ? ', Ace skip card'
          : '';
  return `${card.rank} of ${info.label} (${info.darija})${power}`;
}

function rankBadge(rank: number): string {
  if (rank === 1) return '1 · As';
  if (rank === 2) return '2 · Hez';
  if (rank === 7) return '7 · Badel';
  return String(rank);
}

const LkartaCardFace: React.FC<{
  card: LkartaCard;
  size?: 'md' | 'lg';
  playable?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}> = ({ card, size = 'md', playable = false, onClick, disabled = false }) => {
  const info = LKARTA_SUIT_INFO[card.suit];
  const dims =
    size === 'lg'
      ? 'w-22 h-34 sm:w-26 sm:h-38 rounded-2xl'
      : 'w-[64px] h-[98px] sm:w-[74px] sm:h-[112px] rounded-xl';

  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      aria-label={`${describeLkarta(card)}${onClick ? (playable ? ', playable' : ', cannot play') : ''}`}
      className={[
        'lkarta-paper relative flex flex-col items-center justify-center border-2 select-none transition-transform duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFD60A]',
        dims,
        onClick && playable
          ? 'border-[#E5A93B] hover:-translate-y-2.5 active:scale-95 cursor-pointer ring-2 ring-[#E5A93B]/60'
          : onClick
            ? 'border-[#C9BEA4] opacity-40 cursor-not-allowed'
            : 'border-[#CFC4AA] cursor-default',
      ].join(' ')}
    >
      <span
        className="pointer-events-none absolute inset-[4px] rounded-lg border opacity-55"
        style={{ borderColor: info.color }}
      />
      <span className="absolute top-1.5 left-2 text-[11px] font-extrabold font-mono leading-none text-[#1E242E]">
        {card.rank}
      </span>
      <span className="absolute bottom-1.5 right-2 text-[11px] font-extrabold font-mono leading-none rotate-180 text-[#1E242E]">
        {card.rank}
      </span>

      <SuitEmblem
        suit={card.suit}
        className={size === 'lg' ? 'w-11 h-11 sm:w-13 sm:h-13' : 'w-8 h-8 sm:w-10 sm:h-10'}
      />
      <span className="mt-1 text-[9px] sm:text-[10px] font-bold text-[#2E3643] tracking-tight">
        {size === 'lg'
          ? rankBadge(card.rank)
          : card.rank === 2
            ? 'HEZ 2'
            : card.rank === 7
              ? 'BADEL'
              : card.rank === 1
                ? 'SKIP'
                : info.darija}
      </span>
    </button>
  );
};

export const LkartaTable: React.FC<LkartaTableProps> = ({
  view,
  seats,
  yourSeat,
  isSpectator = false,
  onPlay,
  onDraw,
  onPass,
  onReadBoard,
}) => {
  const { locale } = useLanguage();
  const sCopy = SPECTATOR_COPY[locale];
  const [wildCardId, setWildCardId] = useState<string | null>(null);
  const isYourTurn = !isSpectator && view.winnerSeat === null && view.turnSeat === yourSeat;
  const activeInfo = LKARTA_SUIT_INFO[view.activeSuit];
  const otherSeats = isSpectator ? seats : seats.filter((s) => s.seatIndex !== yourSeat);

  const handleCardClick = (card: LkartaCard) => {
    if (!isYourTurn) return;
    if (view.pendingDrawnCardId && view.pendingDrawnCardId !== card.id) return;
    if (!canPlayLkartaCard(card, view.topCard, view.activeSuit, view.pendingDrawTwo)) return;

    if (card.rank === 7) {
      setWildCardId(card.id);
      return;
    }
    onPlay(card.id);
  };

  const handlePickSuit = (suit: LkartaSuit) => {
    if (!wildCardId) return;
    onPlay(wildCardId, suit);
    setWildCardId(null);
  };

  const buildSummary = () => {
    const penalty = view.pendingDrawTwo > 0 ? ` Pending Hez 2 penalty: draw ${view.pendingDrawTwo}.` : '';
    if (isSpectator) {
      const counts = seats.map((s) => `${s.name} ${s.handCount}`).join(', ');
      const turnPlayer = seats[view.turnSeat]?.name || 'Player';
      return sCopy.readSummary(
        describeLkarta(view.topCard),
        `${activeInfo.darija} (${activeInfo.label})`,
        penalty,
        turnPlayer,
        counts
      );
    }
    const handText = view.yourHand.map(describeLkarta).join(', ');
    const turnName = view.turnSeat === yourSeat ? 'your turn' : `${seats[view.turnSeat]?.name || 'opponent'}'s turn`;
    return `Moroccan Lkarta. Top card is ${describeLkarta(view.topCard)}. Active suit is ${activeInfo.darija} (${activeInfo.label}).${penalty} It is ${turnName}. Your hand: ${handText}.`;
  };

  return (
    <div className="relative h-full min-h-0 flex flex-col gap-2 overflow-hidden">
      {/* Compact Single-Row Opponent Seats */}
      <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {otherSeats.map((s) => {
          const isActive = view.winnerSeat === null && view.turnSeat === s.seatIndex;
          const isWinner = view.winnerSeat === s.seatIndex;
          return (
            <div
              key={s.id}
              className={`flex-1 min-w-[110px] rounded-xl bg-[#161B22] border px-2.5 py-1.5 flex items-center justify-between gap-2 ${
                isWinner
                  ? 'border-[#E5A93B]'
                  : isActive
                    ? 'border-[#2DC4B6]/80'
                    : 'border-[#262F3B]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#F1F5F9] truncate">{s.name}</div>
                <div className="text-[10px] text-[#94A3B8] tabular-nums truncate">
                  {isWinner ? 'Winner' : isActive ? 'Turn' : `W:${s.score}`}
                </div>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-bold font-mono text-[#E2E8F0] tabular-nums shrink-0">
                <Layers className="w-3 h-3 text-[#94A3B8]" />
                {s.handCount}
              </div>
            </div>
          );
        })}
      </div>

      {/* Authentic Moroccan Zellige & Cedarwood Cafe Tabletop */}
      <div
        className="table-surface relative flex-1 min-h-0 flex flex-col justify-between rounded-3xl border-2 border-[#6B532D] p-3 sm:p-5 bg-[#241A13] overflow-hidden"
        style={{ backgroundImage: `url(${ZELLIGE_BG})` }}
      >
        <div className="pointer-events-none absolute inset-0 bg-black/42 rounded-3xl" />

        <div className="relative flex-1 min-h-0 flex flex-col justify-between gap-2">
          <div className="shrink-0 flex items-center justify-between gap-2 text-[11px] text-[#F8F3E8]">
            <span className="truncate font-medium drop-shadow">{view.lastAction}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="whitespace-nowrap font-semibold text-[#F2C96B]">Hez 2</span>
              {onReadBoard && (
                <button
                  type="button"
                  onClick={() => onReadBoard(buildSummary())}
                  aria-label="Read Lkarta table and your hand aloud"
                  className="min-h-[28px] px-2 rounded-lg bg-black/50 border border-white/20 text-[10px] font-semibold text-white flex items-center gap-1 hover:bg-black/70"
                >
                  <Volume2 className="w-3 h-3" />
                  Read
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center gap-5 sm:gap-8">
            <button
              type="button"
              disabled={!isYourTurn || Boolean(view.pendingDrawnCardId)}
              onClick={onDraw}
              aria-label={
                view.pendingDrawTwo > 0 && isYourTurn
                  ? `Draw penalty of ${view.pendingDrawTwo} cards`
                  : `Draw 1 card, ${view.drawCount} remaining`
              }
              className={`card-bevel w-20 h-28 sm:w-24 sm:h-36 rounded-2xl border-[3px] flex flex-col items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                isYourTurn && view.pendingDrawTwo > 0
                  ? 'bg-gradient-to-br from-[#8A2222] to-[#4A1111] border-[#F07171] text-white'
                  : 'bg-gradient-to-br from-[#23202A] via-[#15131A] to-[#0B0A0E] border-[#E5A93B]/75 text-[#F8FAFC] hover:-translate-y-0.5'
              }`}
            >
              <Layers className="w-5 h-5 text-[#E5A93B]" />
              <span className="text-[11px] font-bold">
                {view.pendingDrawTwo > 0 && isYourTurn ? `Draw +${view.pendingDrawTwo}` : 'Draw'}
              </span>
              <span className="text-[10px] font-mono text-[#CBD5E1] tabular-nums">
                {view.drawCount}
              </span>
            </button>

            <div className="flex flex-col items-center gap-1.5">
              <LkartaCardFace card={view.topCard} size="lg" />
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white bg-black/50 px-2 py-0.5 rounded-lg">
                <SuitEmblem suit={view.activeSuit} className="w-3.5 h-3.5" />
                <span>{activeInfo.darija}</span>
              </div>
            </div>
          </div>

          <div className="shrink-0 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-semibold text-center drop-shadow" role="status" aria-live="polite">
              {view.winnerSeat !== null ? (
                <span className="text-[#FFD670]">
                  {isSpectator
                    ? sCopy.won(seats[view.winnerSeat]?.name || 'Player')
                    : view.winnerSeat === yourSeat
                      ? 'You won this Lkarta round!'
                      : `${seats[view.winnerSeat]?.name || 'Opponent'} won!`}
                </span>
              ) : isYourTurn ? (
                <span className={view.pendingDrawTwo > 0 ? 'text-[#FCA5A5]' : 'text-[#6CE8DB]'}>
                  {view.pendingDrawTwo > 0
                    ? `Play 2 (+${view.pendingDrawTwo + 2}) or Draw +${view.pendingDrawTwo}`
                    : view.pendingDrawnCardId
                      ? 'Play drawn card or keep it'
                      : 'Your turn — match suit, rank, or 7'}
                </span>
              ) : (
                <span className="text-[#E2E8F0]/90">
                  {isSpectator
                    ? sCopy.turn(seats[view.turnSeat]?.name || 'Player')
                    : `${seats[view.turnSeat]?.name || 'Opponent'}'s turn`}
                </span>
              )}
            </span>

            {isYourTurn && view.pendingDrawnCardId && (
              <button
                type="button"
                onClick={onPass}
                className="min-h-[34px] px-3 rounded-xl bg-black/60 border border-white/25 text-white text-[11px] font-semibold hover:bg-black/80"
              >
                Keep &amp; pass
              </button>
            )}
          </div>
        </div>

        {/* 7 (Badel) Suit Picker Overlay */}
        {!isSpectator && wildCardId && (
          <div className="absolute inset-x-2 bottom-2 z-20 rounded-2xl bg-[#1C232D]/96 backdrop-blur border-2 border-[#E5A93B] p-3 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#F1F5F9]">
                7 (Badel) — Choose next suit
              </span>
              <button
                type="button"
                onClick={() => setWildCardId(null)}
                className="text-[11px] text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {LKARTA_SUITS.map((suit) => {
                const info = LKARTA_SUIT_INFO[suit];
                return (
                  <button
                    key={suit}
                    type="button"
                    onClick={() => handlePickSuit(suit)}
                    className="lkarta-paper min-h-[46px] rounded-xl border border-[#D1C7B1] px-2 flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                  >
                    <SuitEmblem suit={suit} className="w-5 h-5" />
                    <span className="text-[11px] font-bold text-[#1E242E] truncate">
                      {info.darija}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Your Hand / Spectator Fair-Play Notice */}
      {isSpectator ? (
        <section className="shrink-0 rounded-2xl bg-[#161B22] border border-[#262F3B] px-3 py-2.5 flex items-center gap-2.5">
          <Eye className="w-4 h-4 text-[#6CE8DB] shrink-0" aria-hidden="true" />
          <p className="text-xs text-[#94A3B8] truncate">{sCopy.hiddenHands}</p>
        </section>
      ) : (
        <section className="shrink-0 rounded-2xl bg-[#161B22] border border-[#262F3B] px-3 py-2">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-semibold text-[#F1F5F9]">
              Your Hand ({view.yourHand.length})
            </h3>
            <span className="text-[11px] text-[#94A3B8] tabular-nums">
              Score: {seats[yourSeat]?.score ?? 0}
            </span>
          </div>
          <div className="flex items-end gap-2 overflow-x-auto pb-1 pt-2">
            {view.yourHand.map((card) => {
              const playable =
                isYourTurn &&
                (!view.pendingDrawnCardId || view.pendingDrawnCardId === card.id) &&
                canPlayLkartaCard(card, view.topCard, view.activeSuit, view.pendingDrawTwo);
              return (
                <LkartaCardFace
                  key={card.id}
                  card={card}
                  playable={playable}
                  disabled={!playable}
                  onClick={() => handleCardClick(card)}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
