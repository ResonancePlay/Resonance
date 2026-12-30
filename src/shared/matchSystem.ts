import type { GameType, LkartaCard, DominoTile, UnoCard } from './protocol.ts';

export const WinConditionType = {
  SINGLE_ROUND: 'SINGLE_ROUND',
  SCORE_TARGET: 'SCORE_TARGET',
  LOSS_CAP: 'LOSS_CAP',
} as const;
export type WinConditionType = (typeof WinConditionType)[keyof typeof WinConditionType];

export const LossAction = {
  ELIMINATE_PLAYER: 'ELIMINATE_PLAYER',
  END_MATCH: 'END_MATCH',
} as const;
export type LossAction = (typeof LossAction)[keyof typeof LossAction];

export const DisconnectPolicy = {
  BOT_REPLACE: 'BOT_REPLACE',
  FORFEIT: 'FORFEIT',
} as const;
export type DisconnectPolicy = (typeof DisconnectPolicy)[keyof typeof DisconnectPolicy];

export interface RoomMatchConfig {
  gameId: GameType;
  matchMode: WinConditionType;
  targetScore?: number;
  allowedTargetScores?: number[];
  maxLosses?: number;
  allowedMaxLosses?: number[];
  lossAction?: LossAction;
  /** Reaching or exceeding targetScore wins immediately (>=). */
  overshootRule: 'WIN_GTE';
  /** Tie at targetScore/maxLosses resolves by highest score/lowest strikes, then sudden-death round. */
  tieBreakerRule: 'HIGHEST_OR_SUDDEN_DEATH';
  disconnectPolicy: DisconnectPolicy;
}

export interface MatchScoreboardEntry {
  seatIndex: number;
  score: number;
  lossCount: number;
  roundsWon: number;
  eliminated: boolean;
  lastRoundDelta: number;
  lastRoundResult: 'win' | 'loss' | 'draw' | 'eliminated' | null;
}

export type MatchPhase = 'ACTIVE' | 'ROUND_END' | 'TIE_BREAKER' | 'MATCH_END';

export interface MatchState {
  config: RoomMatchConfig;
  roundNumber: number;
  phase: MatchPhase;
  scoreboard: MatchScoreboardEntry[];
  /** Room seat indices currently competing in the match (not eliminated). */
  activeSeats: number[];
  /** Subset of active seats competing if in a sudden-death tie-breaker round. */
  tieBreakerSeats: number[];
  /** Seat mapping for the current round's engine index (0..k-1 -> room seatIndex). */
  roundSeatMap: number[];
  lastRoundWinnerSeat: number | 'DRAW' | null;
  lastRoundPointsAwarded: number;
  lastRoundReason: string;
  eliminatedSeats: number[];
  winnerSeat: number | 'DRAW' | null;
}

export interface RoundResolution {
  winnerSeat: number | 'DRAW';
  roundPointsBySeat: Record<number, number>;
  pointsAwarded: number;
  losingSeats: number[];
  reason: string;
}

export interface GameMatchDefaults {
  defaultMode: WinConditionType;
  allowedModes: WinConditionType[];
  allowedTargetScores: number[];
  defaultTargetScore: number;
  allowedMaxLosses: number[];
  defaultMaxLosses: number;
  defaultLossAction: LossAction;
  supportsElimination: boolean;
}

