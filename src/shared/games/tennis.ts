import type { AppLocale } from '../protocol.ts';

export type TennisPhase = 'ready' | 'serving' | 'playing' | 'point-pause' | 'paused' | 'finished';
export type TennisActionInput = 'left' | 'right' | 'up' | 'down' | 'swing';

export type TennisEventKind =
  | 'serve'
  | 'hit'
  | 'bounce'
  | 'move'
  | 'miss'
  | 'net'
  | 'point'
  | 'game'
  | 'win'
  | 'pause'
  | 'resume'
  | 'restart';

export interface TennisAudioEvent {
  id: number;
  kind: TennisEventKind;
  seat?: number;
  pan?: number; // -1 left .. +1 right
  stroke?: 'serve' | 'forehand' | 'backhand';
  speedMultiplier?: number;
  scorerSeat?: number;
  points?: [number, number];
  games?: [number, number];
  pointLabel?: string;
  timestamp: number;
}

export interface TennisPlayerState {
  x: number; // -1 (left singles sideline) .. +1 (right singles sideline)
  y: number; // offset from own baseline: 0 = baseline, 0.14 = aggressive inside court
  swingTimer: number; // active swing hit window (s)
  swingAnimTimer: number; // visual follow-through animation (s)
  swingSide: 'forehand' | 'backhand' | 'serve';
  lastMoveDir: 'left' | 'right' | null;
}

export interface TennisEngineState {
  phase: TennisPhase;
  targetGames: number;
  games: [number, number];
  points: [number, number]; // raw point counts in current game (supports deuce/advantage)
  ballX: number; // -1..+1
  ballY: number; // 0 = seat 0 baseline, 1 = seat 1 baseline (net at 0.5)
  ballZ: number; // height above court (0 = ground, net height ~ 0.11)
  ballVx: number;
  ballVy: number;
  ballVz: number;
  rallyHits: number;
  baseSpeed: number;
  currentSpeed: number;
  servingSeat: 0 | 1;
  lastHitSeat: 0 | 1 | null;
  bouncesOnHalf: number; // bounces since last hit
  phaseTimer: number;
  players: [TennisPlayerState, TennisPlayerState];
  winnerSeat: number | null;
  lastScorerSeat: number | null;
  lastAction: string;
  eventSeq: number;
  lastEvent: TennisAudioEvent | null;
  botCooldown: number;
  botAimX: number;
  updatedAt: number;
}

export interface TennisViewState {
  phase: TennisPhase;
  targetGames: number;
  games: [number, number];
  points: [number, number];
  /** Viewer-relative coordinates: viewer is always at y = 0 (near baseline) */
  ballX: number;
  ballY: number;
  ballZ: number;
  ballVx: number;
  ballVy: number;
  ballVz: number;
  rallyHits: number;
  speedMultiplier: number;
  yourX: number;
  yourY: number;
  yourSwingActive: boolean;
  yourSwingSide: 'forehand' | 'backhand' | 'serve';
  opponentX: number;
  opponentY: number;
  opponentSwingActive: boolean;
  opponentSwingSide: 'forehand' | 'backhand' | 'serve';
  servingSeat: 0 | 1;
  winnerSeat: number | null;
  lastScorerSeat: number | null;
  lastAction: string;
  lastEvent: TennisAudioEvent | null;
  updatedAt: number;
}

export const TENNIS_TARGET_GAMES = 3;
export const TENNIS_BASE_SPEED = 0.62; // court lengths per second
export const TENNIS_SPEED_STEP = 0.055;
export const TENNIS_MAX_SPEED = 1.24;
export const TENNIS_GRAVITY = 1.38;
export const TENNIS_POINT_PAUSE = 1.9;
export const TENNIS_AUTO_SERVE_DELAY = 1.6;

/** Formats classic tennis game score ("Love-15", "30-All", "Deuce", "Advantage Player 1") */
export function formatTennisPointScore(
  points: [number, number],
  serverSeat: 0 | 1,
  names: [string, string] = ['Player 1', 'Player 2']
): string {
  const label = (p: number) => (p === 0 ? 'Love' : p === 1 ? '15' : p === 2 ? '30' : '40');
  const p0 = points[0];
  const p1 = points[1];
  if (p0 >= 3 && p1 >= 3) {
    if (p0 === p1) return 'Deuce';
    return p0 > p1 ? `Advantage ${names[0]}` : `Advantage ${names[1]}`;
  }
  if (p0 === p1) {
    return p0 === 0 ? 'Love-All' : `${label(p0)}-All`;
  }
  const s = serverSeat === 0 ? p0 : p1;
  const r = serverSeat === 0 ? p1 : p0;
  return `${label(s)}-${label(r)}`;
}

