import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  type AnimalsEngineState,
  applyAnimalsAnswer,
  applyAnimalsAsk,
  applyAnimalsGuess,
  applyAnimalsSelect,
  chooseAnimalsBotAction,
  initAnimalsGame,
  isAnimalGuessMatch,
  toAnimalsView,
} from './src/shared/games/animals.ts';
import {
  applyDominoDraw,
  applyDominoPass,
  applyDominoPlay,
  chooseDominoBotAction,
  type DominoEngineState,
  initDominoGame,
  toDominoView,
} from './src/shared/games/domino.ts';
import {
  applyGoalballDefend,
  applyGoalballMove,
  applyGoalballThrow,
  type GoalballEngineState,
  initGoalballGame,
  restartGoalballMatch,
  startGoalballMatch,
  stepGoalballState,
  toggleGoalballPause,
  toGoalballView,
} from './src/shared/games/goalball.ts';
import {
  applyTennisAction,
  initTennisGame,
  restartTennisMatch,
  startTennisMatch,
  stepTennisState,
  type TennisEngineState,
  toggleTennisPause,
  toTennisView,
} from './src/shared/games/tennis.ts';
import {
  applyTruthWheelAction,
  chooseTruthWheelBotAction,
  initTruthWheelGame,
  stepTruthWheelState,
  toTruthWheelView,
  type TruthWheelActionInput,
  type TruthWheelEngineState,
} from './src/shared/games/truthWheel.ts';
import {
  advanceToNextRound,
  applyMatchForfeitDisconnect,
  applyMatchResolution,
  createMatchState,
  DisconnectPolicy,
  getDominoHandPoints,
  getLkartaHandPoints,
  getNextRoundStarterIndex,
  getUnoHandPoints,
  type MatchState,
  normalizeMatchConfig,
  resolveRoundOutcome,
  type RoomMatchConfig,
} from './src/shared/matchSystem.ts';
import {
  applyLkartaDraw,
  applyLkartaPass,
  applyLkartaPlay,
  chooseLkartaBotAction,
  initLkartaGame,
  type LkartaEngineState,
  toLkartaView,
} from './src/shared/games/lkarta.ts';
import {
  applyUnoDraw,
  applyUnoPass,
  applyUnoPlay,
  applyUnoShout,
  chooseUnoBotAction,
  initUnoGame,
  toUnoView,
  type UnoEngineState,
} from './src/shared/games/uno.ts';
import {
  type AppLocale,
  type BoardState,
  type ChatMessage,
  type ClientEvent,
  createEmptyBoard,
  type DirectMessage,
  evaluateBoard,
  type FriendRequestItem,
  type FriendSummary,
  GAME_CATALOG,
  type GameAction,
  type GameType,
  type GameViewState,
  type LobbyMessage,
  type LocalizedText,
  type OnlineUser,
  type RoomSeat,
  type RoomSnapshot,
  type RoomSpectator,
  type ServerEvent,
  type TableSummary,
} from './src/shared/protocol.ts';
import {
  localizeGameActionSummary,
  localizeServerNotice,
  lookupPresetReaction,
  resolveLocalizedText,
} from './src/shared/i18nGameText.ts';
import {
  lookupFastTranslations,
  translateToAllLocales,
} from './server/translationService.ts';
import { chooseBotMove } from './src/utils/bot.ts';
import {
  deletePlayerRegistration,
  flushPendingRegistrationEmails,
  getRecentRegisteredPlayers,
  isEmailDeliveryConfigured,
  isNicknameTaken,
  isRateLimited,
  registerPlayerAndNotify,
} from './server/registrationService.ts';
import {
  createAndSendOtpChallenge,
  getAuthProviderConfig,
  normalizePhoneForOtp,
  verifyGoogleIdToken,
  verifyOtpChallenge,
  verifyVerificationToken,
} from './server/authService.ts';
import {
  askVoiceAssistant,
  formatGeminiError,
  isStudioVoiceConfigured,
  synthesizeSpeech,
} from './server/voiceService.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

interface ConnectedClient {
  ws: WebSocket;
  playerId: string;
  name: string;
  locale: AppLocale;
  roomCode: string | null;
  isAlive: boolean;
  missedPings: number;
}

interface InternalSeat {
  id: string;
  name: string;
  isBot: boolean;
  connected: boolean;
  muted: boolean;
  inVoice: boolean;
  score: number;
  cleanupTimer?: NodeJS.Timeout;
}

interface XoEngineState {
  board: BoardState;
  turnSeat: number;
  startingSeat: number;
  winnerSeat: number | 'DRAW' | null;
  winningLine: number[] | null;
}

type InternalGame =
  | { kind: 'xo'; data: XoEngineState }
  | { kind: 'uno'; data: UnoEngineState }
  | { kind: 'domino'; data: DominoEngineState }
  | { kind: 'lkarta'; data: LkartaEngineState }
  | { kind: 'animals'; data: AnimalsEngineState }
  | { kind: 'goalball'; data: GoalballEngineState }
  | { kind: 'tennis'; data: TennisEngineState }
  | { kind: 'truthwheel'; data: TruthWheelEngineState };

interface RoomState {
  code: string;
  tableName: string;
  gameType: GameType;
  maxPlayers: number;
  hostId: string;
  isPrivate: boolean;
  status: 'waiting' | 'playing' | 'finished';
  round: number;
  seats: InternalSeat[];
  spectators: RoomSpectator[];
  game: InternalGame;
  matchConfig: RoomMatchConfig;
  match: MatchState;
  rematchVotes: Set<string>;
  messages: ChatMessage[];
  seenMessageIds: Set<string>;
  seenActionIds: Set<string>;
  createdAt: number;
  updatedAt: number;
  botTimer?: NodeJS.Timeout;
  goalballTimer?: NodeJS.Timeout;
  tennisTimer?: NodeJS.Timeout;
  truthWheelTimer?: NodeJS.Timeout;
}

const clients = new Map<WebSocket, ConnectedClient>();
const clientsByPlayerId = new Map<string, ConnectedClient>();
const rooms = new Map<string, RoomState>();
const matchQueues: Record<GameType, string[]> = {
  xo: [],
  uno: [],
  domino: [],
  lkarta: [],
  animals: [],
  goalball: [],
  tennis: [],
  truthwheel: [],
};

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_NAMES = ['Atlas Bot', 'Zina Bot', 'Rami Bot', 'Nour Bot'];
const RECONNECT_GRACE_MS = 120_000;

function sanitizeLocale(raw: unknown): AppLocale {
  if (raw === 'ar' || raw === 'pl' || raw === 'es' || raw === 'en') return raw;
  return 'en';
}

function getPlayerLocale(playerId: string): AppLocale {
  return clientsByPlayerId.get(playerId)?.locale || 'en';
}

function personalizeChatMessage(msg: ChatMessage, locale: AppLocale): ChatMessage {
  return {
    ...msg,
    text: resolveLocalizedText(msg.text, msg.translations, locale),
  };
}

function personalizeLobbyMessage(msg: LobbyMessage, locale: AppLocale): LobbyMessage {
  return {
    ...msg,
    text: resolveLocalizedText(msg.text, msg.translations, locale),
  };
}

function personalizeDirectMessage(msg: DirectMessage, locale: AppLocale): DirectMessage {
  return {
    ...msg,
    text: resolveLocalizedText(msg.text, msg.translations, locale),
  };
}

// Real-time social graph (in-memory for active server session + synced with client localStorage)
const RECENT_ACTIVITY_WINDOW_MS = 24 * 60 * 60 * 1000;
const ACTIVITY_DIR = path.resolve(__dirname, 'data');
const ACTIVITY_FILE = path.resolve(ACTIVITY_DIR, 'recent_activity.json');
const MAX_TRACKED_ACTIVITY_ENTRIES = 1000;

interface PlayerActivityRecord {
  name: string;
  lastActiveAt: number;
}

const playerLastKnownName = new Map<string, string>();
const playerLastActive = new Map<string, PlayerActivityRecord>();
let activityPersistTimer: NodeJS.Timeout | null = null;

const friendships = new Map<string, Set<string>>(); // playerId -> Set<friendId>
const pendingRequests = new Map<string, FriendRequestItem>(); // `${fromId}->${toId}` -> req
const lobbyMessages: LobbyMessage[] = [];
const seenLobbyMsgIds = new Set<string>();
const directMessages: DirectMessage[] = [];
const seenDmIds = new Set<string>();

function pruneExpiredActivity(now = Date.now()): boolean {
  let removed = false;
  for (const [id, rec] of playerLastActive.entries()) {
    if (!Number.isFinite(rec.lastActiveAt) || now - rec.lastActiveAt > RECENT_ACTIVITY_WINDOW_MS) {
      playerLastActive.delete(id);
      removed = true;
    }
  }
  if (playerLastActive.size > MAX_TRACKED_ACTIVITY_ENTRIES) {
    const sorted = Array.from(playerLastActive.entries()).sort(
      (a, b) => b[1].lastActiveAt - a[1].lastActiveAt
    );
    playerLastActive.clear();
    for (const [id, rec] of sorted.slice(0, MAX_TRACKED_ACTIVITY_ENTRIES)) {
      playerLastActive.set(id, rec);
    }
    removed = true;
  }
  return removed;
}

function writeActivityFile(): void {
  try {
    pruneExpiredActivity();
    fs.mkdirSync(ACTIVITY_DIR, { recursive: true });
    const serialized: Record<string, PlayerActivityRecord> = {};
    for (const [id, rec] of playerLastActive.entries()) {
      serialized[id] = rec;
    }
    fs.writeFileSync(ACTIVITY_FILE, JSON.stringify(serialized), 'utf8');
  } catch {
    // Non-fatal: keep running with in-memory tracking
  }
}

function schedulePersistActivity(immediate = false): void {
  if (immediate) {
    if (activityPersistTimer) {
      clearTimeout(activityPersistTimer);
      activityPersistTimer = null;
    }
    writeActivityFile();
    return;
  }
  if (activityPersistTimer) return;
  activityPersistTimer = setTimeout(() => {
    activityPersistTimer = null;
    writeActivityFile();
  }, 5000);
}

function loadRecentActivity(): void {
  const now = Date.now();
  try {
    if (fs.existsSync(ACTIVITY_FILE)) {
      const raw = JSON.parse(fs.readFileSync(ACTIVITY_FILE, 'utf8'));
      if (raw && typeof raw === 'object') {
        for (const [id, rec] of Object.entries(raw)) {
          if (!id || typeof rec !== 'object' || !rec) continue;
          const entry = rec as Partial<PlayerActivityRecord>;
          const ts = Number(entry.lastActiveAt);
          if (!Number.isFinite(ts) || now - ts > RECENT_ACTIVITY_WINDOW_MS) continue;
          const name = typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim().slice(0, 24) : 'Player';
          playerLastActive.set(id, { name, lastActiveAt: ts });
          playerLastKnownName.set(id, name);
        }
      }
    }
  } catch {
    // Ignore malformed file
  }
  try {
    const recentRegs = getRecentRegisteredPlayers(RECENT_ACTIVITY_WINDOW_MS);
    for (const reg of recentRegs) {
      const existing = playerLastActive.get(reg.playerId);
      if (!existing || reg.lastActiveAt > existing.lastActiveAt) {
        playerLastActive.set(reg.playerId, { name: reg.nickname, lastActiveAt: reg.lastActiveAt });
      }
      if (!playerLastKnownName.has(reg.playerId)) {
        playerLastKnownName.set(reg.playerId, reg.nickname);
      }
    }
  } catch {
    // Ignore registration hydration errors
  }
  pruneExpiredActivity(now);
}

