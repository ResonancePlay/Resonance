import type { AppLocale } from '../protocol.ts';

export type GoalballPhase = 'ready' | 'serving' | 'playing' | 'goal-pause' | 'paused' | 'finished';
export type GoalballDirection = 'up' | 'down' | 'left' | 'right';
/** Viewer- or world-space horizontal lane: -1 = Left, 0 = Center, 1 = Right */
export type GoalballLane = -1 | 0 | 1;
/** Depth along own crease: 0 = Back (goal line), 1 = Middle crease, 2 = Forward */
export type GoalballDepth = 0 | 1 | 2;

/**
 * Explicit throw target relative to the OPPONENT'S perspective (clarified coordinate mapping):
 * - 'opp-right' (Swipe Up): Lands in the opponent's RIGHT lane (pan +0.90 on opponent's headset;
 *   mirrored to viewer-relative LEFT / -0.90 on the thrower's facing-court view).
 * - 'opp-left'  (Swipe Down): Lands in the opponent's LEFT lane (pan -0.90 on opponent's headset;
 *   mirrored to viewer-relative RIGHT / +0.90 on the thrower's facing-court view).
 * - 'center'    (Swipe Left): Lands in the CENTER lane (pan 0.0 for both players).
 */
export type GoalballThrowTarget = 'opp-right' | 'opp-left' | 'center';

/**
 * Explicit gesture & possession state machine (as-const for Node.js 22 native TS execution):
 *   IDLE -> DEFENDING (sustained hold/drag in lane)
 *        -> BLOCK_BUFFER_POSSESSION (180ms micro-pause enabling optional manual throw; NEVER auto-throws)
 *        -> THROW_RELEASE (directional swipe)
 *        -> BALL_IN_FLIGHT / COOLDOWN
 */
export const GoalballGestureState = {
  IDLE: 'IDLE',
  DEFENDING: 'DEFENDING',
  BLOCK_BUFFER_POSSESSION: 'BLOCK_BUFFER_POSSESSION',
  THROW_RELEASE: 'THROW_RELEASE',
  BALL_IN_FLIGHT: 'BALL_IN_FLIGHT',
  COOLDOWN: 'COOLDOWN',
} as const;
export type GoalballGestureState =
  (typeof GoalballGestureState)[keyof typeof GoalballGestureState];

export type GoalballEventKind =
  | 'serve'
  | 'move'
  | 'defend-lane'
  | 'block-success'
  | 'throw-ready'
  | 'throw'
  | 'block-miss'
  | 'goal'
  | 'win'
  | 'pause'
  | 'resume'
  | 'restart';

export interface GoalballAudioEvent {
  id: number;
  kind: GoalballEventKind;
  seat?: number;
  direction?: GoalballDirection;
  /** Viewer-relative lane index (-1 Left, 0 Center, 1 Right) at time of event */
  lane?: GoalballLane;
  throwTarget?: GoalballThrowTarget;
  /** Explicit stereo pan in [-1, 1] (-0.90 Left, 0.0 Center, +0.90 Right) */
  pan?: number;
  reason?: 'early' | 'wrong-lane' | 'none';
  speedMultiplier?: number;
  scorerSeat?: number;
  score?: [number, number];
  timestamp: number;
}

export interface GoalballPlayerState {
  lane: GoalballLane;
  depth: GoalballDepth;
  /** True while the player actively holds/drags a defensive stance in `lane`. */
  defending: boolean;
  /** Authoritative gesture state for low-latency audio/haptic/UI sync. */
  gestureState: GoalballGestureState;
  diveTimer: number; // brief active dive visual/block extension window
  cooldownTimer: number; // brief post-miss or post-throw recovery
  throwReleaseTimer: number; // brief visual follow-through after releasing a throw
  lastMoveDir: GoalballDirection | null;
}

export interface GoalballEngineState {
  phase: GoalballPhase;
  targetScore: number;
  scores: [number, number];
  ballX: number; // -1 (seat 0 left) to +1 (seat 0 right)
  ballY: number; // 0 (seat 0 goal line) to 1 (seat 1 goal line)
  ballVx: number;
  ballVy: number;
  /** Intended target lane in world coordinates for audio/trajectory clarity */
  ballTargetLane: GoalballLane;
  baseSpeed: number;
  currentSpeed: number;
  rallyBlocks: number;
  servingSeat: number;
  phaseTimer: number; // countdown for serving / goal-pause
  /** Seat currently holding possession after a block (null while ball is in flight or paused). */
  possessionSeat: 0 | 1 | null;
  /** Brief post-block micro-pause window (~180 ms) before throwReady unlocks (never auto-throws!). */
  blockBufferTimer: number;
  /** True once the post-block micro-pause ends and the player has full manual throw control. */
  throwReady: boolean;
  /** Optional buffered swipe fired during the 180 ms micro-pause so rapid players never drop input. */
  pendingThrowTarget: GoalballThrowTarget | null;
  /** Timestamp when current possession started (for UI/analytics without forcing auto-throw). */
  possessionStartedAt: number;
  /** Bot wait timer before throwing manually after a block (human players NEVER auto-throw). */
  botThrowTimer: number;
  players: [GoalballPlayerState, GoalballPlayerState];
  winnerSeat: number | null;
  lastScorerSeat: number | null;
  lastAction: string;
  eventSeq: number;
  lastEvent: GoalballAudioEvent | null;
  botCooldown: number;
  botTargetLane: GoalballLane;
  botTargetDepth: GoalballDepth;
  botDecidedForApproach: boolean;
  updatedAt: number;
}