export function getShortPointLabel(p: number, opp: number): string {
  if (p >= 3 && opp >= 3) {
    if (p === opp) return '40';
    return p > opp ? 'AD' : '40';
  }
  return p === 0 ? '0' : p === 1 ? '15' : p === 2 ? '30' : '40';
}

function getSpeedMultiplier(state: TennisEngineState): number {
  return Number((state.currentSpeed / state.baseSpeed).toFixed(2));
}

function pushEvent(
  state: TennisEngineState,
  event: Omit<TennisAudioEvent, 'id' | 'timestamp'>
): void {
  state.eventSeq += 1;
  state.lastEvent = {
    ...event,
    id: state.eventSeq,
    timestamp: Date.now(),
  };
}

function createPlayer(): TennisPlayerState {
  return {
    x: 0,
    y: 0,
    swingTimer: 0,
    swingAnimTimer: 0,
    swingSide: 'forehand',
    lastMoveDir: null,
  };
}

export function initTennisGame(startingSeat = 0, autoStart = false): TennisEngineState {
  const server: 0 | 1 = startingSeat === 1 ? 1 : 0;
  return {
    phase: autoStart ? 'serving' : 'ready',
    targetGames: TENNIS_TARGET_GAMES,
    games: [0, 0],
    points: [0, 0],
    ballX: 0.14,
    ballY: server === 0 ? 0.06 : 0.94,
    ballZ: 0.16,
    ballVx: 0,
    ballVy: 0,
    ballVz: 0,
    rallyHits: 0,
    baseSpeed: TENNIS_BASE_SPEED,
    currentSpeed: TENNIS_BASE_SPEED,
    servingSeat: server,
    lastHitSeat: null,
    bouncesOnHalf: 0,
    phaseTimer: autoStart ? TENNIS_AUTO_SERVE_DELAY : 0,
    players: [createPlayer(), createPlayer()],
    winnerSeat: null,
    lastScorerSeat: null,
    lastAction: autoStart
      ? 'Match started! Get ready to serve.'
      : 'Championship Tennis ready. First to 3 games wins.',
    eventSeq: 0,
    lastEvent: null,
    botCooldown: 0.08,
    botAimX: 0,
    updatedAt: Date.now(),
  };
}

function positionBallForServe(state: TennisEngineState): void {
  const server = state.servingSeat;
  const side = (state.points[0] + state.points[1]) % 2 === 0 ? 1 : -1;
  const sx = server === 0 ? side * 0.28 : -side * 0.28;
  state.players[server].x = sx;
  state.players[server].y = 0;
  state.ballX = sx + (server === 0 ? 0.07 : -0.07);
  state.ballY = server === 0 ? 0.05 : 0.95;
  state.ballZ = 0.18;
  state.ballVx = 0;
  state.ballVy = 0;
  state.ballVz = 0;
  state.bouncesOnHalf = 0;
  state.lastHitSeat = null;
}

function launchServe(state: TennisEngineState, names: string[], aimDir?: 'left' | 'right' | null): void {
  const server = state.servingSeat;
  const receiver: 0 | 1 = server === 0 ? 1 : 0;
  const serverState = state.players[server];
  const serveSpeed = TENNIS_BASE_SPEED * 1.12;

  const sideSign = serverState.x >= 0 ? -1 : 1; // serve diagonally into service box
  const aimOffset =
    aimDir === 'left'
      ? (server === 0 ? -0.35 : 0.35)
      : aimDir === 'right'
        ? (server === 0 ? 0.35 : -0.35)
        : 0;
  const targetX = Math.max(-0.78, Math.min(0.78, sideSign * 0.42 + aimOffset + (Math.random() - 0.5) * 0.2));
  const targetY = server === 0 ? 0.72 + Math.random() * 0.08 : 0.28 - Math.random() * 0.08;

  const startY = server === 0 ? 0.05 : 0.95;
  const dx = targetX - serverState.x;
  const dy = targetY - startY;
  const flightTime = Math.max(0.55, Math.hypot(dx, dy) / serveSpeed);

  state.ballX = serverState.x;
  state.ballY = startY;
  state.ballZ = 0.34;
  state.ballVx = dx / flightTime;
  state.ballVy = dy / flightTime;
  // Choose vz so ball clears the net cleanly and lands crisply inside the service box
  state.ballVz = (0.5 * TENNIS_GRAVITY * flightTime * flightTime - state.ballZ) / flightTime;

  state.currentSpeed = TENNIS_BASE_SPEED;
  state.rallyHits = 1;
  state.lastHitSeat = server;
  state.bouncesOnHalf = 0;
  state.phase = 'playing';
  state.phaseTimer = 0;

  serverState.swingSide = 'serve';
  serverState.swingAnimTimer = 0.36;
  serverState.swingTimer = 0;

  state.lastAction = `${names[server] || 'Server'} serves!`;
  state.botAimX = Math.random() < 0.5 ? -0.45 : 0.45;

  pushEvent(state, {
    kind: 'serve',
    seat: server,
    pan: Math.max(-1, Math.min(1, state.ballX)),
    stroke: 'serve',
    speedMultiplier: getSpeedMultiplier(state),
    scorerSeat: receiver,
  });
}