export function getGameMatchDefaults(gameId: GameType): GameMatchDefaults {
  switch (gameId) {
    case 'domino':
      return {
        defaultMode: WinConditionType.SCORE_TARGET,
        allowedModes: [
          WinConditionType.SCORE_TARGET,
          WinConditionType.LOSS_CAP,
          WinConditionType.SINGLE_ROUND,
        ],
        allowedTargetScores: [50, 100, 200, 500],
        defaultTargetScore: 100,
        allowedMaxLosses: [3, 6, 9],
        defaultMaxLosses: 3,
        defaultLossAction: LossAction.ELIMINATE_PLAYER,
        supportsElimination: true,
      };
    case 'uno':
      return {
        defaultMode: WinConditionType.LOSS_CAP,
        allowedModes: [
          WinConditionType.LOSS_CAP,
          WinConditionType.SCORE_TARGET,
          WinConditionType.SINGLE_ROUND,
        ],
        allowedTargetScores: [50, 100, 200, 500],
        defaultTargetScore: 200,
        allowedMaxLosses: [3, 6, 9],
        defaultMaxLosses: 3,
        defaultLossAction: LossAction.ELIMINATE_PLAYER,
        supportsElimination: true,
      };
    case 'lkarta':
      return {
        defaultMode: WinConditionType.SCORE_TARGET,
        allowedModes: [
          WinConditionType.SCORE_TARGET,
          WinConditionType.LOSS_CAP,
          WinConditionType.SINGLE_ROUND,
        ],
        allowedTargetScores: [50, 100, 200, 500],
        defaultTargetScore: 100,
        allowedMaxLosses: [3, 6, 9],
        defaultMaxLosses: 3,
        defaultLossAction: LossAction.ELIMINATE_PLAYER,
        supportsElimination: true,
      };
    case 'xo':
    case 'animals':
      return {
        defaultMode: WinConditionType.SCORE_TARGET,
        allowedModes: [
          WinConditionType.SCORE_TARGET,
          WinConditionType.LOSS_CAP,
          WinConditionType.SINGLE_ROUND,
        ],
        allowedTargetScores: [3, 5, 10],
        defaultTargetScore: 3,
        allowedMaxLosses: [3, 6, 9],
        defaultMaxLosses: 3,
        defaultLossAction: LossAction.END_MATCH,
        supportsElimination: false,
      };
    case 'goalball':
    case 'tennis':
    case 'truthwheel':
    default:
      return {
        defaultMode: WinConditionType.SINGLE_ROUND,
        allowedModes: [
          WinConditionType.SINGLE_ROUND,
          WinConditionType.SCORE_TARGET,
          WinConditionType.LOSS_CAP,
        ],
        allowedTargetScores: [2, 3, 5],
        defaultTargetScore: 3,
        allowedMaxLosses: [3, 6, 9],
        defaultMaxLosses: 3,
        defaultLossAction:
          gameId === 'truthwheel' ? LossAction.ELIMINATE_PLAYER : LossAction.END_MATCH,
        supportsElimination: gameId === 'truthwheel',
      };
  }
}

export function normalizeMatchConfig(
  gameId: GameType,
  raw?: Partial<RoomMatchConfig> | null
): RoomMatchConfig {
  const defaults = getGameMatchDefaults(gameId);
  const rawMode = raw?.matchMode;
  const matchMode =
    rawMode && defaults.allowedModes.includes(rawMode)
      ? rawMode
      : defaults.defaultMode;

  const requestedTarget = Number(raw?.targetScore);
  const targetScore = defaults.allowedTargetScores.includes(requestedTarget)
    ? requestedTarget
    : defaults.defaultTargetScore;

  const requestedMaxLosses = Number(raw?.maxLosses);
  const maxLosses = defaults.allowedMaxLosses.includes(requestedMaxLosses)
    ? requestedMaxLosses
    : defaults.defaultMaxLosses;

  let lossAction = defaults.defaultLossAction;
  if (raw?.lossAction === LossAction.ELIMINATE_PLAYER || raw?.lossAction === LossAction.END_MATCH) {
    lossAction =
      !defaults.supportsElimination && raw.lossAction === LossAction.ELIMINATE_PLAYER
        ? LossAction.END_MATCH
        : raw.lossAction;
  }

  const disconnectPolicy =
    raw?.disconnectPolicy === DisconnectPolicy.FORFEIT
      ? DisconnectPolicy.FORFEIT
      : DisconnectPolicy.BOT_REPLACE;

  return {
    gameId,
    matchMode,
    targetScore,
    allowedTargetScores: [...defaults.allowedTargetScores],
    maxLosses,
    allowedMaxLosses: [...defaults.allowedMaxLosses],
    lossAction,
    overshootRule: 'WIN_GTE',
    tieBreakerRule: 'HIGHEST_OR_SUDDEN_DEATH',
    disconnectPolicy,
  };
}