export interface GoalballViewState {
  phase: GoalballPhase;
  targetScore: number;
  scores: [number, number];
  /** Viewer-relative ball coordinates: x in [-1, 1], y=0 is viewer's goal, y=1 is opponent's goal */
  ballX: number;
  ballY: number;
  ballVx: number;
  ballVy: number;
  /** Viewer-relative target lane for distinct audio timbre blending */
  ballTargetLane: GoalballLane;
  speedMultiplier: number;
  rallyBlocks: number;
  yourLane: GoalballLane;
  yourDepth: GoalballDepth;
  yourDefending: boolean;
  yourGestureState: GoalballGestureState;
  opponentLane: GoalballLane;
  opponentDepth: GoalballDepth;
  yourDiveActive: boolean;
  yourCooldownActive: boolean;
  /** True when the viewer holds the ball after a block (optional manual throw enabled). */
  youHavePossession: boolean;
  /** True when the opponent holds the ball after a block. */
  opponentHasPossession: boolean;
  /** True during the brief post-block micro-pause (~180 ms). */
  inBlockBuffer: boolean;
  /** True once throw is armed (remains true until the player swipes to throw; never auto-throws). */
  canThrow: boolean;
  servingSeat: number;
  winnerSeat: number | null;
  lastScorerSeat: number | null;
  lastAction: string;
  lastEvent: GoalballAudioEvent | null;
  updatedAt: number;
}

export const GOALBALL_TARGET_SCORE = 5;
export const GOALBALL_BASE_SPEED = 0.26; // court-lengths / second (~3.2s travel across elongated court)
export const GOALBALL_SPEED_STEP = 0.042;
export const GOALBALL_MAX_SPEED = 0.88;
export const GOALBALL_SERVE_DELAY = 1.4;
export const GOALBALL_GOAL_PAUSE = 2.0;
/** Brief post-block micro-pause enabling optional manual throw (180 ms, within 100–250 ms spec). */
export const GOALBALL_BLOCK_BUFFER_SEC = 0.18;
/** Follow-through display window after a throw is released. */
export const GOALBALL_THROW_RELEASE_SEC = 0.22;

/** Explicit lane stereo pans: Left -0.95, Center 0.0, Right +0.95 for sharp directional clarity. */
export const LANE_STEREO_PAN: Record<GoalballLane, number> = {
  [-1]: -0.95,
  0: 0.0,
  1: 0.95,
};

const LANE_TO_X: Record<GoalballLane, number> = {
  [-1]: -0.72,
  0: 0,
  1: 0.72,
};

const DEPTH_FROM_GOAL_Y: Record<GoalballDepth, number> = {
  0: 0.04, // Back — right on goal line
  1: 0.095, // Middle crease
  2: 0.15, // Forward — aggressive block
};

export function laneToX(lane: GoalballLane): number {
  return LANE_TO_X[lane];
}

export function laneToPan(lane: GoalballLane): number {
  return LANE_STEREO_PAN[lane];
}

export function getPlayerWorldY(seatIndex: number, depth: GoalballDepth): number {
  const offset = DEPTH_FROM_GOAL_Y[depth];
  return seatIndex === 0 ? offset : 1 - offset;
}

export function getSpeedMultiplier(state: GoalballEngineState): number {
  return Number((state.currentSpeed / state.baseSpeed).toFixed(2));
}

/**
 * Resolves a throw target expressed in the OPPONENT'S frame of reference into a world lane index.
 *
 * Geometry:
 * - Seat 0 defends y = 0 facing +y. Seat 0's Left is world lane -1, Seat 0's Right is world lane +1.
 * - Seat 1 defends y = 1 facing -y. Seat 1's Left is world lane +1, Seat 1's Right is world lane -1.
 *
 * Therefore:
 * - Throw 'opp-right' (Swipe Up) from Seat 0 -> targets Seat 1's Right (world lane -1).
 * - Throw 'opp-right' (Swipe Up) from Seat 1 -> targets Seat 0's Right (world lane +1).
 * - Throw 'opp-left'  (Swipe Down) from Seat 0 -> targets Seat 1's Left (world lane +1).
 * - Throw 'opp-left'  (Swipe Down) from Seat 1 -> targets Seat 0's Left (world lane -1).
 * - Throw 'center'    (Swipe Left) from either -> world lane 0.
 */