export function startTennisMatch(state: TennisEngineState, names: string[]): boolean {
  if (state.phase !== 'ready' && state.phase !== 'paused') return false;
  if (state.phase === 'paused') {
    state.phase = Math.abs(state.ballVy) > 0.01 ? 'playing' : 'serving';
    if (state.phase === 'serving') state.phaseTimer = 0.8;
    state.lastAction = 'Match resumed.';
    pushEvent(state, { kind: 'resume' });
    state.updatedAt = Date.now();
    return true;
  }
  positionBallForServe(state);
  state.phase = 'serving';
  state.phaseTimer = 0.6;
  state.lastAction = `${names[state.servingSeat] || 'Server'} to serve.`;
  state.updatedAt = Date.now();
  return true;
}

export function toggleTennisPause(state: TennisEngineState): boolean {
  if (state.phase === 'playing' || state.phase === 'serving' || state.phase === 'point-pause') {
    state.phase = 'paused';
    state.lastAction = 'Match paused.';
    pushEvent(state, { kind: 'pause' });
    state.updatedAt = Date.now();
    return true;
  }
  if (state.phase === 'paused') {
    state.phase = Math.abs(state.ballVy) > 0.01 ? 'playing' : 'serving';
    if (state.phase === 'serving') state.phaseTimer = 0.8;
    state.lastAction = 'Match resumed.';
    pushEvent(state, { kind: 'resume' });
    state.updatedAt = Date.now();
    return true;
  }
  return false;
}

export function restartTennisMatch(state: TennisEngineState): void {
  const fresh = initTennisGame(Math.random() < 0.5 ? 0 : 1, true);
  fresh.eventSeq = state.eventSeq + 1;
  fresh.lastEvent = {
    id: fresh.eventSeq,
    kind: 'restart',
    games: [0, 0],
    points: [0, 0],
    speedMultiplier: 1,
    timestamp: Date.now(),
  };
  Object.assign(state, fresh);
}