function recordPlayerActivity(playerId: string, name: string, timestamp = Date.now(), persistNow = false): void {
  const id = String(playerId || '').trim();
  if (!id) return;
  const cleanName = sanitizeName(name);
  playerLastKnownName.set(id, cleanName);
  playerLastActive.set(id, { name: cleanName, lastActiveAt: timestamp });
  schedulePersistActivity(persistNow);
}

loadRecentActivity();

function addFriendEdge(a: string, b: string): void {
  if (!a || !b || a === b) return;
  if (!friendships.has(a)) friendships.set(a, new Set());
  if (!friendships.has(b)) friendships.set(b, new Set());
  friendships.get(a)!.add(b);
  friendships.get(b)!.add(a);
}

function removeFriendEdge(a: string, b: string): void {
  friendships.get(a)?.delete(b);
  friendships.get(b)?.delete(a);
}

function getClientActivity(c: ConnectedClient): {
  status: 'lobby' | 'waiting' | 'playing' | 'spectating';
  gameType?: GameType;
  roomCode?: string;
  isPrivate?: boolean;
  inVoice?: boolean;
} {
  if (!c.roomCode) return { status: 'lobby' };
  const room = rooms.get(c.roomCode);
  if (!room) return { status: 'lobby' };
  const seat = room.seats.find((s) => s.id === c.playerId);
  if (!seat) {
    const spec = room.spectators.find((s) => s.id === c.playerId);
    if (!spec) return { status: 'lobby' };
    return {
      status: 'spectating',
      gameType: room.gameType,
      roomCode: room.code,
      isPrivate: room.isPrivate,
      inVoice: false,
    };
  }
  return {
    status: room.status === 'waiting' ? 'waiting' : 'playing',
    gameType: room.gameType,
    roomCode: room.code,
    isPrivate: room.isPrivate,
    inVoice: seat.inVoice || false,
  };
}

function buildOnlineUsers(): OnlineUser[] {
  const now = Date.now();
  pruneExpiredActivity(now);
  const onlineList: OnlineUser[] = [];
  const connectedIds = new Set<string>();

  for (const c of clientsByPlayerId.values()) {
    if (c.ws.readyState !== WebSocket.OPEN) continue;
    connectedIds.add(c.playerId);
    const act = getClientActivity(c);
    onlineList.push({
      id: c.playerId,
      name: c.name,
      status: act.status,
      online: true,
      lastActiveAt: now,
      gameType: act.gameType,
      roomCode: act.isPrivate ? undefined : act.roomCode,
      inVoice: act.inVoice,
    });
  }

  onlineList.sort((a, b) => a.name.localeCompare(b.name));

  const recentList: OnlineUser[] = [];
  for (const [id, rec] of playerLastActive.entries()) {
    if (connectedIds.has(id)) continue;
    if (now - rec.lastActiveAt > RECENT_ACTIVITY_WINDOW_MS) continue;
    recentList.push({
      id,
      name: rec.name || playerLastKnownName.get(id) || 'Player',
      status: 'recent',
      online: false,
      lastActiveAt: rec.lastActiveAt,
    });
  }

  recentList.sort((a, b) => (b.lastActiveAt || 0) - (a.lastActiveAt || 0));

  return [...onlineList, ...recentList];
}

function sendSocialState(playerId: string): void {
  const client = clientsByPlayerId.get(playerId);
  if (!client || client.ws.readyState !== WebSocket.OPEN) return;

  const now = Date.now();
  const friendIds = friendships.get(playerId) || new Set<string>();
  const friends: FriendSummary[] = [];
  for (const fid of friendIds) {
    const fc = clientsByPlayerId.get(fid);
    if (fc && fc.ws.readyState === WebSocket.OPEN) {
      const act = getClientActivity(fc);
      friends.push({
        id: fid,
        name: fc.name,
        online: true,
        status: act.status,
        lastActiveAt: now,
        gameType: act.gameType,
        roomCode: act.roomCode,
      });
    } else {
      const recent = playerLastActive.get(fid);
      const recentTs = recent && now - recent.lastActiveAt <= RECENT_ACTIVITY_WINDOW_MS
        ? recent.lastActiveAt
        : undefined;
      friends.push({
        id: fid,
        name: playerLastKnownName.get(fid) || recent?.name || 'Player',
        online: false,
        status: 'offline',
        lastActiveAt: recentTs,
      });
    }
  }
  friends.sort(
    (a, b) =>
      Number(b.online) - Number(a.online) ||
      (b.lastActiveAt || 0) - (a.lastActiveAt || 0) ||
      a.name.localeCompare(b.name)
  );

  const incomingRequests: FriendRequestItem[] = [];
  const outgoingRequests: FriendRequestItem[] = [];
  for (const req of pendingRequests.values()) {
    if (req.toId === playerId) incomingRequests.push(req);
    else if (req.fromId === playerId) outgoingRequests.push(req);
  }

  const viewerLocale = client.locale || 'en';
  const relevantDms = directMessages
    .filter((m) => m.fromId === playerId || m.toId === playerId)
    .slice(-120)
    .map((m) => personalizeDirectMessage(m, viewerLocale));

  send(client.ws, {
    type: 'social:state',
    friends,
    incomingRequests,
    outgoingRequests,
    lobbyMessages: lobbyMessages.slice(-60).map((m) => personalizeLobbyMessage(m, viewerLocale)),
    directMessages: relevantDms,
  });
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function sanitizeName(raw: string): string {
  const cleaned = String(raw || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 18);
  return cleaned || 'Player';
}

function send(ws: WebSocket, event: ServerEvent): void {
  if (ws.readyState !== WebSocket.OPEN) return;
  const recipientLocale = clients.get(ws)?.locale || 'en';
  if (recipientLocale !== 'en') {
    if (event.type === 'room:error' || event.type === 'social:notice') {
      ws.send(
        JSON.stringify({
          ...event,
          message: localizeServerNotice(event.message, recipientLocale),
        })
      );
      return;
    }
    if (event.type === 'room:closed') {
      ws.send(
        JSON.stringify({
          ...event,
          reason: localizeServerNotice(event.reason, recipientLocale),
        })
      );
      return;
    }
  }
  ws.send(JSON.stringify(event));
}

function buildPublicTables(): TableSummary[] {
  const list: TableSummary[] = [];
  for (const room of rooms.values()) {
    if (room.isPrivate) continue;
    const hostSeat = room.seats.find((s) => s.id === room.hostId) || room.seats[0];
    list.push({
      code: room.code,
      tableName: room.tableName,
      gameType: room.gameType,
      hostId: room.hostId,
      hostName: hostSeat?.name || 'Host',
      playerCount: room.seats.length,
      maxPlayers: room.maxPlayers,
      spectatorCount: room.spectators.length,
      status: room.status,
      createdAt: room.createdAt,
    });
  }
  list.sort((a, b) => {
    const aWaiting = a.status === 'waiting' && a.playerCount < a.maxPlayers ? 0 : 1;
    const bWaiting = b.status === 'waiting' && b.playerCount < b.maxPlayers ? 0 : 1;
    if (aWaiting !== bWaiting) return aWaiting - bWaiting;
    return b.createdAt - a.createdAt;
  });
  return list;
}

function broadcastTables(): void {
  const tables = buildPublicTables();
  const payload = JSON.stringify({ type: 'tables:list', tables } satisfies ServerEvent);
  for (const client of clients.values()) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(payload);
    }
  }
}

function broadcastPresence(): void {
  const onlineCount = Math.max(clientsByPlayerId.size, 1);
  const users = buildOnlineUsers();
  const tables = buildPublicTables();
  const countPayload = JSON.stringify({ type: 'presence:count', onlineCount } satisfies ServerEvent);
  const usersPayload = JSON.stringify({ type: 'social:online-users', users } satisfies ServerEvent);
  const tablesPayload = JSON.stringify({ type: 'tables:list', tables } satisfies ServerEvent);
  for (const client of clients.values()) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(countPayload);
      client.ws.send(usersPayload);
      client.ws.send(tablesPayload);
    }
  }
}

function createInitialGame(gameType: GameType, playerCount: number, startingSeat = 0): InternalGame {
  const count = Math.max(2, playerCount);
  if (gameType === 'xo') {
    return {
      kind: 'xo',
      data: {
        board: createEmptyBoard(),
        turnSeat: startingSeat % 2,
        startingSeat: startingSeat % 2,
        winnerSeat: null,
        winningLine: null,
      },
    };
  }
  if (gameType === 'uno') {
    return { kind: 'uno', data: initUnoGame(count, startingSeat) };
  }
  if (gameType === 'domino') {
    return { kind: 'domino', data: initDominoGame(count) };
  }
  if (gameType === 'animals') {
    return { kind: 'animals', data: initAnimalsGame(startingSeat) };
  }
  if (gameType === 'goalball') {
    return { kind: 'goalball', data: initGoalballGame(startingSeat, false) };
  }
  if (gameType === 'tennis') {
    return { kind: 'tennis', data: initTennisGame(startingSeat, false) };
  }
  if (gameType === 'truthwheel') {
    return { kind: 'truthwheel', data: initTruthWheelGame(Math.max(2, Math.min(4, count))) };
  }
  return { kind: 'lkarta', data: initLkartaGame(count, startingSeat) };
}

function getSeatHandCount(game: InternalGame, seatIndex: number): number {
  if (game.kind === 'uno') return game.data.hands[seatIndex]?.length ?? 0;
  if (game.kind === 'domino') return game.data.hands[seatIndex]?.length ?? 0;
  if (game.kind === 'lkarta') return game.data.hands[seatIndex]?.length ?? 0;
  return 0;
}

function toGameView(game: InternalGame, seatIndex: number, viewerLocale: AppLocale = 'en'): GameViewState {
  if (game.kind === 'xo') {
    return {
      kind: 'xo',
      data: {
        board: [...game.data.board] as BoardState,
        turnSeat: game.data.turnSeat,
        startingSeat: game.data.startingSeat,
        winnerSeat: game.data.winnerSeat,
        winningLine: game.data.winningLine ? [...game.data.winningLine] : null,
      },
    };
  }
  if (game.kind === 'uno') {
    const view = toUnoView(game.data, seatIndex);
    return {
      kind: 'uno',
      data: { ...view, lastAction: localizeGameActionSummary('uno', view.lastAction, viewerLocale) },
    };
  }
  if (game.kind === 'domino') {
    const view = toDominoView(game.data, seatIndex);
    return {
      kind: 'domino',
      data: { ...view, lastAction: localizeGameActionSummary('domino', view.lastAction, viewerLocale) },
    };
  }
  if (game.kind === 'animals') {
    return { kind: 'animals', data: toAnimalsView(game.data, seatIndex, viewerLocale) };
  }
  if (game.kind === 'goalball') {
    const view = toGoalballView(game.data, seatIndex, viewerLocale);
    return {
      kind: 'goalball',
      data: { ...view, lastAction: localizeGameActionSummary('goalball', view.lastAction, viewerLocale) },
    };
  }
  if (game.kind === 'tennis') {
    const view = toTennisView(game.data, seatIndex, viewerLocale);
    return {
      kind: 'tennis',
      data: view,
    };
  }
  if (game.kind === 'truthwheel') {
    return {
      kind: 'truthwheel',
      data: toTruthWheelView(game.data, viewerLocale),
    };
  }
  const view = toLkartaView(game.data, seatIndex);
  return {
    kind: 'lkarta',
    data: { ...view, lastAction: localizeGameActionSummary('lkarta', view.lastAction, viewerLocale) },
  };
}

function mapEngineToRoomSeat(room: RoomState, engineSeat: number): number {
  return room.match.roundSeatMap[engineSeat] ?? engineSeat;
}