export function createMatchState(config: RoomMatchConfig, playerCount: number): MatchState {
  const count = Math.max(2, playerCount);
  const activeSeats = Array.from({ length: count }, (_, i) => i);
  return {
    config,
    roundNumber: 1,
    phase: 'ACTIVE',
    scoreboard: activeSeats.map((seatIndex) => ({
      seatIndex,
      score: 0,
      lossCount: 0,
      roundsWon: 0,
      eliminated: false,
      lastRoundDelta: 0,
      lastRoundResult: null,
    })),
    activeSeats,
    tieBreakerSeats: [],
    roundSeatMap: [...activeSeats],
    lastRoundWinnerSeat: null,
    lastRoundPointsAwarded: 0,
    lastRoundReason: '',
    eliminatedSeats: [],
    winnerSeat: null,
  };
}

export function cloneMatchState(state: MatchState): MatchState {
  return {
    ...state,
    config: {
      ...state.config,
      allowedTargetScores: state.config.allowedTargetScores
        ? [...state.config.allowedTargetScores]
        : undefined,
      allowedMaxLosses: state.config.allowedMaxLosses
        ? [...state.config.allowedMaxLosses]
        : undefined,
    },
    scoreboard: state.scoreboard.map((e) => ({ ...e })),
    activeSeats: [...state.activeSeats],
    tieBreakerSeats: [...state.tieBreakerSeats],
    roundSeatMap: [...state.roundSeatMap],
    eliminatedSeats: [...state.eliminatedSeats],
  };
}

export function getDominoHandPoints(hand: DominoTile[]): number {
  return hand.reduce((sum, t) => sum + t.left + t.right, 0);
}

export function getUnoCardPoints(card: UnoCard): number {
  if (card.value === 'wild' || card.value === 'wild4') return 50;
  if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2') return 20;
  const num = Number(card.value);
  return Number.isFinite(num) ? num : 0;
}

export function getUnoHandPoints(hand: UnoCard[]): number {
  return hand.reduce((sum, c) => sum + getUnoCardPoints(c), 0);
}

export function getLkartaCardPoints(card: LkartaCard): number {
  if (card.rank === 1) return 11;
  if (card.rank === 2) return 20;
  if (card.rank === 7) return 15;
  if (card.rank === 10 || card.rank === 11 || card.rank === 12) return 10;
  return card.rank;
}

export function getLkartaHandPoints(hand: LkartaCard[]): number {
  return hand.reduce((sum, c) => sum + getLkartaCardPoints(c), 0);
}

export interface RoundOutcomeInput {
  gameType: GameType;
  /** Winner in room seat index space (already mapped via roundSeatMap), or 'DRAW'. */
  winnerSeat: number | 'DRAW';
  /** Room seat indices that participated in this round. */
  participatingSeats: number[];
  /** Optional remaining hand point totals keyed by ROOM seat index. */
  handPointsBySeat?: Record<number, number>;
  /** Optional human-readable round detail. */
  reason?: string;
}

/**
 * Decoupled RoundResolver: converts any single hand/round outcome into normalized
 * points deltas and losing seats for MatchResolver.
 */