export function resolveThrowWorldLane(
  throwerSeat: 0 | 1,
  target: GoalballThrowTarget
): GoalballLane {
  if (target === 'center') return 0;
  const oppSeat = throwerSeat === 0 ? 1 : 0;
  if (target === 'opp-right') {
    return oppSeat === 0 ? 1 : -1;
  }
  // 'opp-left'
  return oppSeat === 0 ? -1 : 1;
}

/** Returns the lane index from a viewer's own perspective given a world lane index. */
export function worldLaneToViewerLane(worldLane: GoalballLane, viewerSeat: number): GoalballLane {
  return (viewerSeat === 1 ? -worldLane : worldLane) as GoalballLane;
}

function pushEvent(
  state: GoalballEngineState,
  event: Omit<GoalballAudioEvent, 'id' | 'timestamp'>
): void {
  state.eventSeq += 1;
  state.lastEvent = {
    ...event,
    id: state.eventSeq,
    timestamp: Date.now(),
  };
}

function createPlayer(): GoalballPlayerState {
  return {
    lane: 0,
    depth: 1,
    defending: false,
    gestureState: GoalballGestureState.IDLE,
    diveTimer: 0,
    cooldownTimer: 0,
    throwReleaseTimer: 0,
    lastMoveDir: null,
  };
}

export function initGoalballGame(startingSeat = 0, autoStart = false): GoalballEngineState {
  const seat = startingSeat === 1 ? 1 : 0;
  return {
    phase: autoStart ? 'serving' : 'ready',
    targetScore: GOALBALL_TARGET_SCORE,
    scores: [0, 0],
    ballX: 0,
    ballY: seat === 0 ? 0.14 : 0.86,
    ballVx: 0,
    ballVy: 0,
    ballTargetLane: 0,
    baseSpeed: GOALBALL_BASE_SPEED,
    currentSpeed: GOALBALL_BASE_SPEED,
    rallyBlocks: 0,
    servingSeat: seat,
    phaseTimer: autoStart ? GOALBALL_SERVE_DELAY : 0,
    possessionSeat: null,
    blockBufferTimer: 0,
    throwReady: false,
    pendingThrowTarget: null,
    possessionStartedAt: 0,
    botThrowTimer: 0,
    players: [createPlayer(), createPlayer()],
    winnerSeat: null,
    lastScorerSeat: null,
    lastAction: autoStart
      ? 'Match started! Listen carefully to the bell ball.'
      : 'Ready to play Goalball. First to 5 goals wins.',
    eventSeq: 0,
    lastEvent: null,
    botCooldown: 0.35,
    botTargetLane: 0,
    botTargetDepth: 1,
    botDecidedForApproach: false,
    updatedAt: Date.now(),
  };
}

function launchServe(state: GoalballEngineState, names: string[]): void {
  const fromSeat = state.servingSeat === 1 ? 1 : 0;
  const receiverSeat = fromSeat === 0 ? 1 : 0;
  const targetDirY = fromSeat === 0 ? 1 : -1;
  const lanes: GoalballLane[] = [-1, 0, 1];
  const targetLane = lanes[Math.floor(Math.random() * lanes.length)];
  // Launch slightly toward the target lane so trajectory is clean and unmistakably distinct
  const startX = LANE_TO_X[targetLane] * 0.28 + (Math.random() * 0.12 - 0.06);
  const targetX = LANE_TO_X[targetLane] + (Math.random() * 0.05 - 0.025);
  const startY = fromSeat === 0 ? 0.13 : 0.87;
  const targetY = fromSeat === 0 ? 0.97 : 0.03;

  const dx = targetX - startX;
  const dy = targetY - startY;
  const dist = Math.hypot(dx, dy) || 1;

  state.ballX = startX;
  state.ballY = startY;
  state.ballVx = (dx / dist) * state.currentSpeed;
  state.ballVy = (dy / dist) * state.currentSpeed;
  state.ballTargetLane = targetLane;
  state.possessionSeat = null;
  state.blockBufferTimer = 0;
  state.throwReady = false;
  state.pendingThrowTarget = null;
  state.phase = 'playing';
  state.phaseTimer = 0;
  state.botDecidedForApproach = false;
  state.players[0].gestureState = state.players[0].defending
    ? GoalballGestureState.DEFENDING
    : GoalballGestureState.BALL_IN_FLIGHT;
  state.players[1].gestureState = state.players[1].defending
    ? GoalballGestureState.DEFENDING
    : GoalballGestureState.BALL_IN_FLIGHT;
  state.lastAction = `${names[fromSeat] || 'Server'} served the ball.`;

  // Sanity guard so ballVy always pushes toward the other goal
  if (Math.sign(state.ballVy) !== targetDirY) {
    state.ballVy = Math.abs(state.ballVy) * targetDirY;
  }

  const receiverViewerLane = worldLaneToViewerLane(targetLane, receiverSeat);
  pushEvent(state, {
    kind: 'serve',
    seat: fromSeat,
    lane: receiverViewerLane,
    pan: LANE_STEREO_PAN[receiverViewerLane],
    speedMultiplier: getSpeedMultiplier(state),
  });
}