function mapRoomToEngineSeat(room: RoomState, roomSeat: number): number {
  if (roomSeat < 0) return -1;
  return room.match.roundSeatMap.indexOf(roomSeat);
}

function mapGameViewSeats(game: GameViewState, seatMap: number[]): GameViewState {
  if (seatMap.length === 0) return game;
  const isDefault = seatMap.every((v, i) => v === i);
  if (isDefault) return game;
  const mapIdx = (idx: number | null) =>
    idx === null ? null : (seatMap[idx] ?? idx);
  if (game.kind === 'uno') {
    return {
      kind: 'uno',
      data: {
        ...game.data,
        turnSeat: seatMap[game.data.turnSeat] ?? game.data.turnSeat,
        winnerSeat: mapIdx(game.data.winnerSeat),
        unoShoutedBy: game.data.unoShoutedBy.map((s) => seatMap[s] ?? s),
      },
    };
  }
  if (game.kind === 'domino') {
    return {
      kind: 'domino',
      data: {
        ...game.data,
        turnSeat: seatMap[game.data.turnSeat] ?? game.data.turnSeat,
        winnerSeat: mapIdx(game.data.winnerSeat),
      },
    };
  }
  if (game.kind === 'lkarta') {
    return {
      kind: 'lkarta',
      data: {
        ...game.data,
        turnSeat: seatMap[game.data.turnSeat] ?? game.data.turnSeat,
        winnerSeat: mapIdx(game.data.winnerSeat),
      },
    };
  }
  if (game.kind === 'truthwheel') {
    return {
      kind: 'truthwheel',
      data: {
        ...game.data,
        turnSeat: seatMap[game.data.turnSeat] ?? game.data.turnSeat,
        askerSeat: mapIdx(game.data.askerSeat),
        targetSeat: mapIdx(game.data.targetSeat),
        winnerSeat: mapIdx(game.data.winnerSeat),
      },
    };
  }
  return game;
}

function toSnapshotForSeat(room: RoomState, yourSeat: number, viewerLocale: AppLocale = 'en'): RoomSnapshot {
  const engineSeat = mapRoomToEngineSeat(room, yourSeat);
  const seats: RoomSeat[] = room.seats.map((s, idx) => {
    const eIdx = mapRoomToEngineSeat(room, idx);
    return {
      id: s.id,
      seatIndex: idx,
      name: s.name,
      symbol: room.gameType === 'xo' ? (idx === 0 ? 'X' : 'O') : undefined,
      isBot: s.isBot,
      connected: s.connected,
      muted: s.muted,
      inVoice: s.inVoice,
      score: s.score,
      handCount: room.status === 'waiting' || eIdx === -1 ? 0 : getSeatHandCount(room.game, eIdx),
    };
  });

  const rawGameView = toGameView(room.game, engineSeat, viewerLocale);
  const mappedGameView = mapGameViewSeats(rawGameView, room.match.roundSeatMap);

  return {
    code: room.code,
    gameType: room.gameType,
    maxPlayers: room.maxPlayers,
    hostId: room.hostId,
    status: room.status,
    round: room.match.roundNumber,
    seats,
    spectators: room.spectators.map((sp) => ({ ...sp })),
    yourSeat,
    isSpectator: yourSeat === -1,
    game: mappedGameView,
    rematchVotes: [...room.rematchVotes],
    messages: room.messages.slice(-60).map((m) => personalizeChatMessage(m, viewerLocale)),
    isPrivate: room.isPrivate,
    match: room.match,
    updatedAt: room.updatedAt,
  };
}

function broadcastRoomState(room: RoomState): void {
  room.updatedAt = Date.now();
  room.seats.forEach((seat, idx) => {
    if (seat.isBot) return;
    const client = clientsByPlayerId.get(seat.id);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      send(client.ws, {
        type: 'room:state',
        room: toSnapshotForSeat(room, idx, client.locale || 'en'),
      });
    }
  });
  room.spectators.forEach((spec) => {
    const client = clientsByPlayerId.get(spec.id);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      send(client.ws, {
        type: 'room:state',
        room: toSnapshotForSeat(room, -1, client.locale || 'en'),
      });
    }
  });
  broadcastPresence();
}

function findSeatIndex(room: RoomState, playerId: string): number {
  return room.seats.findIndex((s) => s.id === playerId);
}

function findSpectatorIndex(room: RoomState, playerId: string): number {
  return room.spectators.findIndex((s) => s.id === playerId);
}

function notifySpectatorsClosed(room: RoomState, reason: string): void {
  for (const spec of room.spectators) {
    const sc = clientsByPlayerId.get(spec.id);
    if (sc) {
      sc.roomCode = null;
      send(sc.ws, {
        type: 'room:closed',
        reason: localizeServerNotice(reason, sc.locale || 'en'),
      });
    }
  }
  room.spectators = [];
}

function clearBotTimer(room: RoomState): void {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = undefined;
  }
  if (room.goalballTimer) {
    clearInterval(room.goalballTimer);
    room.goalballTimer = undefined;
  }
  if (room.tennisTimer) {
    clearInterval(room.tennisTimer);
    room.tennisTimer = undefined;
  }
  if (room.truthWheelTimer) {
    clearInterval(room.truthWheelTimer);
    room.truthWheelTimer = undefined;
  }
}

function ensureGoalballLoop(room: RoomState): void {
  if (room.game.kind !== 'goalball') return;
  if (room.goalballTimer) return;
  let lastTick = Date.now();
  let lastBroadcast = 0;
  room.goalballTimer = setInterval(() => {
    if (room.game.kind !== 'goalball' || !rooms.has(room.code)) {
      clearBotTimer(room);
      return;
    }
    const now = Date.now();
    const dt = Math.min(0.08, Math.max(0.005, (now - lastTick) / 1000));
    lastTick = now;

    const g = room.game.data;
    const names = room.seats.map((s) => s.name);
    const botSeats = room.seats
      .map((s, idx) => (s.isBot ? idx : -1))
      .filter((idx) => idx >= 0);

    const important = stepGoalballState(g, dt, names, {
      botSeats,
      botDifficulty: 'medium',
    });

    if (g.phase === 'finished' && room.status !== 'finished') {
      finishRound(room, g.winnerSeat ?? 0);
      broadcastRoomState(room);
      return;
    }

    if (important || (g.phase === 'playing' && now - lastBroadcast >= 90)) {
      lastBroadcast = now;
      broadcastRoomState(room);
    }
  }, 50);
}

function ensureTennisLoop(room: RoomState): void {
  if (room.game.kind !== 'tennis') return;
  if (room.tennisTimer) return;
  let lastTick = Date.now();
  let lastBroadcast = 0;
  room.tennisTimer = setInterval(() => {
    if (room.game.kind !== 'tennis' || !rooms.has(room.code)) {
      clearBotTimer(room);
      return;
    }
    const now = Date.now();
    const dt = Math.min(0.08, Math.max(0.005, (now - lastTick) / 1000));
    lastTick = now;

    const g = room.game.data;
    const names = room.seats.map((s) => s.name);
    const botSeats = room.seats
      .map((s, idx) => (s.isBot ? idx : -1))
      .filter((idx) => idx >= 0);

    const important = stepTennisState(g, dt, names, {
      botSeats,
      botDifficulty: 'medium',
    });

    if (g.phase === 'finished' && room.status !== 'finished') {
      finishRound(room, g.winnerSeat ?? 0);
      broadcastRoomState(room);
      return;
    }

    if (important || (g.phase === 'playing' && now - lastBroadcast >= 85)) {
      lastBroadcast = now;
      broadcastRoomState(room);
    }
  }, 50);
}

function ensureTruthWheelLoop(room: RoomState): void {
  if (room.game.kind !== 'truthwheel') return;
  if (room.truthWheelTimer) return;
  room.truthWheelTimer = setInterval(() => {
    if (room.game.kind !== 'truthwheel' || !rooms.has(room.code)) {
      clearBotTimer(room);
      return;
    }
    const g = room.game.data;
    const names = room.seats.map((s) => s.name);
    const changed = stepTruthWheelState(g, Date.now(), names);
    if (g.winnerSeat !== null && room.status !== 'finished') {
      finishRound(room, g.winnerSeat);
      broadcastRoomState(room);
      return;
    }
    if (changed) {
      broadcastRoomState(room);
      scheduleBotTurnIfNeeded(room);
    }
  }, 350);
}

function removeFromAllQueues(playerId: string): void {
  (Object.keys(matchQueues) as GameType[]).forEach((gt) => {
    const q = matchQueues[gt];
    const idx = q.indexOf(playerId);
    if (idx !== -1) q.splice(idx, 1);
  });
}

function notifyVoicePeersLeft(room: RoomState, leftId: string): void {
  room.seats.forEach((s) => {
    if (s.isBot || s.id === leftId || !s.inVoice) return;
    const c = clientsByPlayerId.get(s.id);
    if (c && c.ws.readyState === WebSocket.OPEN) {
      send(c.ws, { type: 'rtc:peer-left', matchId: room.code, peerId: leftId });
    }
  });
}

function buildHandPointsByRoomSeat(room: RoomState): Record<number, number> | undefined {
  const map = room.match.roundSeatMap;
  const out: Record<number, number> = {};
  if (room.game.kind === 'domino') {
    room.game.data.hands.forEach((hand, eIdx) => {
      out[map[eIdx] ?? eIdx] = getDominoHandPoints(hand);
    });
    return out;
  }
  if (room.game.kind === 'uno') {
    room.game.data.hands.forEach((hand, eIdx) => {
      out[map[eIdx] ?? eIdx] = getUnoHandPoints(hand);
    });
    return out;
  }
  if (room.game.kind === 'lkarta') {
    room.game.data.hands.forEach((hand, eIdx) => {
      out[map[eIdx] ?? eIdx] = getLkartaHandPoints(hand);
    });
    return out;
  }
  return undefined;
}

function finishRound(room: RoomState, winnerEngineSeat: number | 'DRAW'): void {
  room.status = 'finished';
  clearBotTimer(room);

  const realWinner: number | 'DRAW' =
    winnerEngineSeat === 'DRAW'
      ? 'DRAW'
      : mapEngineToRoomSeat(room, winnerEngineSeat);

  // Decoupled RoundResolver -> MatchResolver
  const roundOutcome = resolveRoundOutcome({
    gameType: room.gameType,
    winnerSeat: realWinner,
    participatingSeats: [...room.match.roundSeatMap],
    handPointsBySeat: buildHandPointsByRoomSeat(room),
  });

  room.match = applyMatchResolution(
    room.match,
    roundOutcome,
    room.seats.map((s) => s.name)
  );

  // Match-level scoreboard increment only when the overall MATCH finishes
  if (
    room.match.phase === 'MATCH_END' &&
    room.match.winnerSeat !== null &&
    room.match.winnerSeat !== 'DRAW' &&
    room.seats[room.match.winnerSeat]
  ) {
    room.seats[room.match.winnerSeat].score += 1;
  }
}

