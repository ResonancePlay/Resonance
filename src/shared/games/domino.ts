import {
  type DominoTile,
  type DominoViewState,
  type PlacedDomino,
  shuffleArray,
} from '../protocol.ts';

export interface DominoEngineState {
  hands: DominoTile[][];
  boneyard: DominoTile[];
  chain: PlacedDomino[];
  turnSeat: number;
  consecutivePasses: number;
  winnerSeat: number | null;
  blocked: boolean;
  lastAction: string;
}

export function createDominoDeck(): DominoTile[] {
  const tiles: DominoTile[] = [];
  let seq = 0;
  for (let l = 0; l <= 6; l++) {
    for (let r = l; r <= 6; r++) {
      tiles.push({ id: `d-${seq++}`, left: l, right: r });
    }
  }
  return shuffleArray(tiles);
}

export function getDominoOpenEnds(chain: PlacedDomino[]): {
  openLeft: number | null;
  openRight: number | null;
} {
  if (chain.length === 0) return { openLeft: null, openRight: null };
  return {
    openLeft: chain[0].left,
    openRight: chain[chain.length - 1].right,
  };
}

export function getDominoValidEnds(
  tile: DominoTile,
  openLeft: number | null,
  openRight: number | null
): Array<'left' | 'right'> {
  if (openLeft === null || openRight === null) return ['right'];
  const ends: Array<'left' | 'right'> = [];
  if (tile.left === openLeft || tile.right === openLeft) ends.push('left');
  if (tile.left === openRight || tile.right === openRight) ends.push('right');
  return ends;
}

export function getHandPipSum(hand: DominoTile[]): number {
  return hand.reduce((sum, t) => sum + t.left + t.right, 0);
}

function findStartingSeat(hands: DominoTile[][]): number {
  // Highest double goes first
  for (let val = 6; val >= 0; val--) {
    for (let s = 0; s < hands.length; s++) {
      if (hands[s].some((t) => t.left === val && t.right === val)) {
        return s;
      }
    }
  }
  // Otherwise highest pip sum tile
  let bestSeat = 0;
  let bestSum = -1;
  for (let s = 0; s < hands.length; s++) {
    for (const t of hands[s]) {
      const sum = t.left + t.right;
      if (sum > bestSum) {
        bestSum = sum;
        bestSeat = s;
      }
    }
  }
  return bestSeat;
}

export function initDominoGame(playerCount: number): DominoEngineState {
  const deck = createDominoDeck();
  const perPlayer = 7;
  const hands: DominoTile[][] = Array.from({ length: playerCount }, () => []);
  for (let i = 0; i < perPlayer; i++) {
    for (let s = 0; s < playerCount; s++) {
      const tile = deck.pop();
      if (tile) hands[s].push(tile);
    }
  }
  const starter = findStartingSeat(hands);

  return {
    hands,
    boneyard: deck,
    chain: [],
    turnSeat: starter,
    consecutivePasses: 0,
    winnerSeat: null,
    blocked: false,
    lastAction: 'Highest double opens the board',
  };
}

export function canSeatPlayAny(state: DominoEngineState, seat: number): boolean {
  const { openLeft, openRight } = getDominoOpenEnds(state.chain);
  return state.hands[seat].some((t) => getDominoValidEnds(t, openLeft, openRight).length > 0);
}

export function applyDominoPlay(
  state: DominoEngineState,
  seat: number,
  tileId: string,
  end: 'left' | 'right',
  playerNames: string[]
): boolean {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return false;
  const hand = state.hands[seat];
  const idx = hand.findIndex((t) => t.id === tileId);
  if (idx === -1) return false;

  const tile = hand[idx];
  const { openLeft, openRight } = getDominoOpenEnds(state.chain);
  const name = playerNames[seat] || `P${seat + 1}`;

  if (state.chain.length === 0) {
    state.chain.push({ id: tile.id, left: tile.left, right: tile.right });
  } else if (end === 'left' && openLeft !== null) {
    if (tile.right === openLeft) {
      state.chain.unshift({ id: tile.id, left: tile.left, right: tile.right });
    } else if (tile.left === openLeft) {
      state.chain.unshift({ id: tile.id, left: tile.right, right: tile.left });
    } else {
      return false;
    }
  } else if (end === 'right' && openRight !== null) {
    if (tile.left === openRight) {
      state.chain.push({ id: tile.id, left: tile.left, right: tile.right });
    } else if (tile.right === openRight) {
      state.chain.push({ id: tile.id, left: tile.right, right: tile.left });
    } else {
      return false;
    }
  } else {
    return false;
  }

  hand.splice(idx, 1);
  state.consecutivePasses = 0;

  if (hand.length === 0) {
    state.winnerSeat = seat;
    state.lastAction = `${name} played [${tile.left}|${tile.right}] and won!`;
    return true;
  }

  state.turnSeat = (seat + 1) % state.hands.length;
  state.lastAction = `${name} placed [${tile.left}|${tile.right}]`;
  return true;
}

