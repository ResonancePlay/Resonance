import { type BoardState, evaluateBoard, type SymbolMark } from '../shared/protocol.ts';

export type BotDifficulty = 'easy' | 'medium' | 'hard';

function getEmptyIndices(board: BoardState): number[] {
  const result: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === null) result.push(i);
  }
  return result;
}

function minimax(board: BoardState, isMaximizing: boolean, botSymbol: SymbolMark, depth: number): number {
  const humanSymbol: SymbolMark = botSymbol === 'X' ? 'O' : 'X';
  const { winner } = evaluateBoard(board);
  if (winner === botSymbol) return 10 - depth;
  if (winner === humanSymbol) return depth - 10;
  if (winner === 'DRAW') return 0;

  const moves = getEmptyIndices(board);
  if (isMaximizing) {
    let best = -Infinity;
    for (const idx of moves) {
      board[idx] = botSymbol;
      const score = minimax(board, false, botSymbol, depth + 1);
      board[idx] = null;
      if (score > best) best = score;
    }
    return best;
  } else {
    let best = Infinity;
    for (const idx of moves) {
      board[idx] = humanSymbol;
      const score = minimax(board, true, botSymbol, depth + 1);
      board[idx] = null;
      if (score < best) best = score;
    }
    return best;
  }
}

export function chooseBotMove(
  board: BoardState,
  botSymbol: SymbolMark,
  difficulty: BotDifficulty
): number {
  const empty = getEmptyIndices(board);
  if (empty.length === 0) return -1;

  if (difficulty === 'easy') {
    return empty[Math.floor(Math.random() * empty.length)];
  }
  if (difficulty === 'medium' && Math.random() < 0.42) {
    return empty[Math.floor(Math.random() * empty.length)];
  }

  const copy = [...board] as BoardState;
  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const idx of empty) {
    copy[idx] = botSymbol;
    const score = minimax(copy, false, botSymbol, 0);
    copy[idx] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}