function applyGameAction(room: RoomState, roomSeatIndex: number, action: GameAction): boolean {
  if (room.status !== 'playing' && action.kind !== 'goalball:restart') return false;
  const seatIndex = mapRoomToEngineSeat(room, roomSeatIndex);
  if (seatIndex === -1) return false;
  const names = room.match.roundSeatMap.map((rIdx) => room.seats[rIdx]?.name || `Player ${rIdx + 1}`);

  if (room.game.kind === 'xo' && action.kind === 'xo:move') {
    const g = room.game.data;
    if (g.winnerSeat !== null || g.turnSeat !== seatIndex) return false;
    if (!Number.isInteger(action.index) || action.index < 0 || action.index > 8) return false;
    if (g.board[action.index] !== null) return false;

    g.board[action.index] = seatIndex === 0 ? 'X' : 'O';
    const evalRes = evaluateBoard(g.board);
    if (evalRes.winner === 'DRAW') {
      g.winnerSeat = 'DRAW';
      g.winningLine = null;
      finishRound(room, 'DRAW');
    } else if (evalRes.winner) {
      g.winnerSeat = evalRes.winner === 'X' ? 0 : 1;
      g.winningLine = evalRes.winningLine;
      finishRound(room, g.winnerSeat);
    } else {
      g.turnSeat = seatIndex === 0 ? 1 : 0;
    }
    return true;
  }

  if (room.game.kind === 'uno') {
    const g = room.game.data;
    let changed = false;
    if (action.kind === 'uno:play') {
      changed = applyUnoPlay(g, seatIndex, action.cardId, action.chosenColor, names);
    } else if (action.kind === 'uno:draw') {
      changed = applyUnoDraw(g, seatIndex, names);
    } else if (action.kind === 'uno:pass') {
      changed = applyUnoPass(g, seatIndex, names);
    } else if (action.kind === 'uno:shout') {
      changed = applyUnoShout(g, seatIndex, names);
    }
    if (changed && g.winnerSeat !== null) {
      finishRound(room, g.winnerSeat);
    }
    return changed;
  }

  if (room.game.kind === 'domino') {
    const g = room.game.data;
    let changed = false;
    if (action.kind === 'domino:play') {
      changed = applyDominoPlay(g, seatIndex, action.tileId, action.end, names);
    } else if (action.kind === 'domino:draw') {
      changed = applyDominoDraw(g, seatIndex, names);
    } else if (action.kind === 'domino:pass') {
      changed = applyDominoPass(g, seatIndex, names);
    }
    if (changed && g.winnerSeat !== null) {
      finishRound(room, g.winnerSeat);
    }
    return changed;
  }

  if (room.game.kind === 'lkarta') {
    const g = room.game.data;
    let changed = false;
    if (action.kind === 'lkarta:play') {
      changed = applyLkartaPlay(g, seatIndex, action.cardId, action.chosenSuit, names);
    } else if (action.kind === 'lkarta:draw') {
      changed = applyLkartaDraw(g, seatIndex, names);
    } else if (action.kind === 'lkarta:pass') {
      changed = applyLkartaPass(g, seatIndex, names);
    }
    if (changed && g.winnerSeat !== null) {
      finishRound(room, g.winnerSeat);
    }
    return changed;
  }

  if (room.game.kind === 'animals') {
    const g = room.game.data;
    const actorId = room.seats[seatIndex]?.id || '';
    const sourceLocale = getPlayerLocale(actorId);
    let changed = false;

    if (action.kind === 'animals:select') {
      const fast = lookupFastTranslations(action.animal, 'animal', action.animalId);
      changed = applyAnimalsSelect(g, seatIndex, action.animal, names, action.animalId, fast ?? undefined);
      if (changed && !fast) {
        const expectedRound = room.round;
        void translateToAllLocales(action.animal, sourceLocale, 'animal', action.animalId).then((tr) => {
          if (room.round !== expectedRound || room.game.kind !== 'animals') return;
          if (room.game.data.secretAnimal !== g.secretAnimal) return;
          room.game.data.secretAnimalTranslations = tr;
          broadcastRoomState(room);
        });
      }
    } else if (action.kind === 'animals:ask') {
      const fast = lookupFastTranslations(action.question, 'question');
      const entryId = applyAnimalsAsk(g, seatIndex, action.question, names, sourceLocale, fast ?? undefined);
      changed = Boolean(entryId);
      if (entryId && !fast) {
        const expectedRound = room.round;
        const rawQ = g.pendingQuestion || action.question;
        void translateToAllLocales(rawQ, sourceLocale, 'question').then((tr) => {
          if (room.round !== expectedRound || room.game.kind !== 'animals') return;
          const target = room.game.data.history.find((h) => h.id === entryId && h.kind === 'question');
          if (target && target.kind === 'question') {
            target.translations = tr;
          }
          if (room.game.data.pendingQuestion === rawQ) {
            room.game.data.pendingQuestionTranslations = tr;
          }
          broadcastRoomState(room);
        });
      }
    } else if (action.kind === 'animals:answer') {
      changed = applyAnimalsAnswer(g, seatIndex, action.answer, names);
    } else if (action.kind === 'animals:guess') {
      const fast = lookupFastTranslations(action.guess, 'guess');
      const entryId = applyAnimalsGuess(g, seatIndex, action.guess, names, sourceLocale, fast ?? undefined);
      changed = Boolean(entryId);
      if (entryId && !fast) {
        const expectedRound = room.round;
        const rawGuess = action.guess;
        void translateToAllLocales(rawGuess, sourceLocale, 'guess').then((tr) => {
          if (room.round !== expectedRound || room.game.kind !== 'animals') return;
          const target = room.game.data.history.find((h) => h.id === entryId && h.kind === 'guess');
          if (target && target.kind === 'guess') {
            target.translations = tr;
            // Re-check cross-language match for custom non-catalog animals!
            if (
              !target.correct &&
              room.game.data.winnerSeat === null &&
              isAnimalGuessMatch(
                target.guess,
                room.game.data.secretAnimal,
                room.game.data.secretAnimalId,
                room.game.data.secretAnimalTranslations,
                tr
              )
            ) {
              target.correct = true;
              room.game.data.wrongGuesses = Math.max(0, room.game.data.wrongGuesses - 1);
              room.game.data.winnerSeat = seatIndex;
              room.game.data.phase = 'finished';
              room.game.data.pendingQuestion = null;
              room.game.data.pendingQuestionTranslations = null;
              room.game.data.lastAction = `${names[seatIndex] || 'Player B'} guessed "${room.game.data.secretAnimal}" and won!`;
              finishRound(room, seatIndex);
            }
          }
          broadcastRoomState(room);
        });
      }
    }
    if (changed && g.winnerSeat !== null) {
      finishRound(room, g.winnerSeat);
    }
    return changed;
  }

  if (room.game.kind === 'goalball') {
    const g = room.game.data;
    if (action.kind === 'goalball:defend') {
      const ok = applyGoalballDefend(g, seatIndex, action.lane, names);
      if (ok) ensureGoalballLoop(room);
      return ok;
    }
    if (action.kind === 'goalball:throw') {
      const ok = applyGoalballThrow(g, seatIndex, action.target, names);
      if (ok) ensureGoalballLoop(room);
      return ok;
    }
    if (action.kind === 'goalball:move') {
      const ok = applyGoalballMove(g, seatIndex, action.direction, names);
      if (ok) ensureGoalballLoop(room);
      return ok;
    }
    if (action.kind === 'goalball:start') {
      const ok = startGoalballMatch(g, names);
      if (ok) ensureGoalballLoop(room);
      return ok;
    }
    if (action.kind === 'goalball:pause') {
      return toggleGoalballPause(g);
    }
    if (action.kind === 'goalball:restart') {
      restartGoalballMatch(g);
      room.status = 'playing';
      room.rematchVotes.clear();
      ensureGoalballLoop(room);
      return true;
    }
    return false;
  }

  if (room.game.kind === 'tennis') {
    const g = room.game.data;
    if (action.kind === 'tennis:action') {
      const ok = applyTennisAction(g, seatIndex, action.action, names);
      if (ok) ensureTennisLoop(room);
      return ok;
    }
    if (action.kind === 'tennis:start') {
      const ok = startTennisMatch(g, names);
      if (ok) ensureTennisLoop(room);
      return ok;
    }
    if (action.kind === 'tennis:pause') {
      return toggleTennisPause(g);
    }
    if (action.kind === 'tennis:restart') {
      restartTennisMatch(g);
      room.status = 'playing';
      room.rematchVotes.clear();
      ensureTennisLoop(room);
      return true;
    }
    return false;
  }

  if (room.game.kind === 'truthwheel') {
    const g = room.game.data;
    if (!action.kind.startsWith('truthwheel:')) return false;
    const isHost = room.seats[roomSeatIndex]?.id === room.hostId;
    const ok = applyTruthWheelAction(
      g,
      seatIndex,
      action as TruthWheelActionInput,
      names,
      Date.now(),
      { isHost }
    );
    if (ok) {
      ensureTruthWheelLoop(room);
      if (g.winnerSeat !== null && room.status !== 'finished') {
        finishRound(room, g.winnerSeat);
      }
    }
    return ok;
  }

  return false;
}

function scheduleBotTurnIfNeeded(room: RoomState): void {
  if (room.game.kind === 'goalball') {
    ensureGoalballLoop(room);
    return;
  }
  if (room.game.kind === 'tennis') {
    ensureTennisLoop(room);
    return;
  }
  if (room.game.kind === 'truthwheel') {
    ensureTruthWheelLoop(room);
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = undefined;
    }
    if (room.status !== 'playing') return;
    const g = room.game.data;
    const activeEngineSeat =
      g.phase === 'PAIR_RESOLVED' || g.phase === 'PROMPT_SELECTION'
        ? g.askerSeat
        : g.phase === 'ANSWER_PHASE' || g.phase === 'FORFEIT_PHASE'
          ? g.targetSeat
          : null;
    if (activeEngineSeat === null) return;
    const activeRoomSeat = mapEngineToRoomSeat(room, activeEngineSeat);
    const botSeat = room.seats[activeRoomSeat];
    if (!botSeat || !botSeat.isBot) return;
    room.botTimer = setTimeout(() => {
      room.botTimer = undefined;
      if (room.status !== 'playing' || room.game.kind !== 'truthwheel') return;
      const action = chooseTruthWheelBotAction(room.game.data, activeEngineSeat);
      if (action && applyGameAction(room, activeRoomSeat, action)) {
        broadcastRoomState(room);
        scheduleBotTurnIfNeeded(room);
      }
    }, g.phase === 'ANSWER_PHASE' ? 2200 : 1200);
    return;
  }
  clearBotTimer(room);
  if (room.status !== 'playing') return;

  const turnEngineSeat = room.game.data.turnSeat;
  const turnRoomSeat = mapEngineToRoomSeat(room, turnEngineSeat);
  const activeSeat = room.seats[turnRoomSeat];
  if (!activeSeat || !activeSeat.isBot) return;

  room.botTimer = setTimeout(() => {
    room.botTimer = undefined;
    if (room.status !== 'playing' || room.game.kind === 'goalball' || room.game.kind === 'tennis' || room.game.kind === 'truthwheel') return;
    if (room.game.data.turnSeat !== turnEngineSeat) return;

    let action: GameAction | null = null;
    if (room.game.kind === 'xo') {
      const idx = chooseBotMove(room.game.data.board, turnEngineSeat === 0 ? 'X' : 'O', 'medium');
      if (idx >= 0) action = { kind: 'xo:move', index: idx };
    } else if (room.game.kind === 'uno') {
      action = chooseUnoBotAction(room.game.data, turnEngineSeat);
    } else if (room.game.kind === 'domino') {
      action = chooseDominoBotAction(room.game.data, turnEngineSeat);
    } else if (room.game.kind === 'animals') {
      action = chooseAnimalsBotAction(room.game.data, turnEngineSeat, 'en');
    } else if (room.game.kind === 'lkarta') {
      action = chooseLkartaBotAction(room.game.data, turnEngineSeat);
    }

    if (action && applyGameAction(room, turnRoomSeat, action)) {
      broadcastRoomState(room);
      scheduleBotTurnIfNeeded(room);
    }
  }, 700 + Math.floor(Math.random() * 350));
}

