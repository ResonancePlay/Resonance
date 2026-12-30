import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, Layers, Volume2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { canSeatPlayAny, getDominoValidEnds } from '../../shared/games/domino';
import { formatDominoOpenEndsSpeech } from '../../shared/i18nGameText';
import type {
  DominoTile,
  DominoViewState,
  RoomSeat,
} from '../../shared/protocol';

interface DominoTableProps {
  view: DominoViewState;
  seats: RoomSeat[];
  yourSeat: number;
  isSpectator?: boolean;
  onPlay: (tileId: string, end: 'left' | 'right') => void;
  onDraw: () => void;
  onPass: () => void;
  onReadBoard?: (summary: string) => void;
}

const SPECTATOR_COPY = {
  en: {
    title: 'Spectator View',
    hiddenHands: 'Watching live — player tiles are hidden for fair play.',
    won: (name: string, blocked: boolean) => `${name} won${blocked ? ' (lowest pips)' : ''}!`,
    turn: (name: string) => `${name}'s turn`,
    readSummary: (ends: string, turnName: string, boneyard: number, counts: string) =>
      `Spectating Domino. ${ends} It is ${turnName}'s turn. Boneyard has ${boneyard} tiles. Tile counts: ${counts}.`,
  },
  es: {
    title: 'Vista de espectador',
    hiddenHands: 'Viendo en vivo — las fichas de los jugadores están ocultas por juego limpio.',
    won: (name: string, blocked: boolean) => `¡${name} ganó${blocked ? ' (menos puntos)' : ''}!`,
    turn: (name: string) => `Turno de ${name}`,
    readSummary: (ends: string, turnName: string, boneyard: number, counts: string) =>
      `Viendo Dominó como espectador. ${ends} Turno de ${turnName}. Quedan ${boneyard} fichas en el pozo. Fichas: ${counts}.`,
  },
  ar: {
    title: 'عرض المشاهد',
    hiddenHands: 'مشاهدة مباشرة — قطع اللاعبين مخفية لضمان اللعب العادل.',
    won: (name: string, blocked: boolean) => `فاز ${name}${blocked ? ' (أقل نقاط)' : ''}!`,
    turn: (name: string) => `دور ${name}`,
    readSummary: (ends: string, turnName: string, boneyard: number, counts: string) =>
      `مشاهدة الدومينو مباشرة. ${ends} دور ${turnName}. الباقي في السحب ${boneyard}. عدد القطع: ${counts}.`,
  },
  pl: {
    title: 'Widok widza',
    hiddenHands: 'Oglądasz na żywo — kamienie graczy są ukryte dla uczciwej gry.',
    won: (name: string, blocked: boolean) => `${name} wygrał${blocked ? ' (najmniej oczek)' : ''}!`,
    turn: (name: string) => `Tura: ${name}`,
    readSummary: (ends: string, turnName: string, boneyard: number, counts: string) =>
      `Oglądasz Domino na żywo. ${ends} Tura: ${turnName}. W puli jest ${boneyard} kamieni. Liczba kamieni: ${counts}.`,
  },
};

const MAHOGANY_BG = '/src/assets/images/table_domino_mahogany_1798290070646.jpg';

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  0: [],
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 22], [75, 22], [25, 50], [75, 50], [25, 78], [75, 78]],
};

const PipFace: React.FC<{ value: number; className?: string }> = ({ value, className = 'w-7 h-7' }) => {
  const pips = PIP_LAYOUTS[value] || [];
  const pipColor =
    value === 6 ? '#B82C2C' : value === 5 ? '#B87C14' : value === 4 ? '#16877D' : '#181C22';
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {pips.map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy + 2} r="10.5" fill="rgba(255,255,255,0.65)" />
          <circle cx={cx} cy={cy} r="10" fill={pipColor} />
          <circle cx={cx - 2.2} cy={cy - 2.2} r="2.8" fill="rgba(255,255,255,0.22)" />
        </g>
      ))}
    </svg>
  );
};

