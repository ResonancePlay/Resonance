import {
  type LkartaCard,
  type LkartaRank,
  type LkartaSuit,
  type LkartaViewState,
  shuffleArray,
} from '../protocol.ts';

export const LKARTA_SUITS: readonly LkartaSuit[] = ['oros', 'copas', 'espadas', 'bastos'];
export const LKARTA_RANKS: readonly LkartaRank[] = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

export const LKARTA_SUIT_INFO: Record<
  LkartaSuit,
  { label: string; darija: string; color: string }
> = {
  oros: { label: 'Coins', darija: 'Dheb', color: '#E5A93B' },
  copas: { label: 'Cups', darija: 'Kass', color: '#E05252' },
  espadas: { label: 'Swords', darija: 'Sif', color: '#5BA4CF' },
  bastos: { label: 'Clubs', darija: 'Ghorza', color: '#4CAF7A' },
};

export interface LkartaEngineState {
  hands: LkartaCard[][];
  drawPile: LkartaCard[];
  discardPile: LkartaCard[];
  activeSuit: LkartaSuit;
  turnSeat: number;
  pendingDrawTwo: number;
  pendingDrawnCardId: string | null;
  winnerSeat: number | null;
  lastAction: string;
}

export function createLkartaDeck(): LkartaCard[] {
  const cards: LkartaCard[] = [];
  let seq = 0;
  for (const suit of LKARTA_SUITS) {
    for (const rank of LKARTA_RANKS) {
      cards.push({ id: `lk-${seq++}`, suit, rank });
    }
  }
  return shuffleArray(cards);
}

export function initLkartaGame(playerCount: number, startingSeat = 0): LkartaEngineState {
  const deck = createLkartaDeck();
  const dealCount = playerCount >= 4 ? 4 : 5;
  const hands: LkartaCard[][] = Array.from({ length: playerCount }, () => []);
  for (let r = 0; r < dealCount; r++) {
    for (let s = 0; s < playerCount; s++) {
      const c = deck.pop();
      if (c) hands[s].push(c);
    }
  }

  let starterIdx = deck.findIndex((c) => c.rank !== 1 && c.rank !== 2 && c.rank !== 7);
  if (starterIdx === -1) starterIdx = 0;
  const [starter] = deck.splice(starterIdx, 1);

  return {
    hands,
    drawPile: deck,
    discardPile: [starter],
    activeSuit: starter.suit,
    turnSeat: startingSeat % playerCount,
    pendingDrawTwo: 0,
    pendingDrawnCardId: null,
    winnerSeat: null,
    lastAction: 'Hez 2 started — match suit or number',
  };
}

function drawLkartaCards(state: LkartaEngineState, count: number): LkartaCard[] {
  const drawn: LkartaCard[] = [];
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length <= 1) break;
      const top = state.discardPile.pop()!;
      state.drawPile = shuffleArray(state.discardPile);
      state.discardPile = [top];
    }
    const c = state.drawPile.pop();
    if (c) drawn.push(c);
  }
  return drawn;
}

export function canPlayLkartaCard(
  card: LkartaCard,
  topCard: LkartaCard,
  activeSuit: LkartaSuit,
  pendingDrawTwo: number
): boolean {
  // When a Hez 2 penalty is active, only another 2 can stack on top
  if (pendingDrawTwo > 0) {
    return card.rank === 2;
  }
  // 7 (Badel) is wild and can be played on anything
  if (card.rank === 7) return true;
  if (card.suit === activeSuit) return true;
  if (card.rank === topCard.rank) return true;
  return false;
}

export function applyLkartaPlay(
  state: LkartaEngineState,
  seat: number,
  cardId: string,
  chosenSuit: LkartaSuit | undefined,
  playerNames: string[]
): boolean {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return false;
  const hand = state.hands[seat];
  const idx = hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return false;
  if (state.pendingDrawnCardId && state.pendingDrawnCardId !== cardId) return false;

  const card = hand[idx];
  const topCard = state.discardPile[state.discardPile.length - 1];
  if (!canPlayLkartaCard(card, topCard, state.activeSuit, state.pendingDrawTwo)) {
    return false;
  }

  hand.splice(idx, 1);
  state.discardPile.push(card);
  state.pendingDrawnCardId = null;

  const name = playerNames[seat] || `P${seat + 1}`;
  const count = state.hands.length;
  const nextSeat = (seat + 1) % count;

  if (card.rank === 7 && chosenSuit && LKARTA_SUITS.includes(chosenSuit)) {
    state.activeSuit = chosenSuit;
  } else {
    state.activeSuit = card.suit;
  }

  if (hand.length === 0) {
    state.pendingDrawTwo = 0;
    state.winnerSeat = seat;
    state.lastAction = `${name} finished all cards and won!`;
    return true;
  }

  if (card.rank === 2) {
    state.pendingDrawTwo += 2;
    state.turnSeat = nextSeat;
    state.lastAction = `${name} played Hez 2! Next player takes +${state.pendingDrawTwo} or stacks a 2`;
  } else if (card.rank === 1) {
    const skippedName = playerNames[nextSeat] || `P${nextSeat + 1}`;
    if (count === 2) {
      state.turnSeat = seat;
      state.lastAction = `${name} played 1 (As) — plays again`;
    } else {
      state.turnSeat = (seat + 2) % count;
      state.lastAction = `${name} played 1 (As) — skipped ${skippedName}`;
    }
  } else if (card.rank === 7) {
    const info = LKARTA_SUIT_INFO[state.activeSuit];
    state.turnSeat = nextSeat;
    state.lastAction = `${name} played 7 (Badel) → ${info.darija}`;
  } else {
    const info = LKARTA_SUIT_INFO[card.suit];
    state.turnSeat = nextSeat;
    state.lastAction = `${name} played ${card.rank} ${info.darija}`;
  }
  return true;
}