export function startGoalballMatch(state: GoalballEngineState, names: string[]): boolean {
  if (state.phase !== 'ready' && state.phase !== 'paused') return false;
  if (state.phase === 'paused') {
    state.phase =
      state.possessionSeat !== null || Math.abs(state.ballVy) > 0.01 ? 'playing' : 'serving';
    state.lastAction = 'Match resumed.';
    pushEvent(state, { kind: 'resume' });
    state.updatedAt = Date.now();
    return true;
  }
  state.phase = 'serving';
  state.phaseTimer = 0.75;
  state.lastAction = `Serving soon — ${names[0] || 'Player 1'} vs ${names[1] || 'Player 2'}. First to ${state.targetScore} goals!`;
  state.updatedAt = Date.now();
  return true;
}

export function toggleGoalballPause(state: GoalballEngineState): boolean {
  if (state.phase === 'playing' || state.phase === 'serving' || state.phase === 'goal-pause') {
    state.phase = 'paused';
    state.lastAction = 'Game paused.';
    pushEvent(state, { kind: 'pause' });
    state.updatedAt = Date.now();
    return true;
  }
  if (state.phase === 'paused') {
    state.phase =
      state.possessionSeat !== null || Math.abs(state.ballVy) > 0.01 ? 'playing' : 'serving';
    if (state.phase === 'serving') state.phaseTimer = 0.8;
    state.lastAction = 'Game resumed.';
    pushEvent(state, { kind: 'resume' });
    state.updatedAt = Date.now();
    return true;
  }
  return false;
}

export function restartGoalballMatch(state: GoalballEngineState): void {
  const fresh = initGoalballGame(Math.random() < 0.5 ? 0 : 1, true);
  fresh.eventSeq = state.eventSeq + 1;
  fresh.lastEvent = {
    id: fresh.eventSeq,
    kind: 'restart',
    score: [0, 0],
    speedMultiplier: 1,
    timestamp: Date.now(),
  };
  Object.assign(state, fresh);
}

/**
 * Sets or releases the player's sustained lane defensive stance (`DEFENDING` <-> `IDLE`).
 * `viewerLane`: -1 (Left), 0 (Center), 1 (Right) from the player's own perspective.
 * Never triggers a throw — guarantees accidental drags/holds cannot launch the ball.
 */
export function applyGoalballDefend(
  state: GoalballEngineState,
  seatIndex: number,
  viewerLane: GoalballLane | null,
  names: string[]
): boolean {
  if (seatIndex !== 0 && seatIndex !== 1) return false;
  if (state.phase === 'finished' || state.phase === 'paused') return false;

  const player = state.players[seatIndex];

  // Releasing finger/stance
  if (viewerLane === null) {
    player.defending = false;
    if (state.possessionSeat === seatIndex) {
      player.gestureState = GoalballGestureState.BLOCK_BUFFER_POSSESSION;
    } else if (player.cooldownTimer > 0) {
      player.gestureState = GoalballGestureState.COOLDOWN;
    } else if (player.throwReleaseTimer > 0) {
      player.gestureState = GoalballGestureState.THROW_RELEASE;
    } else {
      player.gestureState = GoalballGestureState.IDLE;
    }
    state.updatedAt = Date.now();
    return true;
  }

  const clampedViewerLane = (viewerLane < 0 ? -1 : viewerLane > 0 ? 1 : 0) as GoalballLane;
  const worldLane = (seatIndex === 1 ? -clampedViewerLane : clampedViewerLane) as GoalballLane;
  const laneChanged = player.lane !== worldLane || !player.defending;

  player.lane = worldLane;
  player.defending = true;
  player.lastMoveDir =
    clampedViewerLane < 0 ? 'left' : clampedViewerLane > 0 ? 'right' : player.lastMoveDir;

  // Keep player locked in BLOCK_BUFFER_POSSESSION if they currently hold the ball
  if (state.possessionSeat === seatIndex) {
    player.gestureState = GoalballGestureState.BLOCK_BUFFER_POSSESSION;
    state.updatedAt = Date.now();
    return laneChanged;
  }

  player.gestureState = GoalballGestureState.DEFENDING;
  // Refresh active block window while defending in stance
  if (player.cooldownTimer <= 0) {
    player.diveTimer = Math.max(player.diveTimer, 0.35);
  }
  state.updatedAt = Date.now();

  if (laneChanged) {
    pushEvent(state, {
      kind: 'defend-lane',
      seat: seatIndex,
      lane: clampedViewerLane,
      pan: LANE_STEREO_PAN[clampedViewerLane],
    });
  }

  // If the ball is already arriving in this lane right as the player enters, block it cleanly
  if (
    state.phase === 'playing' &&
    state.possessionSeat === null &&
    ((seatIndex === 0 && state.ballVy < 0) || (seatIndex === 1 && state.ballVy > 0))
  ) {
    tryResolveBlock(state, seatIndex, names, true);
  }

  return true;
}

/**
 * Legacy directional step wrapper (for keyboard/button accessibility & backward compat).
 * During possession (`BLOCK_BUFFER_POSSESSION`), Up/Down/Left map directly to throw targets
 * per spec: Up -> Opponent's Right, Down -> Opponent's Left, Left -> Center.
 */