const DominoChip: React.FC<{
  left: number;
  right: number;
  horizontal?: boolean;
  highlight?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  ariaExtra?: string;
}> = ({
  left,
  right,
  horizontal = false,
  highlight = false,
  onClick,
  disabled = false,
  ariaExtra = '',
}) => {
  const baseClass = [
    'domino-ivory relative rounded-lg border-2 select-none transition-transform duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#FFD60A]',
    horizontal
      ? 'flex flex-row items-center h-10 sm:h-11 px-1'
      : 'flex flex-col items-center w-13 sm:w-15 py-1',
    highlight
      ? 'border-[#2DC4B6] ring-1 ring-[#2DC4B6]/50'
      : 'border-[#C7BDAA]',
    onClick && !disabled
      ? 'hover:-translate-y-2 active:scale-95 cursor-pointer'
      : onClick
        ? 'opacity-40 cursor-not-allowed'
        : 'cursor-default',
  ].join(' ');

  const content = (
    <>
      <PipFace value={left} className={horizontal ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-9 h-9 sm:w-10 sm:h-10'} />
      <span
        aria-hidden="true"
        className={
          horizontal
            ? 'relative w-[2px] h-7 bg-[#9A8E74] rounded-full flex items-center justify-center'
            : 'relative h-[2px] w-8 bg-[#9A8E74] rounded-full flex items-center justify-center'
        }
      >
        {/* Classic brass spinner pin in center of domino */}
        <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#F2C96B] to-[#9E7119] shadow-sm" />
      </span>
      <PipFace value={right} className={horizontal ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-9 h-9 sm:w-10 sm:h-10'} />
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        aria-label={`Domino ${left} and ${right}${ariaExtra}`}
        className={baseClass}
      >
        {content}
      </button>
    );
  }
  return <div className={baseClass}>{content}</div>;
};

export const DominoTable: React.FC<DominoTableProps> = ({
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
  const [selectedTile, setSelectedTile] = useState<DominoTile | null>(null);
  const isYourTurn = !isSpectator && view.winnerSeat === null && view.turnSeat === yourSeat;
  const otherSeats = isSpectator ? seats : seats.filter((s) => s.seatIndex !== yourSeat);

  const hasValidMove = view.yourHand.some(
    (t) => getDominoValidEnds(t, view.openLeft, view.openRight).length > 0
  );

  const handleTileClick = (tile: DominoTile) => {
    if (!isYourTurn) return;
    const ends = getDominoValidEnds(tile, view.openLeft, view.openRight);
    if (ends.length === 0) return;

    if (view.chain.length === 0 || ends.length === 1 || view.openLeft === view.openRight) {
      setSelectedTile(null);
      onPlay(tile.id, ends[0]);
      return;
    }
    setSelectedTile(tile);
  };

  const handlePickEnd = (end: 'left' | 'right') => {
    if (!selectedTile) return;
    onPlay(selectedTile.id, end);
    setSelectedTile(null);
  };

  const buildSummary = () => {
    const ends =
      view.openLeft !== null && view.openRight !== null
        ? formatDominoOpenEndsSpeech(view.openLeft, view.openRight, locale)
        : locale === 'ar'
          ? 'اللوحة فارغة.'
          : locale === 'es'
            ? 'El tablero está vacío.'
            : locale === 'pl'
              ? 'Plansza jest pusta.'
              : 'The board is empty.';
    if (isSpectator) {
      const counts = seats.map((s) => `${s.name} ${s.handCount}`).join(', ');
      const turnPlayer = seats[view.turnSeat]?.name || 'Player';
      return sCopy.readSummary(ends, turnPlayer, view.boneyardCount, counts);
    }
    const handText = view.yourHand.map((t) => `${t.left}–${t.right}`).join(', ');
    const isMine = view.turnSeat === yourSeat;
    const oppName = seats[view.turnSeat]?.name || 'Opponent';
    if (locale === 'ar') {
      return `دومينو. ${ends} ${isMine ? 'دورك الآن.' : `دور ${oppName}.`} المتبقي في السحب ${view.boneyardCount}. قطعك: ${handText}.`;
    }
    if (locale === 'es') {
      return `Dominó. ${ends} ${isMine ? 'Es tu turno.' : `Turno de ${oppName}.`} Quedan ${view.boneyardCount} fichas en el pozo. Tus fichas: ${handText}.`;
    }
    if (locale === 'pl') {
      return `Domino. ${ends} ${isMine ? 'Twoja kolej.' : `Tura: ${oppName}.`} W puli jest ${view.boneyardCount} kamieni. Twoje kamienie: ${handText}.`;
    }
    return `Domino. ${ends} It is ${isMine ? 'your turn' : `${oppName}'s turn`}. Boneyard has ${view.boneyardCount} tiles. Your tiles: ${handText}.`;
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
                  {view.winnerSeat !== null
                    ? `${view.pipTotals[s.seatIndex] ?? 0}p`
                    : isActive
                      ? 'Turn'
                      : `W:${s.score}`}
                </div>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-[#E2E8F0] tabular-nums shrink-0">
                <Layers className="w-3 h-3 text-[#94A3B8]" />
                {s.handCount}
              </div>
            </div>
          );
        })}
      </div>

      {/* Realistic Mahogany Wood Domino Table */}
      <div
        className="table-surface relative flex-1 min-h-0 flex flex-col justify-between rounded-3xl border-2 border-[#4C3020] p-3 sm:p-5 bg-[#2D1B12] overflow-hidden"
        style={{ backgroundImage: `url(${MAHOGANY_BG})` }}
      >
        <div className="pointer-events-none absolute inset-0 bg-black/28 rounded-3xl" />

        <div className="relative flex-1 min-h-0 flex flex-col justify-between gap-2">
          <div className="shrink-0 flex items-center justify-between gap-2 text-[11px] text-[#F5EFE6]">
            <span className="truncate font-medium drop-shadow">{view.lastAction}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-mono tabular-nums bg-black/40 px-2 py-0.5 rounded-md">
                {view.boneyardCount}
              </span>
              {onReadBoard && (
                <button
                  type="button"
                  onClick={() => onReadBoard(buildSummary())}
                  aria-label="Read domino board and your tiles aloud"
                  className="min-h-[28px] px-2 rounded-lg bg-black/45 border border-white/20 text-[10px] font-semibold text-white flex items-center gap-1 hover:bg-black/65"
                >
                  <Volume2 className="w-3 h-3" />
                  Read
                </button>
              )}
            </div>
          </div>

          <div
            dir="ltr"
            className="flex-1 min-h-[110px] rounded-2xl bg-black/25 border border-white/10 p-2.5 flex flex-wrap items-center justify-center gap-1.5 content-center overflow-y-auto"
          >
            {view.chain.length === 0 ? (
              <p className="text-xs text-[#F1E8DA]/80 text-center">
                Table is empty — place the first tile.
              </p>
            ) : (
              view.chain.map((tile, idx) => (
                <DominoChip
                  key={tile.id}
                  left={tile.left}
                  right={tile.right}
                  horizontal
                  highlight={idx === 0 || idx === view.chain.length - 1}
                />
              ))
            )}
          </div>

          <div className="shrink-0 flex flex-wrap items-center justify-center gap-2">
            {view.openLeft !== null && view.openRight !== null && (
              <div
                className="flex items-center gap-2 text-[11px] text-white font-mono tabular-nums"
                aria-label={formatDominoOpenEndsSpeech(view.openLeft, view.openRight, locale)}
              >
                <span className="bg-black/45 px-2 py-0.5 rounded-md">L:{view.openLeft}</span>
                <span className="bg-black/45 px-2 py-0.5 rounded-md">R:{view.openRight}</span>
              </div>
            )}

            <span className="text-xs font-semibold drop-shadow text-center" role="status" aria-live="polite">
              {view.winnerSeat !== null ? (
                <span className="text-[#FFD670]">
                  {isSpectator
                    ? sCopy.won(seats[view.winnerSeat]?.name || 'Player', view.blocked)
                    : view.winnerSeat === yourSeat
                      ? view.blocked
                        ? `Blocked — you win (${view.pipTotals[yourSeat] ?? 0}p)!`
                        : 'You won!'
                      : `${seats[view.winnerSeat]?.name || 'Opponent'} won!`}
                </span>
              ) : isYourTurn ? (
                <span className="text-[#6CE8DB]">
                  {hasValidMove
                    ? 'Your turn — tap a tile'
                    : view.boneyardCount > 0
                      ? 'Draw from boneyard'
                      : 'Pass turn'}
                </span>
              ) : (
                <span className="text-[#E2E8F0]/90">
                  {isSpectator
                    ? sCopy.turn(seats[view.turnSeat]?.name || 'Player')
                    : `${seats[view.turnSeat]?.name || 'Opponent'}'s turn`}
                </span>
              )}
            </span>

            {isYourTurn && !hasValidMove && view.boneyardCount > 0 && (
              <button
                type="button"
                onClick={onDraw}
                className="min-h-[34px] px-3 rounded-xl bg-[#E5A93B] text-[#11151B] text-[11px] font-bold hover:bg-[#EEB651]"
              >
                Draw Tile
              </button>
            )}

            {isYourTurn && !hasValidMove && view.boneyardCount === 0 && (
              <button
                type="button"
                onClick={onPass}
                className="min-h-[34px] px-3 rounded-xl bg-black/60 border border-white/25 text-white text-[11px] font-semibold hover:bg-black/80"
              >
                Pass Turn
              </button>
            )}
          </div>
        </div>

        {/* End Selector Overlay (does not expand viewport height) */}
        {!isSpectator && selectedTile && (
          <div className="absolute inset-x-2 bottom-2 z-20 rounded-2xl bg-[#1C232D]/96 backdrop-blur border-2 border-[#2DC4B6] p-3 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#F1F5F9]">
                Place [{selectedTile.left}|{selectedTile.right}] on which end?
              </span>
              <button
                type="button"
                onClick={() => setSelectedTile(null)}
                className="text-[11px] text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handlePickEnd('left')}
                className="min-h-[42px] rounded-xl bg-[#2DC4B6] text-[#081214] font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                Left ({view.openLeft})
              </button>
              <button
                type="button"
                onClick={() => handlePickEnd('right')}
                className="min-h-[42px] rounded-xl bg-[#E5A93B] text-[#11151B] font-bold text-xs flex items-center justify-center gap-1.5"
              >
                Right ({view.openRight})
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Your Tiles / Spectator Fair-Play Notice */}
      {isSpectator ? (
        <section className="shrink-0 rounded-2xl bg-[#161B22] border border-[#262F3B] px-3 py-2.5 flex items-center gap-2.5">
          <Eye className="w-4 h-4 text-[#6CE8DB] shrink-0" aria-hidden="true" />
          <p className="text-xs text-[#94A3B8] truncate">{sCopy.hiddenHands}</p>
        </section>
      ) : (
        <section className="shrink-0 rounded-2xl bg-[#161B22] border border-[#262F3B] px-3 py-2">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-semibold text-[#F1F5F9]">
              Your Tiles ({view.yourHand.length})
            </h3>
            <span className="text-[11px] text-[#94A3B8] tabular-nums">
              {view.pipTotals[yourSeat] ?? 0}p · Score: {seats[yourSeat]?.score ?? 0}
            </span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1">
            {view.yourHand.map((tile) => {
              const ends = getDominoValidEnds(tile, view.openLeft, view.openRight);
              const playable = isYourTurn && ends.length > 0;
              const ariaExtra = playable
                ? ends.length === 2
                  ? ', matches left and right ends'
                  : `, matches ${ends[0]} end`
                : ', cannot play';
              return (
                <DominoChip
                  key={tile.id}
                  left={tile.left}
                  right={tile.right}
                  highlight={playable}
                  disabled={!playable}
                  ariaExtra={ariaExtra}
                  onClick={() => handleTileClick(tile)}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

export { canSeatPlayAny };