export function applyLkartaDraw(
  state: LkartaEngineState,
  seat: number,
  playerNames: string[]
): boolean {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return false;
  if (state.pendingDrawnCardId) return false;

  const name = playerNames[seat] || `P${seat + 1}`;
  const count = state.hands.length;

  // If forced Hez 2 draw penalty is active, take all accumulated cards and end turn
  if (state.pendingDrawTwo > 0) {
    const amount = state.pendingDrawTwo;
    const drawn = drawLkartaCards(state, amount);
    state.hands[seat].push(...drawn);
    state.pendingDrawTwo = 0;
    state.turnSeat = (seat + 1) % count;
    state.lastAction = `${name} drew ${drawn.length} cards (Hez 2)`;
    return true;
  }

  const [card] = drawLkartaCards(state, 1);
  if (!card) {
    state.turnSeat = (seat + 1) % count;
    state.lastAction = `${name} passed (deck empty)`;
    return true;
  }

  state.hands[seat].push(card);
  const topCard = state.discardPile[state.discardPile.length - 1];
  if (canPlayLkartaCard(card, topCard, state.activeSuit, 0)) {
    state.pendingDrawnCardId = card.id;
    state.lastAction = `${name} drew a playable card`;
  } else {
    state.turnSeat = (seat + 1) % count;
    state.lastAction = `${name} drew 1 card`;
  }
  return true;
}

export function applyLkartaPass(
  state: LkartaEngineState,
  seat: number,
  playerNames: string[]
): boolean {
  if (state.winnerSeat !== null || state.turnSeat !== seat) return false;
  if (!state.pendingDrawnCardId) return false;
  state.pendingDrawnCardId = null;
  state.turnSeat = (seat + 1) % state.hands.length;
  state.lastAction = `${playerNames[seat] || `P${seat + 1}`} kept drawn card`;
  return true;
}

export function toLkartaView(state: LkartaEngineState, seat: number): LkartaViewState {
  return {
    turnSeat: state.turnSeat,
    activeSuit: state.activeSuit,
    topCard: state.discardPile[state.discardPile.length - 1],
    drawCount: state.drawPile.length,
    pendingDrawTwo: state.pendingDrawTwo,
    pendingDrawnCardId: state.turnSeat === seat ? state.pendingDrawnCardId : null,
    winnerSeat: state.winnerSeat,
    lastAction: state.lastAction,
    yourHand: seat >= 0 && state.hands[seat] ? [...state.hands[seat]] : [],
  };
}

export function chooseLkartaBotAction(
  state: LkartaEngineState,
  seat: number
):
  | { kind: 'lkarta:play'; cardId: string; chosenSuit?: LkartaSuit }
  | { kind: 'lkarta:draw' }
  | { kind: 'lkarta:pass' } {
  const hand = state.hands[seat];
  const topCard = state.discardPile[state.discardPile.length - 1];

  const playable = state.pendingDrawnCardId
    ? hand.filter(
        (c) =>
          c.id === state.pendingDrawnCardId &&
          canPlayLkartaCard(c, topCard, state.activeSuit, state.pendingDrawTwo)
      )
    : hand.filter((c) => canPlayLkartaCard(c, topCard, state.activeSuit, state.pendingDrawTwo));

  if (playable.length === 0) {
    return state.pendingDrawnCardId ? { kind: 'lkarta:pass' } : { kind: 'lkarta:draw' };
  }

  playable.sort((a, b) => {
    const score = (c: LkartaCard) => {
      if (c.rank === 2) return 4;
      if (c.rank === 1) return 3;
      if (c.rank === 7) return 1;
      return 2;
    };
    return score(b) - score(a);
  });

  const pick = playable[0];
  let chosenSuit: LkartaSuit | undefined;
  if (pick.rank === 7) {
    const counts: Record<LkartaSuit, number> = { oros: 0, copas: 0, espadas: 0, bastos: 0 };
    for (const c of hand) counts[c.suit]++;
    chosenSuit = LKARTA_SUITS.reduce((best, s) => (counts[s] > counts[best] ? s : best), 'oros');
  }

  return { kind: 'lkarta:play', cardId: pick.id, chosenSuit };
}