export function resolveRoundOutcome(input: RoundOutcomeInput): RoundResolution {
  const { winnerSeat, participatingSeats, handPointsBySeat, gameType } = input;
  const roundPointsBySeat: Record<number, number> = {};
  for (const s of participatingSeats) {
    roundPointsBySeat[s] = 0;
  }

  if (winnerSeat === 'DRAW') {
    return {
      winnerSeat: 'DRAW',
      roundPointsBySeat,
      pointsAwarded: 0,
      losingSeats: [],
      reason: input.reason || 'Round ended in a draw',
    };
  }

  const losingSeats = participatingSeats.filter((s) => s !== winnerSeat);
  let pointsAwarded = 1;

  if (
    handPointsBySeat &&
    (gameType === 'domino' || gameType === 'uno' || gameType === 'lkarta')
  ) {
    const oppSum = losingSeats.reduce(
      (sum, s) => sum + Math.max(0, Math.round(handPointsBySeat[s] || 0)),
      0
    );
    pointsAwarded = oppSum > 0 ? oppSum : 1;
  }

  roundPointsBySeat[winnerSeat] = pointsAwarded;
  const reason =
    input.reason ||
    (gameType === 'domino' || gameType === 'uno' || gameType === 'lkarta'
      ? `Won round (+${pointsAwarded} pts from opponents' hands)`
      : 'Won round (+1 pt)');

  return {
    winnerSeat,
    roundPointsBySeat,
    pointsAwarded,
    losingSeats,
    reason,
  };
}

/**
 * Decoupled MatchResolver: applies a resolved round to cumulative MatchState,
 * evaluating SCORE_TARGET (>= overshoot), LOSS_CAP (ELIMINATE_PLAYER | END_MATCH),
 * SINGLE_ROUND, and sudden-death tie-breakers.
 */
