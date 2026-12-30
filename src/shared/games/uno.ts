import {
  shuffleArray,
  type UnoCard,
  type UnoColor,
  type UnoValue,
  type UnoViewState,
} from '../protocol.ts';

export const UNO_COLORS: readonly UnoColor[] = ['red', 'yellow', 'green', 'blue'];

export interface UnoEngineState {
  hands: UnoCard[][];
  drawPile: UnoCard[];
  discardPile: UnoCard[];
  activeColor: UnoColor;
  turnSeat: number;
  direction: 1 | -1;
  pendingDrawnCardId: string | null;
  unoShoutedBy: number[];
  winnerSeat: number | null;
  lastAction: string;
}

export function createUnoDeck(): UnoCard[] {
  const cards: UnoCard[] = [];
  let seq = 0;
  for (const color of UNO_COLORS) {
    cards.push({ id: `u-${seq++}`, color, value: '0' });
    const doubled: UnoValue[] = [
      '1', '2', '3', '4', '5', '6', '7', '8', '9',
      'skip', 'reverse', 'draw2',
    ];
    for (const val of doubled) {
      cards.push({ id: `u-${seq++}`, color, value: val });
      cards.push({ id: `u-${seq++}`, color, value: val });
    }
  }
  for (let i = 0; i < 4; i++) {
    cards.push({ id: `u-${seq++}`, color: 'wild', value: 'wild' });
    cards.push({ id: `u-${seq++}`, color: 'wild', value: 'wild4' });
  }
  return shuffleArray(cards);
}

export function initUnoGame(playerCount: number, startingSeat = 0): UnoEngineState {
  const deck = createUnoDeck();
  const hands: UnoCard[][] = Array.from({ length: playerCount }, () => []);
  for (let r = 0; r < 7; r++) {
    for (let s = 0; s < playerCount; s++) {
      const c = deck.pop();
      if (c) hands[s].push(c);
    }
  }

  // Pick a non-wild starter card
  let starterIdx = deck.findIndex((c) => c.color !== 'wild' && c.value !== 'draw2' && c.value !== 'skip' && c.value !== 'reverse');
  if (starterIdx === -1) starterIdx = deck.findIndex((c) => c.color !== 'wild');
  if (starterIdx === -1) starterIdx = 0;
  const [starter] = deck.splice(starterIdx, 1);

  return {
    hands,
    drawPile: deck,
    discardPile: [starter],
    activeColor: starter.color === 'wild' ? 'red' : starter.color,
    turnSeat: startingSeat % playerCount,
    direction: 1,
    pendingDrawnCardId: null,
    unoShoutedBy: [],
    winnerSeat: null,
    lastAction: 'Game started',
  };
}

function drawFromPile(state: UnoEngineState, count: number): UnoCard[] {
  const drawn: UnoCard[] = [];
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length <= 1) break;
      const top = state.discardPile.pop()!;
      state.drawPile = shuffleArray(state.discardPile);
      state.discardPile = [top];
    }
    const card = state.drawPile.pop();
    if (card) drawn.push(card);
  }
  return drawn;
}

function stepSeat(seat: number, direction: 1 | -1, count: number): number {
  return (seat + direction + count) % count;
}

export function canPlayUnoCard(
  card: UnoCard,
  topCard: UnoCard,
  activeColor: UnoColor
): boolean {
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === topCard.value) return true;
  return false;
}

export function formatUnoLabel(card: UnoCard): string {
  if (card.value === 'skip') return 'Skip';
  if (card.value === 'reverse') return 'Reverse';
  if (card.value === 'draw2') return '+2';
  if (card.value === 'wild') return 'Wild';
  if (card.value === 'wild4') return 'Wild +4';
  return card.value;
}

export function applyUnoPlay(
  state: UnoEngineState,
  seat: number,
  cardId: string,
  chosenColor: UnoColor | undefined,
  playerNames: string[]
): boolean {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return false;
  const hand = state.hands[seat];
  const idx = hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return false;

  if (state.pendingDrawnCardId && state.pendingDrawnCardId !== cardId) {
    return false;
  }

  const card = hand[idx];
  const topCard = state.discardPile[state.discardPile.length - 1];
  if (!canPlayUnoCard(card, topCard, state.activeColor)) return false;

  hand.splice(idx, 1);
  state.discardPile.push(card);
  state.pendingDrawnCardId = null;

  const name = playerNames[seat] || `P${seat + 1}`;
  const count = state.hands.length;

  if (card.color === 'wild') {
    state.activeColor = chosenColor && UNO_COLORS.includes(chosenColor) ? chosenColor : 'red';
  } else {
    state.activeColor = card.color;
  }

  // Clear shout if player has != 1 card
  if (hand.length !== 1) {
    state.unoShoutedBy = state.unoShoutedBy.filter((s) => s !== seat);
  }

  if (hand.length === 0) {
    state.winnerSeat = seat;
    state.lastAction = `${name} won the round!`;
    return true;
  }

  let next = stepSeat(seat, state.direction, count);

  if (card.value === 'reverse') {
    state.direction = (state.direction * -1) as 1 | -1;
    if (count === 2) {
      next = seat;
      state.lastAction = `${name} played Reverse (plays again)`;
    } else {
      next = stepSeat(seat, state.direction, count);
      state.lastAction = `${name} reversed direction`;
    }
  } else if (card.value === 'skip') {
    const skipped = playerNames[next] || `P${next + 1}`;
    next = stepSeat(next, state.direction, count);
    state.lastAction = `${name} skipped ${skipped}`;
  } else if (card.value === 'draw2') {
    const target = next;
    const drawn = drawFromPile(state, 2);
    state.hands[target].push(...drawn);
    state.unoShoutedBy = state.unoShoutedBy.filter((s) => s !== target);
    const targetName = playerNames[target] || `P${target + 1}`;
    next = stepSeat(target, state.direction, count);
    state.lastAction = `${name} made ${targetName} draw 2`;
  } else if (card.value === 'wild4') {
    const target = next;
    const drawn = drawFromPile(state, 4);
    state.hands[target].push(...drawn);
    state.unoShoutedBy = state.unoShoutedBy.filter((s) => s !== target);
    const targetName = playerNames[target] || `P${target + 1}`;
    next = stepSeat(target, state.direction, count);
    state.lastAction = `${name} played Wild +4 on ${targetName} (${state.activeColor})`;
  } else if (card.value === 'wild') {
    state.lastAction = `${name} changed color to ${state.activeColor}`;
  } else {
    state.lastAction = `${name} played ${card.color} ${card.value}`;
  }

  state.turnSeat = next;
  return true;
}