function startRoomMatch(room: RoomState): void {
  if (room.seats.length < 2) return;
  room.status = 'playing';
  room.round = 1;
  room.match = createMatchState(room.matchConfig, room.seats.length);
  room.rematchVotes.clear();
  room.game = createInitialGame(room.gameType, room.match.roundSeatMap.length, 0);
  broadcastRoomState(room);
  scheduleBotTurnIfNeeded(room);
}

function startRematch(room: RoomState): void {
  if (room.match.phase === 'MATCH_END') {
    // Entire match ended — reset scoreboard for a brand-new multi-round match!
    room.match = createMatchState(room.matchConfig, room.seats.length);
    room.round = 1;
  } else {
    // Advance to next round or sudden-death tie-breaker!
    room.match = advanceToNextRound(room.match);
    room.round = room.match.roundNumber;
  }
  const activeCount = Math.max(2, room.match.roundSeatMap.length);
  const nextStarter = getNextRoundStarterIndex(room.match);
  room.status = 'playing';
  room.rematchVotes.clear();
  room.game = createInitialGame(room.gameType, activeCount, nextStarter);
  broadcastRoomState(room);
  scheduleBotTurnIfNeeded(room);
}

function leaveRoom(client: ConnectedClient): void {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  if (!room) return;

  const idx = findSeatIndex(room, client.playerId);
  if (idx === -1) {
    const specIdx = findSpectatorIndex(room, client.playerId);
    if (specIdx !== -1) {
      room.spectators.splice(specIdx, 1);
      broadcastRoomState(room);
    }
    return;
  }

  const seat = room.seats[idx];
  if (seat.cleanupTimer) {
    clearTimeout(seat.cleanupTimer);
    seat.cleanupTimer = undefined;
  }

  if (seat.inVoice) {
    notifyVoicePeersLeft(room, seat.id);
  }

  const humansRemaining = room.seats.filter((s) => !s.isBot && s.id !== client.playerId);

  if (humansRemaining.length === 0) {
    clearBotTimer(room);
    room.seats.forEach((s) => {
      if (s.cleanupTimer) clearTimeout(s.cleanupTimer);
    });
    notifySpectatorsClosed(room, 'This match has ended.');
    rooms.delete(room.code);
    broadcastTables();
    return;
  }

  if (room.status === 'waiting') {
    room.seats.splice(idx, 1);
    if (room.hostId === client.playerId) {
      room.hostId = humansRemaining[0].id;
    }
    broadcastRoomState(room);
    return;
  }

  // Mid-match disconnect handling: FORFEIT vs BOT_REPLACE
  if (room.match.config.disconnectPolicy === DisconnectPolicy.FORFEIT && room.status === 'playing') {
    room.match = applyMatchForfeitDisconnect(room.match, idx, seat.name);
    if (room.match.phase === 'MATCH_END') {
      room.status = 'finished';
      clearBotTimer(room);
      if (
        room.match.winnerSeat !== null &&
        room.match.winnerSeat !== 'DRAW' &&
        room.seats[room.match.winnerSeat]
      ) {
        room.seats[room.match.winnerSeat].score += 1;
      }
      if (room.hostId === client.playerId) room.hostId = humansRemaining[0].id;
      broadcastRoomState(room);
      return;
    }
  }

  // If a human leaves mid-game in a 3-4 player room, replace their seat with a bot so the others can keep playing!
  if (room.gameType !== 'xo' && room.gameType !== 'animals' && room.gameType !== 'goalball' && room.gameType !== 'tennis' && room.seats.length > 2) {
    seat.isBot = true;
    seat.connected = true;
    seat.inVoice = false;
    seat.muted = false;
    seat.name = `${seat.name} (Bot)`;
    if (room.hostId === client.playerId) {
      room.hostId = humansRemaining[0].id;
    }
    broadcastRoomState(room);
    scheduleBotTurnIfNeeded(room);
    return;
  }

  // In 2-player rooms, close the room gracefully
  clearBotTimer(room);
  humansRemaining.forEach((h) => {
    const hc = clientsByPlayerId.get(h.id);
    if (hc) {
      hc.roomCode = null;
      send(hc.ws, {
        type: 'room:closed',
        reason: localizeServerNotice(`${client.name} left the match.`, hc.locale || 'en'),
      });
    }
  });
  notifySpectatorsClosed(room, `${client.name} left the match.`);
  rooms.delete(room.code);
  broadcastTables();
}

function createRoom(
  host: ConnectedClient,
  gameType: GameType,
  requestedMax: number,
  isPrivate: boolean,
  requestedName?: string,
  requestedMatchConfig?: Partial<RoomMatchConfig>
): RoomState {
  const meta = GAME_CATALOG[gameType];
  const clampedMax = Math.max(meta.minPlayers, Math.min(meta.maxPlayers, requestedMax || meta.defaultMaxPlayers));
  const matchConfig = normalizeMatchConfig(gameType, requestedMatchConfig);
  const code = generateRoomCode();
  const cleanedTableName = String(requestedName || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 32);
  const now = Date.now();
  const room: RoomState = {
    code,
    tableName: cleanedTableName || `${host.name}'s ${meta.name} Table`,
    gameType,
    maxPlayers: clampedMax,
    hostId: host.playerId,
    isPrivate,
    status: 'waiting',
    round: 1,
    seats: [
      {
        id: host.playerId,
        name: host.name,
        isBot: false,
        connected: true,
        muted: false,
        inVoice: false,
        score: 0,
      },
    ],
    spectators: [],
    game: createInitialGame(gameType, 2, 0),
    matchConfig,
    match: createMatchState(matchConfig, 2),
    rematchVotes: new Set(),
    messages: [],
    seenMessageIds: new Set(),
    seenActionIds: new Set(),
    createdAt: now,
    updatedAt: now,
  };
  rooms.set(code, room);
  host.roomCode = code;
  return room;
}

function tryMatchmaking(gameType: GameType): void {
  const q = matchQueues[gameType];
  for (let i = q.length - 1; i >= 0; i--) {
    const c = clientsByPlayerId.get(q[i]);
    if (!c || c.ws.readyState !== WebSocket.OPEN || c.roomCode) {
      q.splice(i, 1);
    }
  }

  // First try filling an open public waiting room for the same game
  for (const room of rooms.values()) {
    if (
      !room.isPrivate &&
      room.gameType === gameType &&
      room.status === 'waiting' &&
      room.seats.length < room.maxPlayers &&
      q.length > 0
    ) {
      while (q.length > 0 && room.seats.length < room.maxPlayers) {
        const pid = q.shift()!;
        const c = clientsByPlayerId.get(pid);
        if (!c) continue;
        room.seats.push({
          id: c.playerId,
          name: c.name,
          isBot: false,
          connected: true,
          muted: false,
          inVoice: false,
          score: 0,
        });
        c.roomCode = room.code;
        send(c.ws, { type: 'queue:status', queued: false, gameType, waitingCount: q.length });
      }
      if ((room.gameType === 'xo' || room.gameType === 'animals' || room.gameType === 'goalball' || room.gameType === 'tennis') && room.seats.length === 2) {
        startRoomMatch(room);
      } else {
        broadcastRoomState(room);
      }
    }
  }

  while (q.length >= 2) {
    const idA = q.shift()!;
    const idB = q.shift()!;
    const clientA = clientsByPlayerId.get(idA);
    const clientB = clientsByPlayerId.get(idB);
    if (!clientA || !clientB) continue;

    const meta = GAME_CATALOG[gameType];
    const room = createRoom(clientA, gameType, meta.maxPlayers, false);
    room.seats.push({
      id: clientB.playerId,
      name: clientB.name,
      isBot: false,
      connected: true,
      muted: false,
      inVoice: false,
      score: 0,
    });
    clientB.roomCode = room.code;

    send(clientA.ws, { type: 'queue:status', queued: false, gameType, waitingCount: q.length });
    send(clientB.ws, { type: 'queue:status', queued: false, gameType, waitingCount: q.length });

    // Start immediately so players jump right in (in XO it's full; in 4p games host can still wait or start anytime)
    startRoomMatch(room);
  }
}