function tryReturnHit(
  state: TennisEngineState,
  seatIndex: 0 | 1,
  names: string[]
): boolean {
  const p = state.players[seatIndex];
  const worldPlayerY = seatIndex === 0 ? p.y : 1 - p.y;
  const headingToSeat =
    (seatIndex === 0 && state.ballVy < 0) || (seatIndex === 1 && state.ballVy > 0);
  if (!headingToSeat || state.lastHitSeat === seatIndex) return false;

  const distY = Math.abs(state.ballY - worldPlayerY);
  const distX = Math.abs(state.ballX - p.x);

  // Generous yet fair reach envelope so rallies feel crisp & rewarding
  if (distY > 0.22 || distX > 0.44 || state.ballZ > 0.58) {
    return false;
  }

  state.rallyHits += 1;
  state.currentSpeed = Math.min(
    TENNIS_BASE_SPEED + state.rallyHits * TENNIS_SPEED_STEP,
    TENNIS_MAX_SPEED
  );

  // Determine natural forehand / backhand swing side
  const ballRelativeX = seatIndex === 0 ? state.ballX - p.x : p.x - state.ballX;
  const stroke: 'forehand' | 'backhand' = ballRelativeX >= -0.05 ? 'forehand' : 'backhand';
  p.swingSide = stroke;
  p.swingAnimTimer = 0.34;
  p.swingTimer = 0;

  // Aim cleanly across court or down the line based on movement input
  const targetSide =
    p.lastMoveDir === 'left'
      ? (seatIndex === 0 ? -0.62 : 0.62)
      : p.lastMoveDir === 'right'
        ? (seatIndex === 0 ? 0.62 : -0.62)
        : (Math.random() < 0.5 ? -0.45 : 0.45);
  const targetX = Math.max(-0.84, Math.min(0.84, targetSide + (Math.random() - 0.5) * 0.28));
  const targetY = seatIndex === 0 ? 0.8 + Math.random() * 0.14 : 0.2 - Math.random() * 0.14;

  const dx = targetX - state.ballX;
  const dy = targetY - state.ballY;
  const dist = Math.hypot(dx, dy) || 1;
  const flightTime = Math.max(0.46, dist / state.currentSpeed);

  state.ballVx = dx / flightTime;
  state.ballVy = dy / flightTime;
  // Crisp parabolic arc that easily clears the net (z ~ 0.11 at y=0.5)
  state.ballVz = (0.5 * TENNIS_GRAVITY * flightTime * flightTime - Math.max(0.08, state.ballZ)) / flightTime;
  state.lastHitSeat = seatIndex;
  state.bouncesOnHalf = 0;
  state.botAimX = targetX;

  const mult = getSpeedMultiplier(state);
  state.lastAction = `${names[seatIndex] || 'Player'} hits a ${stroke}!`;
  pushEvent(state, {
    kind: 'hit',
    seat: seatIndex,
    pan: Math.max(-1, Math.min(1, seatIndex === 0 ? state.ballX : -state.ballX)),
    stroke,
    speedMultiplier: mult,
  });
  return true;
}

function awardPoint(state: TennisEngineState, scorerSeat: 0 | 1, names: string[]): void {
  state.points[scorerSeat] += 1;
  state.lastScorerSeat = scorerSeat;
  state.ballVx = 0;
  state.ballVy = 0;
  state.ballVz = 0;
  state.rallyHits = 0;
  state.currentSpeed = TENNIS_BASE_SPEED;
  state.bouncesOnHalf = 0;
  state.lastHitSeat = null;

  const sPts = state.points[scorerSeat];
  const oPts = state.points[scorerSeat === 0 ? 1 : 0];

  // Classic game win condition: at least 4 points and ahead by 2
  if (sPts >= 4 && sPts - oPts >= 2) {
    state.games[scorerSeat] += 1;
    state.points = [0, 0];
    state.servingSeat = state.servingSeat === 0 ? 1 : 0;

    if (state.games[scorerSeat] >= state.targetGames) {
      state.phase = 'finished';
      state.winnerSeat = scorerSeat;
      state.phaseTimer = 0;
      state.lastAction = `Game, set, and match: ${names[scorerSeat] || 'Player'} wins ${state.games[0]}–${state.games[1]}!`;
      pushEvent(state, {
        kind: 'win',
        scorerSeat,
        games: [state.games[0], state.games[1]],
        points: [0, 0],
      });
      return;
    }

    state.phase = 'point-pause';
    state.phaseTimer = TENNIS_POINT_PAUSE + 0.5;
    state.lastAction = `Game ${names[scorerSeat] || 'Player'}! Games: ${state.games[0]}–${state.games[1]}.`;
    pushEvent(state, {
      kind: 'game',
      scorerSeat,
      games: [state.games[0], state.games[1]],
      points: [0, 0],
    });
    return;
  }

  const label = formatTennisPointScore(state.points, state.servingSeat, [
    names[0] || 'Player 1',
    names[1] || 'Player 2',
  ]);
  state.phase = 'point-pause';
  state.phaseTimer = TENNIS_POINT_PAUSE;
  state.lastAction = `Point ${names[scorerSeat] || 'Player'}! ${label}.`;
  pushEvent(state, {
    kind: 'point',
    scorerSeat,
    points: [state.points[0], state.points[1]],
    games: [state.games[0], state.games[1]],
    pointLabel: label,
  });
}