export function applyGoalballMove(
  state: GoalballEngineState,
  seatIndex: number,
  direction: GoalballDirection,
  names: string[]
): boolean {
  if (seatIndex !== 0 && seatIndex !== 1) return false;
  if (state.phase === 'finished' || state.phase === 'paused') return false;

  if (state.possessionSeat === seatIndex) {
    if (direction === 'up') return applyGoalballThrow(state, seatIndex, 'opp-right', names);
    if (direction === 'down') return applyGoalballThrow(state, seatIndex, 'opp-left', names);
    if (direction === 'left') return applyGoalballThrow(state, seatIndex, 'center', names);
    return false;
  }

  const player = state.players[seatIndex];
  const currentViewerLane = worldLaneToViewerLane(player.lane, seatIndex);
  if (direction === 'left') {
    const nextViewerLane = Math.max(-1, currentViewerLane - 1) as GoalballLane;
    return applyGoalballDefend(state, seatIndex, nextViewerLane, names);
  }
  if (direction === 'right') {
    const nextViewerLane = Math.min(1, currentViewerLane + 1) as GoalballLane;
    return applyGoalballDefend(state, seatIndex, nextViewerLane, names);
  }
  // Up/Down adjust crease depth while sustaining center/current stance
  const depthDelta = direction === 'up' ? 1 : -1;
  player.depth = Math.max(0, Math.min(2, player.depth + depthDelta)) as GoalballDepth;
  player.defending = true;
  player.gestureState = GoalballGestureState.DEFENDING;
  player.lastMoveDir = direction;
  player.diveTimer = Math.max(player.diveTimer, 0.35);
  state.updatedAt = Date.now();

  pushEvent(state, {
    kind: 'move',
    seat: seatIndex,
    direction,
    lane: currentViewerLane,
    pan: LANE_STEREO_PAN[currentViewerLane],
  });
  return true;
}

/**
 * Manual throw release after a successful block.
 * - Ignored unless `state.possessionSeat === seatIndex` (prevents accidental throws while defending!).
 * - If called during the brief post-block micro-pause (`blockBufferTimer > 0`), it queues
 *   `pendingThrowTarget` so the throw executes smoothly right when the micro-pause completes.
 * - Otherwise launches immediately toward the chosen target lane.
 */
export function applyGoalballThrow(
  state: GoalballEngineState,
  seatIndex: number,
  target: GoalballThrowTarget,
  names: string[]
): boolean {
  if (seatIndex !== 0 && seatIndex !== 1) return false;
  if (state.phase !== 'playing') return false;
  if (state.possessionSeat !== seatIndex) return false;

  // Brief post-block micro-pause buffer: remember the intentional swipe without losing it
  if (state.blockBufferTimer > 0) {
    state.pendingThrowTarget = target;
    state.updatedAt = Date.now();
    return true;
  }

  return executeThrow(state, seatIndex, target, names);
}

function executeThrow(
  state: GoalballEngineState,
  seatIndex: 0 | 1,
  target: GoalballThrowTarget,
  names: string[]
): boolean {
  const player = state.players[seatIndex];
  const oppSeat = seatIndex === 0 ? 1 : 0;
  const opp = state.players[oppSeat];
  const targetWorldLane = resolveThrowWorldLane(seatIndex, target);
  const startY = getPlayerWorldY(seatIndex, player.depth);
  const startX = LANE_TO_X[player.lane];
  const targetX = LANE_TO_X[targetWorldLane] + (Math.random() * 0.05 - 0.025);
  const targetY = seatIndex === 0 ? 0.97 : 0.03;

  const dx = targetX - startX;
  const dy = targetY - startY;
  const dist = Math.hypot(dx, dy) || 1;

  state.ballX = startX;
  state.ballY = seatIndex === 0 ? startY + 0.03 : startY - 0.03;
  state.ballVx = (dx / dist) * state.currentSpeed;
  state.ballVy = (dy / dist) * state.currentSpeed;
  state.ballTargetLane = targetWorldLane;
  state.possessionSeat = null;
  state.blockBufferTimer = 0;
  state.throwReady = false;
  state.pendingThrowTarget = null;
  state.botThrowTimer = 0;
  state.botDecidedForApproach = false;

  player.gestureState = GoalballGestureState.THROW_RELEASE;
  player.throwReleaseTimer = GOALBALL_THROW_RELEASE_SEC;
  player.cooldownTimer = 0.14;
  player.defending = false;
  opp.gestureState = opp.defending
    ? GoalballGestureState.DEFENDING
    : GoalballGestureState.BALL_IN_FLIGHT;

  const mult = getSpeedMultiplier(state);
  const viewerThrowLane = worldLaneToViewerLane(targetWorldLane, seatIndex);
  const laneLabel =
    target === 'opp-right'
      ? "opponent's right"
      : target === 'opp-left'
        ? "opponent's left"
        : 'center';
  state.lastAction = `${names[seatIndex] || 'Player'} threw ${laneLabel} (${mult.toFixed(1)}x)!`;

  pushEvent(state, {
    kind: 'throw',
    seat: seatIndex,
    throwTarget: target,
    lane: viewerThrowLane,
    pan: LANE_STEREO_PAN[viewerThrowLane],
    speedMultiplier: mult,
  });
  state.updatedAt = Date.now();
  return true;
}

