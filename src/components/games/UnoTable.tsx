import React, { useState } from 'react';
import { Ban, Eye, Layers, RefreshCw, Volume2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { canPlayUnoCard, UNO_COLORS } from '../../shared/games/uno';
import type {
  RoomSeat,
  UnoCard,
  UnoColor,
  UnoViewState,
} from '../../shared/protocol';

interface UnoTableProps {
  view: UnoViewState;
  seats: RoomSeat[];
  yourSeat: number;
  isSpectator?: boolean;
  onPlay: (cardId: string, chosenColor?: UnoColor) => void;
  onDraw: () => void;
  onPass: () => void;
  onShout: () => void;
  onReadBoard?: (summary: string) => void;
}

const SPECTATOR_COPY = {
  en: {
    title: 'Spectator View',
    hiddenHands: 'Watching live — player hands are hidden for fair play.',
    won: (name: string) => `${name} won this UNO round!`,
    turn: (name: string) => `${name}'s turn`,
    readSummary: (top: string, color: string, turnName: string, counts: string) =>
      `Spectating UNO. Top card is ${top}. Active color is ${color}. It is ${turnName}'s turn. Card counts: ${counts}.`,
  },
  es: {
    title: 'Vista de espectador',
    hiddenHands: 'Viendo en vivo — las manos de los jugadores están ocultas por juego limpio.',
    won: (name: string) => `¡${name} ganó esta ronda de UNO!`,
    turn: (name: string) => `Turno de ${name}`,
    readSummary: (top: string, color: string, turnName: string, counts: string) =>
      `Viendo UNO como espectador. La carta superior es ${top}. Color activo: ${color}. Turno de ${turnName}. Cartas: ${counts}.`,
  },
  ar: {
    title: 'عرض المشاهد',
    hiddenHands: 'مشاهدة مباشرة — أوراق اللاعبين مخفية لضمان اللعب العادل.',
    won: (name: string) => `فاز ${name} بهذه الجولة من أونو!`,
    turn: (name: string) => `دور ${name}`,
    readSummary: (top: string, color: string, turnName: string, counts: string) =>
      `مشاهدة أونو مباشرة. البطاقة العلوية هي ${top}. اللون النشط ${color}. دور ${turnName}. عدد البطاقات: ${counts}.`,
  },
  pl: {
    title: 'Widok widza',
    hiddenHands: 'Oglądasz na żywo — karty graczy są ukryte dla uczciwej gry.',
    won: (name: string) => `${name} wygrał tę rundę UNO!`,
    turn: (name: string) => `Tura: ${name}`,
    readSummary: (top: string, color: string, turnName: string, counts: string) =>
      `Oglądasz UNO na żywo. Górna karta to ${top}. Aktywny kolor: ${color}. Tura: ${turnName}. Liczba kart: ${counts}.`,
  },
};

const FELT_BG = '/src/assets/images/table_walnut_felt_1798290069812.jpg';

const COLOR_STYLES: Record<
  UnoColor,
  { grad: string; border: string; text: string; label: string; dot: string }
> = {
  red: {
    grad: 'bg-gradient-to-br from-[#DE4646] via-[#C12F2F] to-[#8F1F1F]',
    border: 'border-[#F8FAFC]/85',
    text: 'text-white',
    label: 'Red',
    dot: 'bg-[#E05252]',
  },
  yellow: {
    grad: 'bg-gradient-to-br from-[#F4C44E] via-[#DF9F20] to-[#B67A0D]',
    border: 'border-[#FFF8E1]/90',
    text: 'text-[#1E1606]',
    label: 'Yellow',
    dot: 'bg-[#E5A93B]',
  },
  green: {
    grad: 'bg-gradient-to-br from-[#37A977] via-[#26855B] to-[#195E40]',
    border: 'border-[#F1F5F9]/85',
    text: 'text-white',
    label: 'Green',
    dot: 'bg-[#3CA878]',
  },
  blue: {
    grad: 'bg-gradient-to-br from-[#3B82D4] via-[#2563AE] to-[#18447A]',
    border: 'border-[#F1F5F9]/85',
    text: 'text-white',
    label: 'Blue',
    dot: 'bg-[#468FE0]',
  },
};

function renderValueSymbol(card: UnoCard) {
  if (card.value === 'skip') return <Ban className="w-6 h-6 sm:w-7 sm:h-7" />;
  if (card.value === 'reverse') return <RefreshCw className="w-6 h-6 sm:w-7 sm:h-7" />;
  if (card.value === 'draw2') return <span className="text-xl sm:text-2xl font-extrabold font-display">+2</span>;
  if (card.value === 'wild') return <span className="text-xs sm:text-sm font-extrabold font-display">WILD</span>;
  if (card.value === 'wild4') return <span className="text-lg sm:text-xl font-extrabold font-display">+4</span>;
  return <span className="text-2xl sm:text-3xl font-extrabold font-display leading-none">{card.value}</span>;
}

function cornerLabel(card: UnoCard): string {
  if (card.value === 'skip') return '⊘';
  if (card.value === 'reverse') return '⇄';
  if (card.value === 'draw2') return '+2';
  if (card.value === 'wild') return 'W';
  if (card.value === 'wild4') return '+4';
  return card.value;
}

function describeCard(card: UnoCard): string {
  const valMap: Record<string, string> = {
    skip: 'Skip',
    reverse: 'Reverse',
    draw2: 'Draw 2',
    wild: 'Wild',
    wild4: 'Wild Draw 4',
  };
  const label = valMap[card.value] || card.value;
  return card.color === 'wild' ? label : `${card.color} ${label}`;
}

const UnoCardFace: React.FC<{
  card: UnoCard;
  size?: 'md' | 'lg';
  playable?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}> = ({ card, size = 'md', playable = false, onClick, disabled = false }) => {
  const isWild = card.color === 'wild';
  const style = isWild
    ? {
        grad: 'bg-gradient-to-br from-[#2B3240] via-[#171C24] to-[#0B0E12]',
        border: 'border-[#E2E8F0]/80',
        text: 'text-[#F8FAFC]',
      }
    : COLOR_STYLES[card.color as UnoColor];

  const dims =
    size === 'lg'
      ? 'w-22 h-32 sm:w-26 sm:h-38 rounded-2xl'
      : 'w-[64px] h-[94px] sm:w-[72px] sm:h-[106px] rounded-xl';

  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      aria-label={`${describeCard(card)}${onClick ? (playable ? ', playable' : ', cannot play') : ''}`}
      className={[
        'card-bevel relative flex flex-col items-center justify-center border-[3px] select-none transition-transform duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFD60A]',
        dims,
        style.grad,
        style.border,
        style.text,
        onClick && playable
          ? 'hover:-translate-y-2.5 active:scale-95 cursor-pointer ring-2 ring-[#E5A93B]/80'
          : onClick
            ? 'opacity-40 cursor-not-allowed'
            : 'cursor-default',
      ].join(' ')}
    >
      {/* Subtle glossy diagonal card sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-tr from-transparent via-white/10 to-white/25 opacity-60"
      />
      <span className="absolute top-1 left-1.5 text-[11px] font-extrabold leading-none drop-shadow">
        {cornerLabel(card)}
      </span>
      <span className="absolute bottom-1 right-1.5 text-[11px] font-extrabold leading-none rotate-180 drop-shadow">
        {cornerLabel(card)}
      </span>

      {isWild ? (
        <div className="relative flex flex-col items-center gap-1">
          <div className="grid grid-cols-2 gap-0.5 w-7 h-7 rounded-full overflow-hidden border border-white/50 shadow">
            <span className="bg-[#DE4646]" />
            <span className="bg-[#F4C44E]" />
            <span className="bg-[#37A977]" />
            <span className="bg-[#3B82D4]" />
          </div>
          <span className="text-[11px] font-extrabold font-display tracking-tight">
            {card.value === 'wild4' ? 'WILD +4' : 'WILD'}
          </span>
        </div>
      ) : (
        <div className="relative w-12 h-14 sm:w-14 sm:h-16 rounded-full bg-white/18 border border-white/25 -rotate-12 flex items-center justify-center shadow-inner">
          <span className="rotate-12 drop-shadow">{renderValueSymbol(card)}</span>
        </div>
      )}
    </button>
  );
};

export const UnoTable: React.FC<UnoTableProps> = ({
  view,
  seats,
  yourSeat,
  isSpectator = false,
  onPlay,
  onDraw,
  onPass,
  onShout,
  onReadBoard,
}) => {
  const { locale } = useLanguage();
  const sCopy = SPECTATOR_COPY[locale];
  const [wildCardId, setWildCardId] = useState<string | null>(null);
  const isYourTurn = !isSpectator && view.winnerSeat === null && view.turnSeat === yourSeat;
  const activeStyle = COLOR_STYLES[view.activeColor];

  const handleCardClick = (card: UnoCard) => {
    if (!isYourTurn) return;
    if (view.pendingDrawnCardId && view.pendingDrawnCardId !== card.id) return;
    if (!canPlayUnoCard(card, view.topCard, view.activeColor)) return;

    if (card.color === 'wild') {
      setWildCardId(card.id);
      return;
    }
    onPlay(card.id);
  };

  const handlePickColor = (color: UnoColor) => {
    if (!wildCardId) return;
    onPlay(wildCardId, color);
    setWildCardId(null);
  };

  const otherSeats = isSpectator ? seats : seats.filter((s) => s.seatIndex !== yourSeat);

  const buildSummary = () => {
    if (isSpectator) {
      const counts = seats.map((s) => `${s.name} ${s.handCount}`).join(', ');
      const turnPlayer = seats[view.turnSeat]?.name || 'Player';
      return sCopy.readSummary(describeCard(view.topCard), view.activeColor, turnPlayer, counts);
    }
    const handText = view.yourHand.map(describeCard).join(', ');
    const turnName = view.turnSeat === yourSeat ? 'your turn' : `${seats[view.turnSeat]?.name || 'opponent'}'s turn`;
    return `UNO. Top card is ${describeCard(view.topCard)}. Active color is ${view.activeColor}. It is ${turnName}. You have ${view.yourHand.length} cards: ${handText}.`;
  };

  return (
    <div className="relative h-full min-h-0 flex flex-col gap-2 overflow-hidden">
      {/* Compact Single-Row Opponent Seats */}
      <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {otherSeats.map((s) => {
          const isActive = view.winnerSeat === null && view.turnSeat === s.seatIndex;
          const isWinner = view.winnerSeat === s.seatIndex;
          const shouted = view.unoShoutedBy.includes(s.seatIndex);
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
                  {shouted && s.handCount === 1 ? ' · UNO!' : ''}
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

      {/* Realistic Walnut & Emerald Felt Card Table */}
      <div
        className="table-surface relative flex-1 min-h-0 flex flex-col justify-between rounded-3xl border-2 border-[#4A3525] p-3 sm:p-5 bg-[#14362C] overflow-hidden"
        style={{ backgroundImage: `url(${FELT_BG})` }}
      >
        <div className="pointer-events-none absolute inset-0 bg-black/25 rounded-3xl" />

        <div className="relative flex-1 min-h-0 flex flex-col justify-between gap-2">
          <div className="shrink-0 flex items-center justify-between gap-2 text-[11px] text-[#F1F5F9]/90">
            <span className="truncate font-medium drop-shadow">{view.lastAction}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="whitespace-nowrap opacity-90">
                {view.direction === 1 ? '↻' : '↺'}
              </span>
              {onReadBoard && (
                <button
                  type="button"
                  onClick={() => onReadBoard(buildSummary())}
                  aria-label="Read current board and hand aloud"
                  className="min-h-[28px] px-2 rounded-lg bg-black/45 border border-white/20 text-[10px] font-semibold text-white flex items-center gap-1 hover:bg-black/65"
                >
                  <Volume2 className="w-3 h-3" />
                  Read
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center gap-5 sm:gap-8">
            {/* Stacked Draw Deck */}
            <button
              type="button"
              disabled={!isYourTurn || Boolean(view.pendingDrawnCardId)}
              onClick={onDraw}
              aria-label={`Draw card from deck, ${view.drawCount} cards remaining`}
              className="card-bevel w-20 h-28 sm:w-24 sm:h-36 rounded-2xl bg-gradient-to-br from-[#1F2733] via-[#11151B] to-[#080A0E] border-[3px] border-[#E5A93B]/65 flex flex-col items-center justify-center gap-1 text-[#F8FAFC] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Layers className="w-5 h-5 text-[#E5A93B]" />
              <span className="text-[11px] font-bold">Draw</span>
              <span className="text-[10px] font-mono text-[#CBD5E1] tabular-nums">
                {view.drawCount}
              </span>
            </button>

            {/* Discard Pile */}
            <div className="flex flex-col items-center gap-1.5">
              <UnoCardFace card={view.topCard} size="lg" />
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white bg-black/45 px-2 py-0.5 rounded-lg">
                <span className={`w-2 h-2 rounded-full ${activeStyle.dot}`} />
                <span>{activeStyle.label}</span>
              </div>
            </div>
          </div>

          <div className="shrink-0 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-semibold drop-shadow text-center" role="status" aria-live="polite">
              {view.winnerSeat !== null ? (
                <span className="text-[#FFD670]">
                  {isSpectator
                    ? sCopy.won(seats[view.winnerSeat]?.name || 'Player')
                    : view.winnerSeat === yourSeat
                      ? 'You won this UNO round!'
                      : `${seats[view.winnerSeat]?.name || 'Opponent'} won!`}
                </span>
              ) : isYourTurn ? (
                <span className="text-[#6CE8DB]">
                  {view.pendingDrawnCardId
                    ? 'Play drawn card or keep it'
                    : 'Your turn — play or draw'}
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
                className="min-h-[34px] px-3 rounded-xl bg-black/60 border border-white/25 text-[11px] font-semibold text-white hover:bg-black/80"
              >
                Keep &amp; pass
              </button>
            )}

            {!isSpectator && view.yourHand.length === 1 && !view.unoShoutedBy.includes(yourSeat) && (
              <button
                type="button"
                onClick={onShout}
                className="min-h-[34px] px-3 rounded-xl bg-[#C93B3B] border border-white/40 text-white text-[11px] font-bold hover:bg-[#DC4848]"
              >
                Shout UNO!
              </button>
            )}
          </div>
        </div>

        {/* Wild Color Picker Overlay (does not expand viewport height) */}
        {!isSpectator && wildCardId && (
          <div className="absolute inset-x-2 bottom-2 z-20 rounded-2xl bg-[#1C232D]/96 backdrop-blur border-2 border-[#E5A93B] p-3 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#F1F5F9]">Choose next color</span>
              <button
                type="button"
                onClick={() => setWildCardId(null)}
                className="text-[11px] text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {UNO_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => handlePickColor(col)}
                  className={`card-bevel min-h-[44px] rounded-xl font-bold text-xs capitalize transition-transform active:scale-95 ${COLOR_STYLES[col].grad} ${COLOR_STYLES[col].text}`}
                >
                  {COLOR_STYLES[col].label}
                </button>
              ))}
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
                canPlayUnoCard(card, view.topCard, view.activeColor);
              return (
                <UnoCardFace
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