export function applyMatchResolution(
  current: MatchState,
  round: RoundResolution,
  seatNames?: string[]
): MatchState {
  const next = cloneMatchState(current);
  const { config } = next;
  const nameOf = (seat: number) => seatNames?.[seat] || `Player ${seat + 1}`;
  const participating =
    next.roundSeatMap.length >= 2 ? [...next.roundSeatMap] : [...next.activeSeats];

  next.lastRoundWinnerSeat = round.winnerSeat;
  next.lastRoundPointsAwarded = round.pointsAwarded;
  next.lastRoundReason = round.reason;

  // Reset per-round deltas
  for (const entry of next.scoreboard) {
    entry.lastRoundDelta = 0;
    entry.lastRoundResult = null;
  }

  // Update cumulative scoreboard
  if (round.winnerSeat === 'DRAW') {
    for (const s of participating) {
      const entry = next.scoreboard[s];
      if (entry) entry.lastRoundResult = 'draw';
    }
  } else {
    const winnerEntry = next.scoreboard[round.winnerSeat];
    if (winnerEntry) {
      winnerEntry.roundsWon += 1;
      winnerEntry.score += round.pointsAwarded;
      winnerEntry.lastRoundDelta = round.pointsAwarded;
      winnerEntry.lastRoundResult = 'win';
    }
    for (const ls of round.losingSeats) {
      const loserEntry = next.scoreboard[ls];
      if (!loserEntry) continue;
      loserEntry.lossCount += 1;
      loserEntry.lastRoundResult = 'loss';
    }
  }

  // 1. SINGLE_ROUND (legacy sudden death)
  if (config.matchMode === WinConditionType.SINGLE_ROUND) {
    next.phase = 'MATCH_END';
    next.winnerSeat = round.winnerSeat;
    next.tieBreakerSeats = [];
    return next;
  }

  // 2. SCORE_TARGET (cumulative points >= targetScore)
  if (config.matchMode === WinConditionType.SCORE_TARGET) {
    const target = config.targetScore ?? 100;

    // If finishing a sudden-death tie-breaker round, decisive winner takes the match!
    if (next.phase === 'TIE_BREAKER') {
      if (round.winnerSeat !== 'DRAW') {
        next.phase = 'MATCH_END';
        next.winnerSeat = round.winnerSeat;
        next.tieBreakerSeats = [];
        next.lastRoundReason = `${nameOf(round.winnerSeat)} won the sudden-death tie-breaker!`;
      } else {
        // Replay tie-breaker on draw
        next.phase = 'TIE_BREAKER';
        next.lastRoundReason = 'Tie-breaker ended in a draw — replay sudden death!';
      }
      return next;
    }

    const qualifiers = next.activeSeats
      .map((seat) => next.scoreboard[seat])
      .filter((e) => e && !e.eliminated && e.score >= target);

    if (qualifiers.length === 1) {
      next.phase = 'MATCH_END';
      next.winnerSeat = qualifiers[0].seatIndex;
      next.tieBreakerSeats = [];
      next.lastRoundReason = `${nameOf(qualifiers[0].seatIndex)} reached ${qualifiers[0].score} / ${target} points!`;
      return next;
    }

    if (qualifiers.length > 1) {
      const maxScore = Math.max(...qualifiers.map((q) => q.score));
      const topTied = qualifiers.filter((q) => q.score === maxScore);
      if (topTied.length === 1) {
        next.phase = 'MATCH_END';
        next.winnerSeat = topTied[0].seatIndex;
        next.tieBreakerSeats = [];
        next.lastRoundReason = `${nameOf(topTied[0].seatIndex)} wins tie-breaker with ${maxScore} / ${target} points!`;
      } else {
        next.phase = 'TIE_BREAKER';
        next.tieBreakerSeats = topTied.map((q) => q.seatIndex);
        next.winnerSeat = null;
        next.lastRoundReason = `Tie at ${maxScore} points — sudden-death tie-breaker round!`;
      }
      return next;
    }

    next.phase = 'ROUND_END';
    next.winnerSeat = null;
    next.tieBreakerSeats = [];
    return next;
  }

  // 3. LOSS_CAP (strikes >= maxLosses)
  const maxLosses = config.maxLosses ?? 3;
  const lossAction = config.lossAction ?? LossAction.ELIMINATE_PLAYER;

  if (next.phase === 'TIE_BREAKER') {
    if (round.winnerSeat !== 'DRAW') {
      next.phase = 'MATCH_END';
      next.winnerSeat = round.winnerSeat;
      next.tieBreakerSeats = [];
      next.lastRoundReason = `${nameOf(round.winnerSeat)} won the sudden-death tie-breaker!`;
    } else {
      next.phase = 'TIE_BREAKER';
      next.lastRoundReason = 'Tie-breaker ended in a draw — replay sudden death!';
    }
    return next;
  }

  const newlyStruckOut = next.activeSeats.filter((seat) => {
    const entry = next.scoreboard[seat];
    return entry && !entry.eliminated && entry.lossCount >= maxLosses;
  });

  if (lossAction === LossAction.END_MATCH) {
    if (newlyStruckOut.length > 0) {
      const candidates = next.activeSeats.map((s) => next.scoreboard[s]).filter(Boolean);
      const minLoss = Math.min(...candidates.map((c) => c.lossCount));
      const lowestLoss = candidates.filter((c) => c.lossCount === minLoss);
      if (lowestLoss.length === 1) {
        next.phase = 'MATCH_END';
        next.winnerSeat = lowestLoss[0].seatIndex;
        next.tieBreakerSeats = [];
        next.lastRoundReason = `${nameOf(newlyStruckOut[0])} hit ${maxLosses} strikes — ${nameOf(lowestLoss[0].seatIndex)} wins!`;
        return next;
      }
      // Break tie by highest roundsWon then score
      const bestScore = Math.max(...lowestLoss.map((c) => c.roundsWon * 1000 + c.score));
      const top = lowestLoss.filter((c) => c.roundsWon * 1000 + c.score === bestScore);
      if (top.length === 1) {
        next.phase = 'MATCH_END';
        next.winnerSeat = top[0].seatIndex;
        next.tieBreakerSeats = [];
        return next;
      }
      next.phase = 'TIE_BREAKER';
      next.tieBreakerSeats = top.map((c) => c.seatIndex);
      next.winnerSeat = null;
      next.lastRoundReason = `Multiple players struck out — sudden-death tie-breaker!`;
      return next;
    }

    next.phase = 'ROUND_END';
    next.winnerSeat = null;
    return next;
  }

  // ELIMINATE_PLAYER mode
  for (const seat of newlyStruckOut) {
    const entry = next.scoreboard[seat];
    if (!entry) continue;
    entry.eliminated = true;
    entry.lastRoundResult = 'eliminated';
    if (!next.eliminatedSeats.includes(seat)) {
      next.eliminatedSeats.push(seat);
    }
  }

  const remaining = next.activeSeats.filter((s) => !next.scoreboard[s]?.eliminated);

  if (remaining.length === 1) {
    next.activeSeats = remaining;
    next.phase = 'MATCH_END';
    next.winnerSeat = remaining[0];
    next.tieBreakerSeats = [];
    next.lastRoundReason = `${nameOf(remaining[0])} is the last player standing!`;
    return next;
  }

  if (remaining.length === 0) {
    // Simultaneous strike-out edge case — resolve among newlyStruckOut
    const candidates = newlyStruckOut.map((s) => next.scoreboard[s]).filter(Boolean);
    const bestScore = Math.max(...candidates.map((c) => c.roundsWon * 1000 + c.score));
    const top = candidates.filter((c) => c.roundsWon * 1000 + c.score === bestScore);
    if (top.length === 1) {
      next.activeSeats = [top[0].seatIndex];
      top[0].eliminated = false;
      next.eliminatedSeats = next.eliminatedSeats.filter((s) => s !== top[0].seatIndex);
      next.phase = 'MATCH_END';
      next.winnerSeat = top[0].seatIndex;
      next.tieBreakerSeats = [];
      return next;
    }
    for (const c of top) {
      c.eliminated = false;
      next.eliminatedSeats = next.eliminatedSeats.filter((s) => s !== c.seatIndex);
    }
    next.activeSeats = top.map((c) => c.seatIndex);
    next.tieBreakerSeats = top.map((c) => c.seatIndex);
    next.phase = 'TIE_BREAKER';
    next.winnerSeat = null;
    next.lastRoundReason = 'Simultaneous strike-out — sudden-death tie-breaker!';
    return next;
  }

  next.activeSeats = remaining;
  next.phase = 'ROUND_END';
  next.winnerSeat = null;
  if (newlyStruckOut.length > 0) {
    next.lastRoundReason = `${newlyStruckOut.map(nameOf).join(', ')} eliminated (${maxLosses} strikes)!`;
  }
  return next;
}