function tryResolveBlock(
  state: GoalballEngineState,
  seatIndex: 0 | 1,
  names: string[],
  fromActiveMove: boolean
): boolean {
  if (state.possessionSeat !== null) return false;
  const player = state.players[seatIndex];
  const playerWorldY = getPlayerWorldY(seatIndex, player.depth);
  const playerX = LANE_TO_X[player.lane];

  const distY = Math.abs(state.ballY - playerWorldY);
  const hitBandY = 0.075 + Math.min(0.055, state.currentSpeed * 0.075);
  const distX = Math.abs(state.ballX - playerX);
  const hitBandX = 0.36;

  const isApproachingSeat =
    (seatIndex === 0 && state.ballVy < 0) || (seatIndex === 1 && state.ballVy > 0);
  if (!isApproachingSeat) return false;
  if (distY > hitBandY) return false;

  const viewerLane = worldLaneToViewerLane(player.lane, seatIndex);

  if (distX > hitBandX) {
    if (fromActiveMove) {
      pushEvent(state, {
        kind: 'block-miss',
        seat: seatIndex,
        lane: viewerLane,
        pan: LANE_STEREO_PAN[viewerLane],
        reason: 'wrong-lane',
      });
    }
    return false;
  }

  // Successful block requires sustained defending stance, recent lane switch, or tight alignment
  const hasActiveDefense = player.defending || player.diveTimer > 0 || fromActiveMove;
  if (!hasActiveDefense && distX > 0.24) {
    return false;
  }

  // ---- BLOCK SUCCEEDS -> ENTER BLOCK_BUFFER_POSSESSION (NO AUTO-THROW!) ----
  state.rallyBlocks += 1;
  state.currentSpeed = Math.min(
    GOALBALL_BASE_SPEED + state.rallyBlocks * GOALBALL_SPEED_STEP,
    GOALBALL_MAX_SPEED
  );

  // Stop the ball cleanly in the defender's hands
  state.ballVx = 0;
  state.ballVy = 0;
  state.ballX = playerX;
  state.ballY = playerWorldY;
  state.possessionSeat = seatIndex;
  state.blockBufferTimer = GOALBALL_BLOCK_BUFFER_SEC;
  state.throwReady = false;
  state.pendingThrowTarget = null;
  state.possessionStartedAt = Date.now();
  state.botThrowTimer = 0.55 + Math.random() * 0.35;
  state.botDecidedForApproach = false;

  player.diveTimer = 0;
  player.cooldownTimer = 0;
  player.gestureState = GoalballGestureState.BLOCK_BUFFER_POSSESSION;

  const oppSeat = seatIndex === 0 ? 1 : 0;
  state.players[oppSeat].gestureState = state.players[oppSeat].defending
    ? GoalballGestureState.DEFENDING
    : GoalballGestureState.IDLE;

  const mult = getSpeedMultiplier(state);
  state.lastAction = `${names[seatIndex] || 'Player'} blocked! Swipe to throw.`;

  pushEvent(state, {
    kind: 'block-success',
    seat: seatIndex,
    lane: viewerLane,
    pan: LANE_STEREO_PAN[viewerLane],
    speedMultiplier: mult,
  });
  return true;
}

function registerGoal(state: GoalballEngineState, scorerSeat: 0 | 1, names: string[]): void {
  state.scores[scorerSeat] += 1;
  state.lastScorerSeat = scorerSeat;
  state.rallyBlocks = 0;
  state.currentSpeed = state.baseSpeed;
  state.ballVx = 0;
  state.ballVy = 0;
  state.ballX = 0;
  state.ballY = 0.5;
  state.ballTargetLane = 0;
  state.possessionSeat = null;
  state.blockBufferTimer = 0;
  state.throwReady = false;
  state.pendingThrowTarget = null;
  state.botThrowTimer = 0;
  state.servingSeat = scorerSeat === 0 ? 1 : 0;
  for (const p of state.players) {
    p.diveTimer = 0;
    p.cooldownTimer = 0;
    p.throwReleaseTimer = 0;
    p.defending = false;
    p.gestureState = GoalballGestureState.IDLE;
  }
  state.botDecidedForApproach = false;

  if (state.scores[scorerSeat] >= state.targetScore) {
    state.phase = 'finished';
    state.winnerSeat = scorerSeat;
    state.phaseTimer = 0;
    state.lastAction = `${names[scorerSeat] || 'Player'} wins the match ${state.scores[0]} to ${state.scores[1]}!`;
    pushEvent(state, {
      kind: 'win',
      scorerSeat,
      score: [state.scores[0], state.scores[1]],
      speedMultiplier: 1,
    });
    return;
  }

  state.phase = 'goal-pause';
  state.phaseTimer = GOALBALL_GOAL_PAUSE;
  state.lastAction = `Goal for ${names[scorerSeat] || 'Player'}! Score: ${state.scores[0]} to ${state.scores[1]}. Speed reset.`;
  pushEvent(state, {
    kind: 'goal',
    scorerSeat,
    score: [state.scores[0], state.scores[1]],
    speedMultiplier: 1,
  });
}