export function applyTennisAction(
  state: TennisEngineState,
  seatIndex: number,
  action: TennisActionInput,
  names: string[]
): boolean {
  if (seatIndex !== 0 && seatIndex !== 1) return false;
  if (state.phase === 'finished' || state.phase === 'paused') return false;

  const p = state.players[seatIndex];
  const worldDeltaX =
    action === 'left'
      ? (seatIndex === 0 ? -0.28 : 0.28)
      : action === 'right'
        ? (seatIndex === 0 ? 0.28 : -0.28)
        : 0;

  if (worldDeltaX !== 0) {
    p.x = Math.max(-0.92, Math.min(0.92, p.x + worldDeltaX));
    p.lastMoveDir = action === 'left' ? 'left' : 'right';
    state.updatedAt = Date.now();
    pushEvent(state, {
      kind: 'move',
      seat: seatIndex,
      pan: Math.max(-1, Math.min(1, seatIndex === 0 ? p.x : -p.x)),
    });
    return true;
  }

  if (action === 'up') {
    p.y = Math.min(0.16, p.y + 0.08);
    state.updatedAt = Date.now();
    return true;
  }
  if (action === 'down') {
    p.y = Math.max(0, p.y - 0.08);
    state.updatedAt = Date.now();
    return true;
  }

  // Action === 'swing'
  if (state.phase === 'ready') {
    startTennisMatch(state, names);
    return true;
  }
  if (state.phase === 'serving' && state.servingSeat === seatIndex) {
    launchServe(state, names, p.lastMoveDir);
    state.updatedAt = Date.now();
    return true;
  }
  if (state.phase === 'playing') {
    const hit = tryReturnHit(state, seatIndex as 0 | 1, names);
    if (!hit) {
      p.swingTimer = 0.28;
      p.swingAnimTimer = 0.28;
      p.swingSide = state.ballX >= p.x ? 'forehand' : 'backhand';
      pushEvent(state, {
        kind: 'miss',
        seat: seatIndex,
        pan: Math.max(-1, Math.min(1, seatIndex === 0 ? p.x : -p.x)),
      });
    }
    state.updatedAt = Date.now();
    return true;
  }
  return false;
}

function stepBot(
  state: TennisEngineState,
  botSeat: 0 | 1,
  dt: number,
  difficulty: 'easy' | 'medium' | 'hard',
  names: string[]
): void {
  const bot = state.players[botSeat];
  if (state.phase === 'serving' && state.servingSeat === botSeat) {
    state.phaseTimer = Math.min(state.phaseTimer, 0.4);
    return;
  }
  if (state.phase !== 'playing') return;

  const ballComing =
    (botSeat === 0 && state.ballVy < 0) || (botSeat === 1 && state.ballVy > 0);
  const moveSpeed = difficulty === 'hard' ? 1.35 : difficulty === 'medium' ? 1.05 : 0.78;
  const targetX = ballComing ? state.ballX : 0;
  const diffX = targetX - bot.x;
  const step = Math.sign(diffX) * Math.min(Math.abs(diffX), moveSpeed * dt);
  bot.x = Math.max(-0.9, Math.min(0.9, bot.x + step));
  if (Math.abs(diffX) > 0.08) {
    bot.lastMoveDir = diffX < 0 ? (botSeat === 0 ? 'left' : 'right') : (botSeat === 0 ? 'right' : 'left');
  }

  state.botCooldown -= dt;
  if (!ballComing || state.botCooldown > 0) return;

  const worldBotY = botSeat === 0 ? bot.y : 1 - bot.y;
  if (Math.abs(state.ballY - worldBotY) <= 0.16 && Math.abs(state.ballX - bot.x) <= 0.34) {
    const missChance =
      difficulty === 'hard'
        ? Math.min(0.14, state.rallyHits * 0.015)
        : difficulty === 'medium'
          ? Math.min(0.24, 0.05 + state.rallyHits * 0.025)
          : Math.min(0.36, 0.12 + state.rallyHits * 0.035);
    if (Math.random() > missChance) {
      tryReturnHit(state, botSeat, names);
    }
    state.botCooldown = 0.25;
  }
}