function handleClientEvent(client: ConnectedClient, event: ClientEvent): void {
  switch (event.type) {
    case 'ping': {
      send(client.ws, { type: 'pong' });
      return;
    }

    case 'session:init': {
      const requestedId = String(event.playerId || '').trim().slice(0, 64);
      const nextId = requestedId || client.playerId;

      if (clientsByPlayerId.get(client.playerId) === client) {
        clientsByPlayerId.delete(client.playerId);
      }

      const existing = clientsByPlayerId.get(nextId);
      if (existing && existing !== client) {
        if (existing.roomCode && !client.roomCode) {
          client.roomCode = existing.roomCode;
        }
        try {
          existing.ws.close(4001, 'Replaced by newer connection');
        } catch {
          // ignore
        }
      }

      client.playerId = nextId;
      client.name = sanitizeName(event.name);
      if (event.locale) client.locale = sanitizeLocale(event.locale);
      recordPlayerActivity(nextId, client.name, Date.now(), false);
      clientsByPlayerId.set(nextId, client);

      send(client.ws, {
        type: 'session:ready',
        playerId: client.playerId,
        onlineCount: Math.max(clientsByPlayerId.size, 1),
      });

      for (const room of rooms.values()) {
        const idx = findSeatIndex(room, client.playerId);
        if (idx !== -1) {
          const seat = room.seats[idx];
          seat.name = client.name;
          seat.connected = true;
          if (seat.cleanupTimer) {
            clearTimeout(seat.cleanupTimer);
            seat.cleanupTimer = undefined;
          }
          client.roomCode = room.code;
          broadcastRoomState(room);
          // Restore room-bound audio channel peers seamlessly after brief WS reconnect
          if (seat.inVoice) {
            const existingPeers = room.seats
              .filter((s) => !s.isBot && s.id !== seat.id && s.inVoice)
              .map((s) => ({
                id: s.id,
                name: s.name,
                muted: s.muted,
                micEnabled: !s.muted,
              }));
            send(client.ws, { type: 'rtc:peers', matchId: room.code, peers: existingPeers });
          }
          break;
        }
        const specIdx = findSpectatorIndex(room, client.playerId);
        if (specIdx !== -1) {
          room.spectators[specIdx].name = client.name;
          room.spectators[specIdx].connected = true;
          client.roomCode = room.code;
          broadcastRoomState(room);
          break;
        }
      }

      broadcastPresence();
      sendSocialState(client.playerId);
      // Update online friend status for this user's friends
      const fset = friendships.get(client.playerId);
      if (fset) {
        for (const fid of fset) sendSocialState(fid);
      }
      return;
    }

    case 'session:locale': {
      client.locale = sanitizeLocale(event.locale);
      if (client.roomCode) {
        const room = rooms.get(client.roomCode);
        if (room) {
          const idx = findSeatIndex(room, client.playerId);
          if (idx !== -1) {
            send(client.ws, {
              type: 'room:state',
              room: toSnapshotForSeat(room, idx, client.locale),
            });
          } else if (findSpectatorIndex(room, client.playerId) !== -1) {
            send(client.ws, {
              type: 'room:state',
              room: toSnapshotForSeat(room, -1, client.locale),
            });
          }
        }
      }
      sendSocialState(client.playerId);
      return;
    }

    case 'queue:join': {
      const gameType: GameType = GAME_CATALOG[event.gameType] ? event.gameType : 'xo';
      if (client.roomCode) leaveRoom(client);
      removeFromAllQueues(client.playerId);
      matchQueues[gameType].push(client.playerId);
      send(client.ws, {
        type: 'queue:status',
        queued: true,
        gameType,
        waitingCount: matchQueues[gameType].length,
      });
      tryMatchmaking(gameType);
      return;
    }

    case 'queue:leave': {
      removeFromAllQueues(client.playerId);
      send(client.ws, {
        type: 'queue:status',
        queued: false,
        gameType: 'xo',
        waitingCount: 0,
      });
      return;
    }

    case 'room:create': {
      const gameType: GameType = GAME_CATALOG[event.gameType] ? event.gameType : 'xo';
      removeFromAllQueues(client.playerId);
      if (client.roomCode) leaveRoom(client);
      const isPrivate = Boolean(event.isPrivate);
      const room = createRoom(
        client,
        gameType,
        event.maxPlayers,
        isPrivate,
        event.tableName,
        event.matchConfig
      );
      recordPlayerActivity(client.playerId, client.name);
      broadcastRoomState(room);
      broadcastTables();
      return;
    }

    case 'tables:refresh': {
      send(client.ws, { type: 'tables:list', tables: buildPublicTables() });
      return;
    }

    case 'room:join': {
      const code = String(event.code || '').trim().toUpperCase();
      if (!code || code.length < 4) {
        send(client.ws, { type: 'room:error', message: 'Enter a valid 6-character room code.' });
        return;
      }
      const room = rooms.get(code);
      if (!room) {
        send(client.ws, { type: 'room:error', message: `Room ${code} was not found.` });
        return;
      }

      removeFromAllQueues(client.playerId);

      const existingIdx = findSeatIndex(room, client.playerId);
      if (existingIdx !== -1) {
        const seat = room.seats[existingIdx];
        seat.connected = true;
        seat.name = client.name;
        if (seat.cleanupTimer) {
          clearTimeout(seat.cleanupTimer);
          seat.cleanupTimer = undefined;
        }
        client.roomCode = room.code;
        broadcastRoomState(room);
        return;
      }

      if (room.status !== 'waiting') {
        send(client.ws, { type: 'room:error', message: `Room ${code} has already started.` });
        return;
      }

      if (room.seats.length >= room.maxPlayers) {
        send(client.ws, { type: 'room:error', message: `Room ${code} is already full.` });
        return;
      }

      if (client.roomCode && client.roomCode !== room.code) {
        leaveRoom(client);
      }

      // If switching from spectator to player at this same table, remove spectator entry first
      const prevSpecIdx = findSpectatorIndex(room, client.playerId);
      if (prevSpecIdx !== -1) {
        room.spectators.splice(prevSpecIdx, 1);
      }

      room.seats.push({
        id: client.playerId,
        name: client.name,
        isBot: false,
        connected: true,
        muted: false,
        inVoice: false,
        score: 0,
      });
      client.roomCode = room.code;

      // Auto-start 2-player rooms as soon as second player joins
      if ((room.gameType === 'xo' || room.gameType === 'animals' || room.gameType === 'goalball' || room.gameType === 'tennis') && room.seats.length === 2) {
        startRoomMatch(room);
      } else {
        broadcastRoomState(room);
      }
      return;
    }

    case 'room:spectate': {
      const code = String(event.code || '').trim().toUpperCase();
      if (!code || code.length < 4) {
        send(client.ws, { type: 'room:error', message: 'Enter a valid 6-character room code.' });
        return;
      }
      const room = rooms.get(code);
      if (!room) {
        send(client.ws, { type: 'room:error', message: `Room ${code} was not found.` });
        return;
      }

      removeFromAllQueues(client.playerId);

      // Keep seated players in their own seat instead of demoting them to spectator
      const existingSeatIdx = findSeatIndex(room, client.playerId);
      if (existingSeatIdx !== -1) {
        const seat = room.seats[existingSeatIdx];
        seat.connected = true;
        seat.name = client.name;
        client.roomCode = room.code;
        broadcastRoomState(room);
        return;
      }

      if (client.roomCode && client.roomCode !== room.code) {
        leaveRoom(client);
      }

      const existingSpecIdx = findSpectatorIndex(room, client.playerId);
      if (existingSpecIdx !== -1) {
        room.spectators[existingSpecIdx].name = client.name;
        room.spectators[existingSpecIdx].connected = true;
      } else {
        room.spectators.push({
          id: client.playerId,
          name: client.name,
          connected: true,
        });
      }
      client.roomCode = room.code;
      broadcastRoomState(room);
      return;
    }

    case 'room:add-bot': {
      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room || room.status !== 'waiting') return;
      if (room.hostId !== client.playerId) return;
      if (room.seats.length >= room.maxPlayers) return;

      const botIdx = room.seats.filter((s) => s.isBot).length;
      const botName = BOT_NAMES[botIdx % BOT_NAMES.length];
      room.seats.push({
        id: `bot-${room.code}-${Date.now()}-${botIdx}`,
        name: botName,
        isBot: true,
        connected: true,
        muted: false,
        inVoice: false,
        score: 0,
      });
      broadcastRoomState(room);
      return;
    }

    case 'room:fill-bots': {
      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room || room.status !== 'waiting') return;
      if (room.hostId !== client.playerId) return;
      while (room.seats.length < room.maxPlayers) {
        const botIdx = room.seats.filter((s) => s.isBot).length;
        const botName = BOT_NAMES[botIdx % BOT_NAMES.length];
        room.seats.push({
          id: `bot-${room.code}-${Date.now()}-${botIdx}`,
          name: botName,
          isBot: true,
          connected: true,
          muted: false,
          inVoice: false,
          score: 0,
        });
      }
      broadcastRoomState(room);
      return;
    }

    case 'room:remove-bot': {
      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room || room.status !== 'waiting') return;
      if (room.hostId !== client.playerId) return;
      const target = room.seats[event.seatIndex];
      if (!target || !target.isBot) return;
      room.seats.splice(event.seatIndex, 1);
      broadcastRoomState(room);
      return;
    }

    case 'room:invite-friend': {
      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      const targetId = String(event.targetId || '').trim();
      if (!targetId || targetId === client.playerId) return;
      const target = clientsByPlayerId.get(targetId);
      const isSpectate = room.status !== 'waiting' || room.seats.length >= room.maxPlayers;
      if (!target || target.ws.readyState !== WebSocket.OPEN) {
        const targetName =
          playerLastKnownName.get(targetId) || playerLastActive.get(targetId)?.name || 'Player';
        const gameName = GAME_CATALOG[room.gameType]?.name || room.gameType;
        const inviteText = `Invited you to join ${gameName} at table ${room.code}.`;
        const dm: DirectMessage = {
          id: `dm-inv-${client.playerId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fromId: client.playerId,
          fromName: client.name,
          toId: targetId,
          text: inviteText,
          sourceLocale: 'en',
          timestamp: Date.now(),
        };
        directMessages.push(dm);
        if (directMessages.length > 300) directMessages.shift();
        send(client.ws, {
          type: 'dm:message',
          message: personalizeDirectMessage(dm, client.locale || 'en'),
        });
        send(client.ws, {
          type: 'social:notice',
          message: `Sent a table invite to ${targetName} via Messages (currently offline).`,
        });
        return;
      }
      send(target.ws, {
        type: 'room:invite-received',
        invite: {
          id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fromId: client.playerId,
          fromName: client.name,
          roomCode: room.code,
          gameType: room.gameType,
          isSpectate,
          timestamp: Date.now(),
        },
      });
      send(client.ws, {
        type: 'social:notice',
        message: `Invited ${target.name} to room ${room.code}.`,
      });
      return;
    }

    case 'room:start': {
      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room || room.status !== 'waiting') return;
      if (room.hostId !== client.playerId) return;
      if (room.seats.length < 2) {
        send(client.ws, { type: 'room:error', message: 'Need at least 2 players (or add a bot) to start.' });
        return;
      }
      startRoomMatch(room);
      return;
    }

    case 'room:leave': {
      removeFromAllQueues(client.playerId);
      leaveRoom(client);
      return;
    }

    case 'game:action': {
      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      const seatIndex = findSeatIndex(room, client.playerId);
      if (seatIndex === -1) return;

      // Idempotent deduplication prevents queued retries after reconnect from double-applying
      if (event.actionId) {
        const aid = String(event.actionId).slice(0, 96);
        if (room.seenActionIds.has(aid)) return;
        room.seenActionIds.add(aid);
        if (room.seenActionIds.size > 400) {
          const oldest = room.seenActionIds.values().next().value;
          if (oldest) room.seenActionIds.delete(oldest);
        }
      }

      if (applyGameAction(room, seatIndex, event.action)) {
        recordPlayerActivity(client.playerId, client.name);
        broadcastRoomState(room);
        scheduleBotTurnIfNeeded(room);
      }
      return;
    }

    case 'game:rematch': {
      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room || room.status !== 'finished') return;
      const seatIndex = findSeatIndex(room, client.playerId);
      if (seatIndex === -1) return;

      room.rematchVotes.add(client.playerId);
      const humanIds = room.seats.filter((s) => !s.isBot).map((s) => s.id);
      if (humanIds.every((id) => room.rematchVotes.has(id))) {
        startRematch(room);
      } else {
        broadcastRoomState(room);
      }
      return;
    }

    case 'chat:send': {
      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      const seatIndex = findSeatIndex(room, client.playerId);
      const isSpectator = seatIndex === -1 && findSpectatorIndex(room, client.playerId) !== -1;
      if (seatIndex === -1 && !isSpectator) return;

      const text = String(event.text || '')
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim()
        .slice(0, 220);
      if (!text) return;

      const msgId = String(event.id || `${client.playerId}-${Date.now()}`).slice(0, 80);
      if (room.seenMessageIds.has(msgId)) return;
      room.seenMessageIds.add(msgId);
      recordPlayerActivity(client.playerId, client.name);

      const sourceLocale = event.locale ? sanitizeLocale(event.locale) : client.locale || 'en';
      const fastTranslations = lookupFastTranslations(text, 'chat');
      const message: ChatMessage = {
        id: msgId,
        senderId: client.playerId,
        senderName: client.name,
        senderSeat: seatIndex,
        text,
        sourceLocale,
        translations: fastTranslations ?? undefined,
        timestamp: Date.now(),
      };
      room.messages.push(message);
      if (room.messages.length > 80) room.messages.shift();

      const deliverChat = (type: 'chat:message' | 'chat:update', msg: ChatMessage) => {
        room.seats.forEach((s) => {
          if (s.isBot) return;
          const target = clientsByPlayerId.get(s.id);
          if (target && target.ws.readyState === WebSocket.OPEN) {
            send(target.ws, {
              type,
              message: personalizeChatMessage(msg, target.locale || 'en'),
            });
          }
        });
        room.spectators.forEach((sp) => {
          const target = clientsByPlayerId.get(sp.id);
          if (target && target.ws.readyState === WebSocket.OPEN) {
            send(target.ws, {
              type,
              message: personalizeChatMessage(msg, target.locale || 'en'),
            });
          }
        });
      };

      deliverChat('chat:message', message);

      if (!fastTranslations) {
        void translateToAllLocales(text, sourceLocale, 'chat').then((tr) => {
          message.translations = tr;
          deliverChat('chat:update', message);
        });
      }
      return;
    }

    case 'voice:emote': {
      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      const isSeated = findSeatIndex(room, client.playerId) !== -1;
      const isSpectator = !isSeated && findSpectatorIndex(room, client.playerId) !== -1;
      if (!isSeated && !isSpectator) return;

      const text = String(event.text || '')
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim()
        .slice(0, 120);
      if (!text) return;
      const role = String(event.role || 'announcer').slice(0, 24);
      const sourceLocale = event.locale ? sanitizeLocale(event.locale) : client.locale || 'en';
      const timestamp = Date.now();
      const preset = lookupPresetReaction(event.reactionId) || lookupPresetReaction(text);

      const sendEmote = (tr?: LocalizedText) => {
        const recipients = [
          ...room.seats.filter((s) => !s.isBot).map((s) => s.id),
          ...room.spectators.map((sp) => sp.id),
        ];
        recipients.forEach((rid) => {
          const target = clientsByPlayerId.get(rid);
          if (target && target.ws.readyState === WebSocket.OPEN) {
            const targetLocale = target.locale || 'en';
            send(target.ws, {
              type: 'voice:emote',
              fromId: client.playerId,
              fromName: client.name,
              text: resolveLocalizedText(text, tr, targetLocale),
              role,
              sourceLocale,
              translations: tr,
              timestamp,
            });
          }
        });
      };

      if (preset) {
        sendEmote(preset);
      } else {
        void translateToAllLocales(text, sourceLocale, 'reaction').then(sendEmote);
      }
      return;
    }

    case 'social:sync': {
      if (Array.isArray(event.knownFriends)) {
        for (const f of event.knownFriends) {
          if (!f?.id || typeof f.id !== 'string' || f.id === client.playerId) continue;
          const cleanName = sanitizeName(f.name || 'Player');
          if (!playerLastKnownName.has(f.id)) playerLastKnownName.set(f.id, cleanName);
          addFriendEdge(client.playerId, f.id);
        }
      }
      sendSocialState(client.playerId);
      send(client.ws, { type: 'social:online-users', users: buildOnlineUsers() });
      return;
    }

    case 'lobby:send': {
      const text = String(event.text || '')
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim()
        .slice(0, 240);
      if (!text) return;
      const msgId = String(event.id || `${client.playerId}-${Date.now()}`).slice(0, 80);
      if (seenLobbyMsgIds.has(msgId)) return;
      seenLobbyMsgIds.add(msgId);
      recordPlayerActivity(client.playerId, client.name);
      const sourceLocale = event.locale ? sanitizeLocale(event.locale) : client.locale || 'en';
      const fastTranslations = lookupFastTranslations(text, 'chat');
      const message: LobbyMessage = {
        id: msgId,
        senderId: client.playerId,
        senderName: client.name,
        text,
        sourceLocale,
        translations: fastTranslations ?? undefined,
        timestamp: Date.now(),
      };
      lobbyMessages.push(message);
      if (lobbyMessages.length > 80) lobbyMessages.shift();

      const deliverLobby = (type: 'lobby:message' | 'lobby:update', msg: LobbyMessage) => {
        for (const c of clients.values()) {
          if (c.ws.readyState === WebSocket.OPEN) {
            send(c.ws, {
              type,
              message: personalizeLobbyMessage(msg, c.locale || 'en'),
            });
          }
        }
      };

      deliverLobby('lobby:message', message);

      if (!fastTranslations) {
        void translateToAllLocales(text, sourceLocale, 'chat').then((tr) => {
          message.translations = tr;
          deliverLobby('lobby:update', message);
        });
      }
      return;
    }

    case 'friend:request': {
      const targetId = String(event.targetId || '').trim();
      if (!targetId || targetId === client.playerId) return;
      const target = clientsByPlayerId.get(targetId);
      const targetName = target?.name || playerLastKnownName.get(targetId) || 'Player';
      if (friendships.get(client.playerId)?.has(targetId)) {
        send(client.ws, { type: 'social:notice', message: `You are already friends with ${targetName}.` });
        return;
      }
      // If they already sent us a request, accept it immediately!
      const reverseKey = `${targetId}->${client.playerId}`;
      if (pendingRequests.has(reverseKey)) {
        pendingRequests.delete(reverseKey);
        addFriendEdge(client.playerId, targetId);
        sendSocialState(client.playerId);
        sendSocialState(targetId);
        send(client.ws, { type: 'social:notice', message: `You and ${targetName} are now friends.` });
        if (target) send(target.ws, { type: 'social:notice', message: `${client.name} accepted your friend request.` });
        return;
      }
      const key = `${client.playerId}->${targetId}`;
      if (pendingRequests.has(key)) return;
      pendingRequests.set(key, {
        fromId: client.playerId,
        fromName: client.name,
        toId: targetId,
        toName: targetName,
        createdAt: Date.now(),
      });
      sendSocialState(client.playerId);
      sendSocialState(targetId);
      send(client.ws, { type: 'social:notice', message: `Friend request sent to ${targetName}.` });
      if (target) send(target.ws, { type: 'social:notice', message: `${client.name} sent you a friend request.` });
      return;
    }

    case 'friend:respond': {
      const fromId = String(event.fromId || '').trim();
      const key = `${fromId}->${client.playerId}`;
      const req = pendingRequests.get(key);
      if (!req) return;
      pendingRequests.delete(key);
      if (event.accept) {
        addFriendEdge(client.playerId, fromId);
        send(client.ws, { type: 'social:notice', message: `You are now friends with ${req.fromName}.` });
        const sender = clientsByPlayerId.get(fromId);
        if (sender) send(sender.ws, { type: 'social:notice', message: `${client.name} accepted your friend request!` });
      }
      sendSocialState(client.playerId);
      sendSocialState(fromId);
      return;
    }

    case 'friend:remove': {
      const targetId = String(event.targetId || '').trim();
      if (!targetId) return;
      removeFriendEdge(client.playerId, targetId);
      pendingRequests.delete(`${client.playerId}->${targetId}`);
      pendingRequests.delete(`${targetId}->${client.playerId}`);
      sendSocialState(client.playerId);
      sendSocialState(targetId);
      return;
    }

    case 'dm:send': {
      const toId = String(event.toId || '').trim();
      if (!toId || toId === client.playerId) return;
      const text = String(event.text || '')
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim()
        .slice(0, 260);
      if (!text) return;
      const msgId = String(event.id || `dm-${client.playerId}-${Date.now()}`).slice(0, 80);
      if (seenDmIds.has(msgId)) return;
      seenDmIds.add(msgId);
      recordPlayerActivity(client.playerId, client.name);
      const sourceLocale = event.locale ? sanitizeLocale(event.locale) : client.locale || 'en';
      const fastTranslations = lookupFastTranslations(text, 'chat');
      const message: DirectMessage = {
        id: msgId,
        fromId: client.playerId,
        fromName: client.name,
        toId,
        text,
        sourceLocale,
        translations: fastTranslations ?? undefined,
        timestamp: Date.now(),
      };
      directMessages.push(message);
      if (directMessages.length > 300) directMessages.shift();

      const deliverDm = (type: 'dm:message' | 'dm:update', msg: DirectMessage) => {
        send(client.ws, { type, message: personalizeDirectMessage(msg, client.locale || 'en') });
        const target = clientsByPlayerId.get(toId);
        if (target && target.ws.readyState === WebSocket.OPEN) {
          send(target.ws, { type, message: personalizeDirectMessage(msg, target.locale || 'en') });
        }
      };

      deliverDm('dm:message', message);
      if (!fastTranslations) {
        void translateToAllLocales(text, sourceLocale, 'chat').then((tr) => {
          message.translations = tr;
          deliverDm('dm:update', message);
        });
      }
      return;
    }

    // Direct room-bound WebRTC audio channel (no invite/accept/reject handshake)
    case 'rtc:join': {
      if (!client.roomCode || event.matchId !== client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      const seatIndex = findSeatIndex(room, client.playerId);
      if (seatIndex === -1) return;
      const self = room.seats[seatIndex];
      const wasAlreadyInVoice = self.inVoice;
      self.inVoice = true;
      if (!event.rejoin || typeof event.micEnabled === 'boolean') {
        self.muted = !event.micEnabled;
      }

      const existingPeers = room.seats
        .filter((s) => !s.isBot && s.id !== self.id && s.inVoice)
        .map((s) => ({
          id: s.id,
          name: s.name,
          muted: s.muted,
          micEnabled: !s.muted,
        }));

      send(client.ws, { type: 'rtc:peers', matchId: room.code, peers: existingPeers });

      // Notify connected peers in the same match channel immediately (no approval needed)
      if (!event.rejoin || !wasAlreadyInVoice) {
        existingPeers.forEach((peer) => {
          const target = clientsByPlayerId.get(peer.id);
          if (target && target.ws.readyState === WebSocket.OPEN) {
            send(target.ws, {
              type: 'rtc:peer-joined',
              matchId: room.code,
              peer: {
                id: self.id,
                name: self.name,
                muted: self.muted,
                micEnabled: !self.muted,
              },
            });
          }
        });
      }

      broadcastRoomState(room);
      return;
    }

    case 'rtc:leave': {
      if (!client.roomCode || event.matchId !== client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      const seatIndex = findSeatIndex(room, client.playerId);
      if (seatIndex === -1) return;
      const self = room.seats[seatIndex];
      self.inVoice = false;
      self.muted = false;
      notifyVoicePeersLeft(room, self.id);
      broadcastRoomState(room);
      return;
    }

    case 'rtc:mute-state': {
      if (!client.roomCode || event.matchId !== client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      const seatIndex = findSeatIndex(room, client.playerId);
      if (seatIndex === -1) return;
      const micEnabled =
        typeof event.micEnabled === 'boolean' ? event.micEnabled : !event.muted;
      const muted = !micEnabled;
      room.seats[seatIndex].muted = muted;

      room.seats.forEach((s) => {
        if (s.isBot || s.id === client.playerId || !s.inVoice) return;
        const target = clientsByPlayerId.get(s.id);
        if (target && target.ws.readyState === WebSocket.OPEN) {
          send(target.ws, {
            type: 'rtc:mute-state',
            matchId: room.code,
            fromId: client.playerId,
            muted,
            micEnabled,
          });
        }
      });
      return;
    }

    case 'rtc:offer':
    case 'rtc:answer':
    case 'rtc:ice-candidate': {
      if (!client.roomCode || event.matchId !== client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      if (findSeatIndex(room, client.playerId) === -1) return;
      if (findSeatIndex(room, event.targetId) === -1) return;
      const target = clientsByPlayerId.get(event.targetId);
      if (!target || target.ws.readyState !== WebSocket.OPEN) return;

      if (event.type === 'rtc:offer') {
        send(target.ws, {
          type: 'rtc:offer',
          matchId: room.code,
          fromId: client.playerId,
          sdp: event.sdp,
        });
      } else if (event.type === 'rtc:answer') {
        send(target.ws, {
          type: 'rtc:answer',
          matchId: room.code,
          fromId: client.playerId,
          sdp: event.sdp,
        });
      } else {
        send(target.ws, {
          type: 'rtc:ice-candidate',
          matchId: room.code,
          fromId: client.playerId,
          candidate: event.candidate,
        });
      }
      return;
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/status', (_req, res) => {
    const publicTables = buildPublicTables();
    res.json({
      name: 'Resonance',
      games: Object.keys(GAME_CATALOG),
      onlinePlayers: clientsByPlayerId.size,
      activeRooms: rooms.size,
      openTables: publicTables.filter((tb) => tb.status === 'waiting' && tb.playerCount < tb.maxPlayers).length,
      emailNotificationsConfigured: isEmailDeliveryConfigured(),
    });
  });

  app.get('/api/auth/config', (_req, res) => {
    res.json(getAuthProviderConfig());
  });

  app.get('/api/player/check-nickname', (req, res) => {
    const rawName = String(req.query?.name || '').trim();
    const excludeId = String(req.query?.playerId || '').trim();
    if (rawName.length < 2) {
      res.json({ available: false, reason: 'too_short' });
      return;
    }
    res.json({ available: !isNicknameTaken(rawName, excludeId) });
  });

  app.post('/api/auth/otp/send', async (req, res) => {
    try {
      const forwarded = req.headers['x-forwarded-for'];
      const clientIp = Array.isArray(forwarded)
        ? forwarded[0]
        : typeof forwarded === 'string'
          ? forwarded.split(',')[0].trim()
          : req.socket?.remoteAddress || 'unknown';
      if (isRateLimited(clientIp)) {
        res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
        return;
      }
      const result = await createAndSendOtpChallenge(String(req.body?.phone || ''));
      res.json(result);
    } catch (err) {
      const explicitStatus = (err as { statusCode?: number })?.statusCode;
      res.status(explicitStatus || 500).json({
        error: err instanceof Error ? err.message : 'Could not send verification code.',
      });
    }
  });

  app.post('/api/auth/otp/verify', (req, res) => {
    try {
      const forwarded = req.headers['x-forwarded-for'];
      const clientIp = Array.isArray(forwarded)
        ? forwarded[0]
        : typeof forwarded === 'string'
          ? forwarded.split(',')[0].trim()
          : req.socket?.remoteAddress || 'unknown';
      if (isRateLimited(clientIp)) {
        res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
        return;
      }
      const result = verifyOtpChallenge(req.body?.challengeId, req.body?.code);
      res.json(result);
    } catch (err) {
      const explicitStatus = (err as { statusCode?: number })?.statusCode;
      res.status(explicitStatus || 400).json({
        error: err instanceof Error ? err.message : 'Invalid verification code.',
      });
    }
  });

  app.post('/api/auth/sso/google', async (req, res) => {
    try {
      const forwarded = req.headers['x-forwarded-for'];
      const clientIp = Array.isArray(forwarded)
        ? forwarded[0]
        : typeof forwarded === 'string'
          ? forwarded.split(',')[0].trim()
          : req.socket?.remoteAddress || 'unknown';
      if (isRateLimited(clientIp)) {
        res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
        return;
      }
      const result = await verifyGoogleIdToken(req.body?.idToken);
      res.json(result);
    } catch (err) {
      const explicitStatus = (err as { statusCode?: number })?.statusCode;
      res.status(explicitStatus || 401).json({
        error: err instanceof Error ? err.message : 'Google sign-in failed.',
      });
    }
  });

  app.post('/api/player/register', async (req, res) => {
    try {
      const forwarded = req.headers['x-forwarded-for'];
      const clientIp = Array.isArray(forwarded)
        ? forwarded[0]
        : typeof forwarded === 'string'
          ? forwarded.split(',')[0].trim()
          : req.socket?.remoteAddress || 'unknown';
      if (isRateLimited(clientIp)) {
        res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
        return;
      }

      const tokenPayload = verifyVerificationToken(req.body?.verificationToken);
      const requestedPhone = String(req.body?.phone || '').trim();
      const normalizedRequestedPhone = normalizePhoneForOtp(requestedPhone);
      const authConfig = getAuthProviderConfig();

      const phoneVerified = Boolean(
        tokenPayload &&
          tokenPayload.method === 'phone' &&
          tokenPayload.phone &&
          normalizedRequestedPhone &&
          tokenPayload.phone === normalizedRequestedPhone
      );

      const authMethod: 'phone' | 'google' | 'apple' =
        tokenPayload?.method === 'google' || tokenPayload?.method === 'apple'
          ? tokenPayload.method
          : 'phone';

      // Enforce verified OTP/SSO proof whenever a verification provider is configured
      if ((authConfig.smsConfigured || authConfig.previewOtpEnabled) && !phoneVerified && !tokenPayload) {
        res.status(401).json({ error: 'Please verify your phone number with the SMS code first.' });
        return;
      }

      const result = await registerPlayerAndNotify({
        nickname: req.body?.nickname,
        countryCode: req.body?.countryCode,
        countryName: req.body?.countryName,
        phone: requestedPhone,
        gender: req.body?.gender,
        ageConfirmed13Plus: req.body?.ageConfirmed13Plus,
        authMethod,
        phoneVerified,
        email: tokenPayload?.email,
        playerId: req.body?.playerId,
        locale: req.body?.locale,
      });
      res.json(result);
    } catch (err) {
      const explicitStatus = (err as { statusCode?: number })?.statusCode;
      if (explicitStatus) {
        res.status(explicitStatus).json({ error: err instanceof Error ? err.message : 'Invalid details.' });
        return;
      }
      res.status(500).json({ error: 'Could not save player details right now.' });
    }
  });

  app.post('/api/player/delete', (req, res) => {
    try {
      const forwarded = req.headers['x-forwarded-for'];
      const clientIp = Array.isArray(forwarded)
        ? forwarded[0]
        : typeof forwarded === 'string'
          ? forwarded.split(',')[0].trim()
          : req.socket?.remoteAddress || 'unknown';
      if (isRateLimited(clientIp)) {
        res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
        return;
      }
      const playerId = String(req.body?.playerId || '').trim();
      if (!playerId || playerId.length < 3 || playerId.length > 80) {
        res.status(400).json({ error: 'Invalid playerId.' });
        return;
      }

      // Remove registration records on disk and recent activity entry
      deletePlayerRegistration(playerId);
      playerLastActive.delete(playerId);
      playerLastKnownName.delete(playerId);
      schedulePersistActivity(true);

      // Remove friendships (both sides) and notify affected friends
      const affectedIds = new Set<string>();
      const friendSet = friendships.get(playerId);
      if (friendSet) {
        for (const fid of friendSet) {
          friendships.get(fid)?.delete(playerId);
          affectedIds.add(fid);
        }
        friendships.delete(playerId);
      }

      // Remove pending friend requests involving this player
      for (const [key, reqItem] of pendingRequests.entries()) {
        if (reqItem.fromId === playerId || reqItem.toId === playerId) {
          pendingRequests.delete(key);
          if (reqItem.fromId !== playerId) affectedIds.add(reqItem.fromId);
          if (reqItem.toId !== playerId) affectedIds.add(reqItem.toId);
        }
      }

      // Remove direct messages involving this player
      for (let i = directMessages.length - 1; i >= 0; i--) {
        const dm = directMessages[i];
        if (dm.fromId === playerId || dm.toId === playerId) {
          const other = dm.fromId === playerId ? dm.toId : dm.fromId;
          affectedIds.add(other);
          directMessages.splice(i, 1);
        }
      }

      // Disconnect active socket / remove from rooms if currently connected
      const activeClient = clientsByPlayerId.get(playerId);
      if (activeClient) {
        clientsByPlayerId.delete(playerId);
        try {
          activeClient.ws.close(1000, 'Account deleted');
        } catch {
          // ignore close errors
        }
      }

      for (const id of affectedIds) {
        sendSocialState(id);
      }
      broadcastPresence();

      res.json({ ok: true, deleted: true });
    } catch {
      res.status(500).json({ error: 'Could not delete account right now.' });
    }
  });

  app.get('/api/voice/status', (_req, res) => {
    res.json({
      studioVoiceAvailable: isStudioVoiceConfigured(),
    });
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const { text, role, language } = req.body || {};
      const audio = await synthesizeSpeech({ text, role, language });
      res.json(audio);
    } catch (err) {
      const explicitStatus = (err as { statusCode?: number })?.statusCode;
      if (explicitStatus) {
        res.status(explicitStatus).json({ error: err instanceof Error ? err.message : 'TTS error' });
        return;
      }
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/voice/assistant', async (req, res) => {
    try {
      const { transcript, gameContext, role, language } = req.body || {};
      const result = await askVoiceAssistant({ transcript, gameContext, role, language });
      res.json(result);
    } catch (err) {
      const explicitStatus = (err as { statusCode?: number })?.statusCode;
      if (explicitStatus) {
        res.status(explicitStatus).json({ error: err instanceof Error ? err.message : 'Voice assistant error' });
        return;
      }
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', perMessageDeflate: false });

  wss.on('connection', (ws: WebSocket) => {
    const tempId = `anon-${Math.random().toString(36).slice(2, 11)}`;
    const client: ConnectedClient = {
      ws,
      playerId: tempId,
      name: 'Player',
      locale: 'en',
      roomCode: null,
      isAlive: true,
      missedPings: 0,
    };
    clients.set(ws, client);
    clientsByPlayerId.set(tempId, client);

    ws.on('pong', () => {
      client.isAlive = true;
      client.missedPings = 0;
    });

    ws.on('message', (data) => {
      client.isAlive = true;
      client.missedPings = 0;
      try {
        const parsed = JSON.parse(data.toString()) as ClientEvent;
        if (!parsed || typeof parsed.type !== 'string') return;
        handleClientEvent(client, parsed);
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      const current = clientsByPlayerId.get(client.playerId);
      if (current === client) {
        clientsByPlayerId.delete(client.playerId);
        removeFromAllQueues(client.playerId);

        if (client.roomCode) {
          const room = rooms.get(client.roomCode);
          const idx = room ? findSeatIndex(room, client.playerId) : -1;
          if (room && idx !== -1) {
            const seat = room.seats[idx];
            seat.connected = false;
            // IMPORTANT: Do NOT kill live WebRTC voice on a brief WebSocket blip!
            // Keep seat.inVoice intact during the reconnect grace window so P2P audio
            // keeps flowing and signaling seamlessly resumes on reconnect.
            broadcastRoomState(room);

            if (seat.cleanupTimer) clearTimeout(seat.cleanupTimer);
            seat.cleanupTimer = setTimeout(() => {
              const latestRoom = rooms.get(room.code);
              const latestIdx = latestRoom ? findSeatIndex(latestRoom, client.playerId) : -1;
              if (latestRoom && latestIdx !== -1 && !latestRoom.seats[latestIdx].connected) {
                leaveRoom(client);
              }
            }, RECONNECT_GRACE_MS);
          } else if (room) {
            const specIdx = findSpectatorIndex(room, client.playerId);
            if (specIdx !== -1) {
              room.spectators.splice(specIdx, 1);
              broadcastRoomState(room);
            }
          }
        }
        recordPlayerActivity(client.playerId, client.name, Date.now(), true);
        broadcastPresence();
      }
    });
  });

  // Tolerant heartbeat (allows 2 missed cycles behind mobile NAT / Cloud Run proxies)
  const heartbeat = setInterval(() => {
    for (const [ws, client] of clients.entries()) {
      if (!client.isAlive) {
        client.missedPings += 1;
        if (client.missedPings >= 2) {
          ws.terminate();
          continue;
        }
      }
      client.isAlive = false;
      try {
        ws.ping();
      } catch {
        ws.terminate();
      }
    }
  }, 30_000);

  const activityPruneTimer = setInterval(() => {
    if (pruneExpiredActivity()) {
      schedulePersistActivity(true);
      broadcastPresence();
    }
  }, 5 * 60 * 1000);

  wss.on('close', () => {
    clearInterval(heartbeat);
    clearInterval(activityPruneTimer);
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
      plugins: [
        {
          name: 'disable-vite-hmr-client-ws',
          apply: 'serve',
          enforce: 'post',
          transform(code, id) {
            if (id.replace(/\\/g, '/').includes('/vite/dist/client/client.mjs')) {
              return code
                .replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR WebSocket disabled in middleware mode */'
                )
                .replace(
                  'setupForwardConsoleHandler(transport, forwardConsole);',
                  '/* Console forwarding disabled with HMR */'
                )
                .replace(
                  'else throw new SendBeforeConnectError("send was called before connect");',
                  'else return;'
                );
            }
            return null;
          },
        },
      ],
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Resonance server listening on http://localhost:${PORT}`);
    void flushPendingRegistrationEmails();
    const retryTimer = setInterval(() => {
      void flushPendingRegistrationEmails();
    }, 5 * 60 * 1000);
    retryTimer.unref?.();
  });
}

startServer().catch((err) => {
  console.error('Failed to start Resonance server:', err);
  process.exit(1);
});