/**
 * Prepares MatchState for the next round / sudden-death tie-breaker.
 */
export function advanceToNextRound(current: MatchState): MatchState {
  const next = cloneMatchState(current);
  next.roundNumber += 1;
  if (next.phase === 'TIE_BREAKER' && next.tieBreakerSeats.length >= 2) {
    next.roundSeatMap = [...next.tieBreakerSeats];
  } else {
    next.phase = 'ACTIVE';
    next.roundSeatMap = [...next.activeSeats];
  }
  return next;
}

/**
 * Handles mid-match disconnect forfeit when disconnectPolicy === FORFEIT.
 */
export function applyMatchForfeitDisconnect(
  current: MatchState,
  seatIndex: number,
  seatName?: string
): MatchState {
  const next = cloneMatchState(current);
  const entry = next.scoreboard[seatIndex];
  if (!entry || entry.eliminated) return next;
  entry.eliminated = true;
  entry.lastRoundResult = 'eliminated';
  if (!next.eliminatedSeats.includes(seatIndex)) {
    next.eliminatedSeats.push(seatIndex);
  }
  next.activeSeats = next.activeSeats.filter((s) => s !== seatIndex);
  next.tieBreakerSeats = next.tieBreakerSeats.filter((s) => s !== seatIndex);
  next.roundSeatMap = next.roundSeatMap.filter((s) => s !== seatIndex);
  next.lastRoundReason = `${seatName || `Player ${seatIndex + 1}`} forfeited (disconnected).`;

  if (next.activeSeats.length === 1) {
    next.phase = 'MATCH_END';
    next.winnerSeat = next.activeSeats[0];
  }
  return next;
}

export function getNextRoundStarterIndex(match: MatchState): number {
  const map = match.roundSeatMap;
  if (map.length === 0) return 0;
  return (match.roundNumber - 1) % map.length;
}