export function applyDominoDraw(
  state: DominoEngineState,
  seat: number,
  playerNames: string[]
): boolean {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return false;
  if (state.boneyard.length === 0) return false;
  if (canSeatPlayAny(state, seat)) return false;

  const tile = state.boneyard.pop();
  if (!tile) return false;
  state.hands[seat].push(tile);
  state.consecutivePasses = 0;
  state.lastAction = `${playerNames[seat] || `P${seat + 1}`} drew from boneyard`;
  return true;
}

export function applyDominoPass(
  state: DominoEngineState,
  seat: number,
  playerNames: string[]
): boolean {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return false;
  if (state.boneyard.length > 0) return false;
  if (canSeatPlayAny(state, seat)) return false;

  const name = playerNames[seat] || `P${seat + 1}`;
  state.consecutivePasses += 1;

  if (state.consecutivePasses >= state.hands.length) {
    // Blocked game — lowest pip total wins
    state.blocked = true;
    let bestSeat = 0;
    let bestPips = Infinity;
    state.hands.forEach((h, s) => {
      const sum = getHandPipSum(h);
      if (sum < bestPips) {
        bestPips = sum;
        bestSeat = s;
      }
    });
    state.winnerSeat = bestSeat;
    const winnerName = playerNames[bestSeat] || `P${bestSeat + 1}`;
    state.lastAction = `Board blocked! ${winnerName} wins with ${bestPips} pips`;
    return true;
  }

  state.turnSeat = (seat + 1) % state.hands.length;
  state.lastAction = `${name} passed`;
  return true;
}

export function toDominoView(state: DominoEngineState, seat: number): DominoViewState {
  const { openLeft, openRight } = getDominoOpenEnds(state.chain);
  return {
    turnSeat: state.turnSeat,
    chain: [...state.chain],
    boneyardCount: state.boneyard.length,
    openLeft,
    openRight,
    consecutivePasses: state.consecutivePasses,
    winnerSeat: state.winnerSeat,
    blocked: state.blocked,
    pipTotals: state.hands.map((h) => getHandPipSum(h)),
    lastAction: state.lastAction,
    yourHand: seat >= 0 && state.hands[seat] ? [...state.hands[seat]] : [],
  };
}

export function chooseDominoBotAction(
  state: DominoEngineState,
  seat: number
):
  | { kind: 'domino:play'; tileId: string; end: 'left' | 'right' }
  | { kind: 'domino:draw' }
  | { kind: 'domino:pass' } {
  const { openLeft, openRight } = getDominoOpenEnds(state.chain);
  const hand = state.hands[seat];

  const moves: Array<{ tile: DominoTile; end: 'left' | 'right'; weight: number }> = [];
  for (const tile of hand) {
    const ends = getDominoValidEnds(tile, openLeft, openRight);
    for (const end of ends) {
      const isDouble = tile.left === tile.right ? 2 : 0;
      moves.push({ tile, end, weight: tile.left + tile.right + isDouble });
    }
  }

  if (moves.length === 0) {
    return state.boneyard.length > 0 ? { kind: 'domino:draw' } : { kind: 'domino:pass' };
  }

  // Prefer shedding heavy tiles & doubles first
  moves.sort((a, b) => b.weight - a.weight);
  return {
    kind: 'domino:play',
    tileId: moves[0].tile.id,
    end: moves[0].end,
  };
}