function stepBot(
  state: GoalballEngineState,
  botSeat: 0 | 1,
  dt: number,
  difficulty: 'easy' | 'medium' | 'hard',
  names: string[]
): void {
  if (state.phase !== 'playing') return;

  // Bot holding possession after a block: pause briefly, then throw into a chosen lane
  if (state.possessionSeat === botSeat) {
    state.botThrowTimer -= dt;
    if (state.botThrowTimer <= 0 && state.blockBufferTimer <= 0) {
      const targets: GoalballThrowTarget[] = ['opp-right', 'opp-left', 'center'];
      const chosen = targets[Math.floor(Math.random() * targets.length)];
      executeThrow(state, botSeat, chosen, names);
    }
    return;
  }

  const ballHeadingToBot =
    (botSeat === 0 && state.ballVy < 0) || (botSeat === 1 && state.ballVy > 0);
  if (!ballHeadingToBot) {
    state.botDecidedForApproach = false;
    state.players[botSeat].defending = false;
    return;
  }

  const bot = state.players[botSeat];
  const botWorldY = getPlayerWorldY(botSeat, bot.depth);
  const distToBot = Math.abs(state.ballY - botWorldY);

  const timeToGoal = Math.abs((botWorldY - state.ballY) / (state.ballVy || 0.001));
  let predictedX = state.ballX + state.ballVx * timeToGoal;
  while (predictedX > 1 || predictedX < -1) {
    if (predictedX > 1) predictedX = 2 - predictedX;
    if (predictedX < -1) predictedX = -2 - predictedX;
  }

  const reactionRange =
    difficulty === 'hard' ? 0.72 : difficulty === 'medium' ? 0.6 : 0.48;
  const errorChance =
    difficulty === 'hard' ? 0.14 : difficulty === 'medium' ? 0.28 : 0.45;

  if (!state.botDecidedForApproach && distToBot <= reactionRange) {
    state.botDecidedForApproach = true;
    const trueLane: GoalballLane =
      predictedX < -0.36 ? -1 : predictedX > 0.36 ? 1 : 0;
    const misread = Math.random() < errorChance;
    if (misread) {
      const wrongs = ([-1, 0, 1] as GoalballLane[]).filter((l) => l !== trueLane);
      state.botTargetLane = wrongs[Math.floor(Math.random() * wrongs.length)];
    } else {
      state.botTargetLane = trueLane;
    }
    state.botTargetDepth = (difficulty === 'hard' ? 2 : 1) as GoalballDepth;
  }

  state.botCooldown -= dt;
  if (state.botCooldown > 0 || !state.botDecidedForApproach) return;

  const reactInterval =
    difficulty === 'hard' ? 0.16 : difficulty === 'medium' ? 0.26 : 0.38;
  state.botCooldown = reactInterval;

  const targetViewerLane = worldLaneToViewerLane(state.botTargetLane, botSeat);
  applyGoalballDefend(state, botSeat, targetViewerLane, names);
  bot.depth = state.botTargetDepth;
}

/**
 * Advances the Goalball physics simulation by dt seconds (clamped for stability).
 */
