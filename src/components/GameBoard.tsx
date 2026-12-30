import React, { useRef } from 'react';
import type { BoardState, SymbolMark } from '../shared/protocol';
import { MarkIcon } from './MarkIcon';

interface GameBoardProps {
  board: BoardState;
  turn: SymbolMark;
  winner: SymbolMark | 'DRAW' | null;
  winningLine: number[] | null;
  interactive: boolean;
  previewSymbol: SymbolMark;
  onSelectCell: (index: number) => void;
}

const SLATE_BG = '/src/assets/images/table_xo_slate_1798290070408.jpg';

const LINE_COORDS: Record<string, { x1: number; y1: number; x2: number; y2: number }> = {
  '0,1,2': { x1: 12, y1: 16.66, x2: 88, y2: 16.66 },
  '3,4,5': { x1: 12, y1: 50, x2: 88, y2: 50 },
  '6,7,8': { x1: 12, y1: 83.33, x2: 88, y2: 83.33 },
  '0,3,6': { x1: 16.66, y1: 12, x2: 16.66, y2: 88 },
  '1,4,7': { x1: 50, y1: 12, x2: 50, y2: 88 },
  '2,5,8': { x1: 83.33, y1: 12, x2: 83.33, y2: 88 },
  '0,4,8': { x1: 13, y1: 13, x2: 87, y2: 87 },
  '2,4,6': { x1: 87, y1: 13, x2: 13, y2: 87 },
};

export const GameBoard: React.FC<GameBoardProps> = ({
  board,
  turn: _turn,
  winner,
  winningLine,
  interactive,
  previewSymbol,
  onSelectCell,
}) => {
  const cellRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lineKey = winningLine ? [...winningLine].sort((a, b) => a - b).join(',') : '';
  const lineGeo = lineKey ? LINE_COORDS[lineKey] : null;
  const lineColor = winner === 'X' ? '#E5A93B' : '#2DC4B6';

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    let next = -1;
    if (e.key === 'ArrowRight') next = row * 3 + ((col + 1) % 3);
    else if (e.key === 'ArrowLeft') next = row * 3 + ((col + 2) % 3);
    else if (e.key === 'ArrowDown') next = ((row + 1) % 3) * 3 + col;
    else if (e.key === 'ArrowUp') next = ((row + 2) % 3) * 3 + col;

    if (next >= 0) {
      e.preventDefault();
      cellRefs.current[next]?.focus();
    }
  };

  return (
    <div className="relative h-full w-auto max-h-[380px] max-w-full aspect-square mx-auto select-none">
      <div
        className="table-surface relative w-full h-full rounded-3xl border-2 border-[#3C352B] p-3 sm:p-4 bg-[#1B1F24]"
        style={{ backgroundImage: `url(${SLATE_BG})` }}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/35 rounded-3xl" />

        <div
          dir="ltr"
          className="relative grid grid-cols-3 grid-rows-3 gap-2.5 sm:gap-3 w-full h-full"
          role="grid"
          aria-label="XO game board. Use arrow keys to move and Enter to place your mark."
        >
          {board.map((cell, index) => {
            const isWinCell = winningLine?.includes(index) ?? false;
            const canClick = interactive && cell === null && !winner;
            const isDimmed = Boolean(winner && winningLine && !isWinCell);
            const row = Math.floor(index / 3) + 1;
            const col = (index % 3) + 1;

            return (
              <button
                key={index}
                ref={(el) => {
                  cellRefs.current[index] = el;
                }}
                type="button"
                role="gridcell"
                aria-label={`Row ${row}, Column ${col}${cell ? `, occupied by ${cell}` : canClick ? ', empty, press Enter to place' : ', empty'}`}
                onKeyDown={(e) => handleKeyDown(e, index)}
                onClick={() => {
                  if (canClick) onSelectCell(index);
                }}
                className={[
                  'group relative flex items-center justify-center rounded-2xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#E5A93B]',
                  'min-h-[48px] min-w-[48px]',
                  cell === null
                    ? canClick
                      ? 'bg-[#0F1318]/55 hover:bg-[#19202A]/70 active:scale-[0.96] border border-[#E5A93B]/25 shadow-inner'
                      : 'bg-[#0F1318]/45 border border-white/10 cursor-default'
                    : isWinCell
                      ? cell === 'X'
                        ? 'bg-[#E5A93B]/20 border-2 border-[#E5A93B] shadow-lg'
                        : 'bg-[#2DC4B6]/20 border-2 border-[#2DC4B6] shadow-lg'
                      : 'bg-[#0F1318]/60 border border-white/15 shadow-inner',
                  isDimmed ? 'opacity-45' : 'opacity-100',
                ].join(' ')}
              >
                {cell ? (
                  <span
                    className={`animate-mark-pop drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)] ${
                      cell === 'X' ? 'text-[#F0B84C]' : 'text-[#3CD2C4]'
                    }`}
                  >
                    <MarkIcon symbol={cell} className="w-12 h-12 sm:w-16 sm:h-16" strokeWidth={11} />
                  </span>
                ) : canClick ? (
                  <span
                    className={`opacity-0 group-hover:opacity-25 transition-opacity duration-150 ${
                      previewSymbol === 'X' ? 'text-[#F0B84C]' : 'text-[#3CD2C4]'
                    }`}
                  >
                    <MarkIcon symbol={previewSymbol} className="w-11 h-11 sm:w-14 sm:h-14" strokeWidth={9} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {lineGeo && (
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 w-full h-full animate-line-draw drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]"
          aria-hidden="true"
        >
          <line
            x1={lineGeo.x1}
            y1={lineGeo.y1}
            x2={lineGeo.x2}
            y2={lineGeo.y2}
            stroke={lineColor}
            strokeWidth="3.4"
            strokeLinecap="round"
            opacity="0.95"
          />
        </svg>
      )}
    </div>
  );
};