export function stepTennisState(
  state: TennisEngineState,
  rawDt: number,
  names: string[],
  options?: {
    botSeats?: number[];
    botDifficulty?: 'easy' | 'medium' | 'hard';
  }
): boolean {
  const dt = Math.min(Math.max(rawDt, 0), 0.08);
  let changed = false;

  for (const p of state.players) {
    if (p.swingTimer > 0) p.swingTimer = Math.max(0, p.swingTimer - dt);
    if (p.swingAnimTimer > 0) p.swingAnimTimer = Math.max(0, p.swingAnimTimer - dt);
  }

  if (state.phase === 'ready' || state.phase === 'paused' || state.phase === 'finished') {
    return false;
  }

  if (state.phase === 'point-pause') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      positionBallForServe(state);
      state.phase = 'serving';
      state.phaseTimer = TENNIS_AUTO_SERVE_DELAY;
      changed = true;
    }
    state.updatedAt = Date.now();
    return changed;
  }

  if (state.phase === 'serving') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      launchServe(state, names);
      changed = true;
    }
    state.updatedAt = Date.now();
    return changed;
  }

  // Active rally
  if (options?.botSeats?.length) {
    for (const s of options.botSeats) {
      if (s === 0 || s === 1) {
        stepBot(state, s, dt, options.botDifficulty || 'medium', names);
      }
    }
  }

  const prevY = state.ballY;
  state.ballX += state.ballVx * dt;
  state.ballY += state.ballVy * dt;
  state.ballVz -= TENNIS_GRAVITY * dt;
  state.ballZ += state.ballVz * dt;

  // Hard court bounce physics
  if (state.ballZ <= 0 && state.ballVz < 0) {
    state.ballZ = 0;
    state.ballVz = Math.abs(state.ballVz) * 0.62;
    state.bouncesOnHalf += 1;

    pushEvent(state, {
      kind: 'bounce',
      pan: Math.max(-1, Math.min(1, state.ballX)),
      speedMultiplier: getSpeedMultiplier(state),
    });

    // Double bounce loses the point!
    if (state.bouncesOnHalf >= 2) {
      const winner: 0 | 1 = state.ballY < 0.5 ? 1 : 0;
      awardPoint(state, winner, names);
      state.updatedAt = Date.now();
      return true;
    }
  }

  // Check if ball cleared net slightly clipping or safe
  if ((prevY < 0.5 && state.ballY >= 0.5) || (prevY > 0.5 && state.ballY <= 0.5)) {
    if (state.ballZ < 0.03) {
      // Very rare low net cord pop
      state.ballZ = 0.08;
      state.ballVz = Math.max(0.18, state.ballVz);
      pushEvent(state, {
        kind: 'net',
        pan: Math.max(-1, Math.min(1, state.ballX)),
      });
    }
  }

  // Check active swing windows near players
  if (state.ballVy < 0 && state.players[0].swingTimer > 0) {
    if (tryReturnHit(state, 0, names)) changed = true;
  } else if (state.ballVy > 0 && state.players[1].swingTimer > 0) {
    if (tryReturnHit(state, 1, names)) changed = true;
  }

  // Past baseline = point to opposite player!
  if (state.ballY < -0.1) {
    awardPoint(state, 1, names);
    changed = true;
  } else if (state.ballY > 1.1) {
    awardPoint(state, 0, names);
    changed = true;
  }

  state.updatedAt = Date.now();
  return changed;
}

export function toTennisView(
  state: TennisEngineState,
  viewerSeat: number,
  _locale: AppLocale = 'en'
): TennisViewState {
  const mirror = viewerSeat === 1;
  const self = state.players[mirror ? 1 : 0];
  const opp = state.players[mirror ? 0 : 1];

  return {
    phase: state.phase,
    targetGames: state.targetGames,
    games: [state.games[0], state.games[1]],
    points: [state.points[0], state.points[1]],
    ballX: mirror ? -state.ballX : state.ballX,
    ballY: mirror ? 1 - state.ballY : state.ballY,
    ballZ: state.ballZ,
    ballVx: mirror ? -state.ballVx : state.ballVx,
    ballVy: mirror ? -state.ballVy : state.ballVy,
    ballVz: state.ballVz,
    rallyHits: state.rallyHits,
    speedMultiplier: getSpeedMultiplier(state),
    yourX: mirror ? -self.x : self.x,
    yourY: self.y,
    yourSwingActive: self.swingAnimTimer > 0,
    yourSwingSide: self.swingSide,
    opponentX: mirror ? -opp.x : opp.x,
    opponentY: opp.y,
    opponentSwingActive: opp.swingAnimTimer > 0,
    opponentSwingSide: opp.swingSide,
    servingSeat: state.servingSeat,
    winnerSeat: state.winnerSeat,
    lastScorerSeat: state.lastScorerSeat,
    lastAction: state.lastAction,
    lastEvent: state.lastEvent,
    updatedAt: state.updatedAt,
  };
}