export function stepGoalballState(
  state: GoalballEngineState,
  rawDt: number,
  names: string[],
  options?: {
    botSeats?: number[];
    botDifficulty?: 'easy' | 'medium' | 'hard';
  }
): boolean {
  const dt = Math.min(Math.max(rawDt, 0), 0.08);
  let changed = false;

  // Tick per-player timers
  for (const p of state.players) {
    if (p.diveTimer > 0) p.diveTimer = Math.max(0, p.diveTimer - dt);
    if (p.cooldownTimer > 0) {
      p.cooldownTimer = Math.max(0, p.cooldownTimer - dt);
      if (p.cooldownTimer === 0 && p.gestureState === GoalballGestureState.COOLDOWN) {
        p.gestureState = p.defending ? GoalballGestureState.DEFENDING : GoalballGestureState.IDLE;
      }
    }
    if (p.throwReleaseTimer > 0) {
      p.throwReleaseTimer = Math.max(0, p.throwReleaseTimer - dt);
      if (p.throwReleaseTimer === 0 && p.gestureState === GoalballGestureState.THROW_RELEASE) {
        p.gestureState = p.defending ? GoalballGestureState.DEFENDING : GoalballGestureState.IDLE;
      }
    }
  }

  if (state.phase === 'ready' || state.phase === 'paused' || state.phase === 'finished') {
    return false;
  }

  if (state.phase === 'serving' || state.phase === 'goal-pause') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      launchServe(state, names);
      changed = true;
    }
    state.updatedAt = Date.now();
    return changed;
  }

  // Handle post-block micro-pause possession (NEVER auto-throws for human players!)
  if (state.possessionSeat !== null) {
    const holderSeat = state.possessionSeat;
    if (state.blockBufferTimer > 0) {
      state.blockBufferTimer = Math.max(0, state.blockBufferTimer - dt);
      if (state.blockBufferTimer === 0) {
        if (state.pendingThrowTarget) {
          // Player intentionally swiped during micro-pause -> execute immediately on release
          const queued = state.pendingThrowTarget;
          state.pendingThrowTarget = null;
          executeThrow(state, holderSeat, queued, names);
          changed = true;
        } else {
          // Buffer expired with no swipe -> arm manual throw, keep ball held indefinitely
          state.throwReady = true;
          const holderLane = worldLaneToViewerLane(state.players[holderSeat].lane, holderSeat);
          pushEvent(state, {
            kind: 'throw-ready',
            seat: holderSeat,
            lane: holderLane,
            pan: LANE_STEREO_PAN[holderLane],
          });
          changed = true;
        }
      }
    }

    // Bots throw manually after a short natural pause
    if (options?.botSeats?.includes(holderSeat)) {
      stepBot(state, holderSeat, dt, options.botDifficulty || 'medium', names);
      changed = true;
    }

    state.updatedAt = Date.now();
    return changed;
  }

  // Active ball-in-flight rally
  if (options?.botSeats?.length) {
    for (const s of options.botSeats) {
      if (s === 0 || s === 1) {
        stepBot(state, s, dt, options.botDifficulty || 'medium', names);
      }
    }
  }

  state.ballX += state.ballVx * dt;
  state.ballY += state.ballVy * dt;

  // Side wall rebounds keep ball inside court
  if (state.ballX <= -0.96) {
    state.ballX = -0.96;
    state.ballVx = Math.abs(state.ballVx);
  } else if (state.ballX >= 0.96) {
    state.ballX = 0.96;
    state.ballVx = -Math.abs(state.ballVx);
  }

  // Check defending blocks
  if (state.ballVy < 0) {
    if (tryResolveBlock(state, 0, names, false)) {
      changed = true;
    }
  } else if (state.ballVy > 0) {
    if (tryResolveBlock(state, 1, names, false)) {
      changed = true;
    }
  }

  // Goal line detection (only when ball is still free/moving)
  if (state.possessionSeat === null) {
    if (state.ballY <= 0.0) {
      registerGoal(state, 1, names);
      changed = true;
    } else if (state.ballY >= 1.0) {
      registerGoal(state, 0, names);
      changed = true;
    }
  }

  state.updatedAt = Date.now();
  return changed;
}

/**
 * Projects authoritative engine state into a viewer-relative perspective:
 * Viewer ALWAYS defends y = 0 (bottom) and hears left/right accurately from their own seat.
 */
export function toGoalballView(
  state: GoalballEngineState,
  viewerSeat: number,
  _locale: AppLocale = 'en'
): GoalballViewState {
  const mirror = viewerSeat === 1;
  const selfIdx = mirror ? 1 : 0;
  const oppIdx = mirror ? 0 : 1;
  const self = state.players[selfIdx];
  const opp = state.players[oppIdx];

  const viewerLane = worldLaneToViewerLane(self.lane, selfIdx);
  const opponentLane = worldLaneToViewerLane(opp.lane, selfIdx);
  const viewerTargetLane = worldLaneToViewerLane(state.ballTargetLane, selfIdx);
  const youHavePossession = state.possessionSeat === selfIdx;
  const opponentHasPossession = state.possessionSeat === oppIdx;

  return {
    phase: state.phase,
    targetScore: state.targetScore,
    scores: [state.scores[0], state.scores[1]],
    ballX: mirror ? -state.ballX : state.ballX,
    ballY: mirror ? 1 - state.ballY : state.ballY,
    ballVx: mirror ? -state.ballVx : state.ballVx,
    ballVy: mirror ? -state.ballVy : state.ballVy,
    ballTargetLane: viewerTargetLane,
    speedMultiplier: getSpeedMultiplier(state),
    rallyBlocks: state.rallyBlocks,
    yourLane: viewerLane,
    yourDepth: self.depth,
    yourDefending: self.defending,
    yourGestureState: self.gestureState,
    opponentLane,
    opponentDepth: opp.depth,
    yourDiveActive: self.diveTimer > 0 || self.throwReleaseTimer > 0,
    yourCooldownActive: self.cooldownTimer > 0,
    youHavePossession,
    opponentHasPossession,
    inBlockBuffer: youHavePossession && state.blockBufferTimer > 0,
    canThrow: youHavePossession && state.blockBufferTimer <= 0,
    servingSeat: state.servingSeat,
    winnerSeat: state.winnerSeat,
    lastScorerSeat: state.lastScorerSeat,
    lastAction: state.lastAction,
    lastEvent: state.lastEvent,
    updatedAt: state.updatedAt,
  };
}