export function applyUnoDraw(
  state: UnoEngineState,
  seat: number,
  playerNames: string[]
): boolean {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return false;
  if (state.pendingDrawnCardId) return false;

  const [card] = drawFromPile(state, 1);
  const name = playerNames[seat] || `P${seat + 1}`;
  if (!card) {
    state.turnSeat = stepSeat(seat, state.direction, state.hands.length);
    state.lastAction = `${name} passed (deck empty)`;
    return true;
  }

  state.hands[seat].push(card);
  state.unoShoutedBy = state.unoShoutedBy.filter((s) => s !== seat);
  const topCard = state.discardPile[state.discardPile.length - 1];

  if (canPlayUnoCard(card, topCard, state.activeColor)) {
    state.pendingDrawnCardId = card.id;
    state.lastAction = `${name} drew a playable card`;
  } else {
    state.turnSeat = stepSeat(seat, state.direction, state.hands.length);
    state.lastAction = `${name} drew a card`;
  }
  return true;
}

export function applyUnoPass(
  state: UnoEngineState,
  seat: number,
  playerNames: string[]
): boolean {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return false;
  if (!state.pendingDrawnCardId) return false;
  state.pendingDrawnCardId = null;
  state.turnSeat = stepSeat(seat, state.direction, state.hands.length);
  state.lastAction = `${playerNames[seat] || `P${seat + 1}`} kept drawn card`;
  return true;
}

export function applyUnoShout(state: UnoEngineState, seat: number, playerNames: string[]): boolean {
  if (state.hands[seat]?.length === 1 && !state.unoShoutedBy.includes(seat)) {
    state.unoShoutedBy.push(seat);
    state.lastAction = `${playerNames[seat] || `P${seat + 1}`} shouted UNO!`;
    return true;
  }
  return false;
}

export function toUnoView(state: UnoEngineState, seat: number): UnoViewState {
  return {
    turnSeat: state.turnSeat,
    direction: state.direction,
    activeColor: state.activeColor,
    topCard: state.discardPile[state.discardPile.length - 1],
    drawCount: state.drawPile.length,
    pendingDrawnCardId: state.turnSeat === seat ? state.pendingDrawnCardId : null,
    unoShoutedBy: [...state.unoShoutedBy],
    winnerSeat: state.winnerSeat,
    lastAction: state.lastAction,
    yourHand: seat >= 0 && state.hands[seat] ? [...state.hands[seat]] : [],
  };
}

export function chooseUnoBotAction(
  state: UnoEngineState,
  seat: number
):
  | { kind: 'uno:play'; cardId: string; chosenColor?: UnoColor }
  | { kind: 'uno:draw' }
  | { kind: 'uno:pass' } {
  const hand = state.hands[seat];
  const topCard = state.discardPile[state.discardPile.length - 1];

  const candidates = state.pendingDrawnCardId
    ? hand.filter((c) => c.id === state.pendingDrawnCardId && canPlayUnoCard(c, topCard, state.activeColor))
    : hand.filter((c) => canPlayUnoCard(c, topCard, state.activeColor));

  if (candidates.length === 0) {
    return state.pendingDrawnCardId ? { kind: 'uno:pass' } : { kind: 'uno:draw' };
  }

  // Prefer action cards and matching color over wilds
  candidates.sort((a, b) => {
    const score = (c: UnoCard) => {
      if (c.value === 'draw2' || c.value === 'skip' || c.value === 'reverse') return 3;
      if (c.color !== 'wild') return 2;
      if (c.value === 'wild') return 1;
      return 0;
    };
    return score(b) - score(a);
  });

  const pick = candidates[0];
  let chosenColor: UnoColor | undefined;
  if (pick.color === 'wild') {
    const counts: Record<UnoColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
    for (const c of hand) {
      if (c.color !== 'wild') counts[c.color]++;
    }
    chosenColor = UNO_COLORS.reduce((best, col) => (counts[col] > counts[best] ? col : best), 'red');
  }

  return { kind: 'uno:play', cardId: pick.id, chosenColor };
}
