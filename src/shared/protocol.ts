export type GameType = 'xo' | 'uno' | 'domino' | 'lkarta' | 'animals' | 'goalball' | 'tennis' | 'truthwheel';
import type { GoalballDirection, GoalballLane, GoalballThrowTarget, GoalballViewState } from './games/goalball.ts';
import type { TennisActionInput, TennisViewState } from './games/tennis.ts';
import type { TruthWheelActionInput, TruthWheelIntensity, TruthWheelViewState } from './games/truthWheel.ts';
import type {
  DisconnectPolicy,
  LossAction,
  MatchPhase,
  MatchScoreboardEntry,
  MatchState,
  RoomMatchConfig,
  WinConditionType,
} from './matchSystem.ts';
export type {
  DisconnectPolicy,
  GoalballDirection,
  GoalballViewState,
  LossAction,
  MatchPhase,
  MatchScoreboardEntry,
  MatchState,
  RoomMatchConfig,
  TennisActionInput,
  TennisViewState,
  TruthWheelActionInput,
  TruthWheelIntensity,
  TruthWheelViewState,
  WinConditionType,
};
export type AppLocale = 'en' | 'ar' | 'pl' | 'es';

export interface LocalizedText {
  en: string;
  ar: string;
  pl: string;
  es: string;
}

export type SymbolMark = 'X' | 'O';
export type CellValue = SymbolMark | null;
export type BoardState = [
  CellValue, CellValue, CellValue,
  CellValue, CellValue, CellValue,
  CellValue, CellValue, CellValue
];

export type RoomStatus = 'waiting' | 'playing' | 'finished';

export interface GameMeta {
  id: GameType;
  name: string;
  subtitle: string;
  minPlayers: number;
  maxPlayers: number;
  defaultMaxPlayers: number;
  accent: string;
}

export const GAME_CATALOG: Record<GameType, GameMeta> = {
  xo: {
    id: 'xo',
    name: 'XO',
    subtitle: 'Classic 3x3',
    minPlayers: 2,
    maxPlayers: 2,
    defaultMaxPlayers: 2,
    accent: '#E5A93B',
  },
  uno: {
    id: 'uno',
    name: 'UNO',
    subtitle: 'Color & action cards',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 4,
    accent: '#E05252',
  },
  domino: {
    id: 'domino',
    name: 'Domino',
    subtitle: 'Double-Six tiles',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 4,
    accent: '#2DC4B6',
  },
  lkarta: {
    id: 'lkarta',
    name: 'Lkarta',
    subtitle: 'Moroccan Hez 2',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 4,
    accent: '#E5A93B',
  },
  animals: {
    id: 'animals',
    name: 'Animal Quiz',
    subtitle: 'Yes / No guessing',
    minPlayers: 2,
    maxPlayers: 2,
    defaultMaxPlayers: 2,
    accent: '#34D399',
  },
  goalball: {
    id: 'goalball',
    name: 'Goalball',
    subtitle: 'Audio spatial sport',
    minPlayers: 2,
    maxPlayers: 2,
    defaultMaxPlayers: 2,
    accent: '#38BDF8',
  },
  tennis: {
    id: 'tennis',
    name: 'Tennis',
    subtitle: 'Grand Slam court',
    minPlayers: 2,
    maxPlayers: 2,
    defaultMaxPlayers: 2,
    accent: '#A3E635',
  },
  truthwheel: {
    id: 'truthwheel',
    name: 'Truth Wheel',
    subtitle: 'Spin, confess or forfeit',
    minPlayers: 2,
    maxPlayers: 4,
    defaultMaxPlayers: 4,
    accent: '#F472B6',
  },
};

export interface RoomSeat {
  id: string;
  seatIndex: number;
  name: string;
  symbol?: SymbolMark;
  isBot: boolean;
  connected: boolean;
  muted: boolean;
  inVoice: boolean;
  score: number;
  handCount: number;
}

export interface RoomSpectator {
  id: string;
  name: string;
  connected: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderSeat: number;
  text: string;
  sourceLocale?: AppLocale;
  translations?: LocalizedText;
  timestamp: number;
}

// ---------- XO ----------
export interface XoViewState {
  board: BoardState;
  turnSeat: number;
  startingSeat: number;
  winnerSeat: number | 'DRAW' | null;
  winningLine: number[] | null;
}

// ---------- UNO ----------
export type UnoColor = 'red' | 'yellow' | 'green' | 'blue';
export type UnoValue =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';

export interface UnoCard {
  id: string;
  color: UnoColor | 'wild';
  value: UnoValue;
}

export interface UnoViewState {
  turnSeat: number;
  direction: 1 | -1;
  activeColor: UnoColor;
  topCard: UnoCard;
  drawCount: number;
  pendingDrawnCardId: string | null;
  unoShoutedBy: number[];
  winnerSeat: number | null;
  lastAction: string;
  yourHand: UnoCard[];
}

// ---------- Domino ----------
export interface DominoTile {
  id: string;
  left: number;
  right: number;
}

export interface PlacedDomino {
  id: string;
  left: number;
  right: number;
}

export interface DominoViewState {
  turnSeat: number;
  chain: PlacedDomino[];
  boneyardCount: number;
  openLeft: number | null;
  openRight: number | null;
  consecutivePasses: number;
  winnerSeat: number | null;
  blocked: boolean;
  pipTotals: number[];
  lastAction: string;
  yourHand: DominoTile[];
}

// ---------- Moroccan Cards (Lkarta — Hez 2) ----------
export type LkartaSuit = 'oros' | 'copas' | 'espadas' | 'bastos';
export type LkartaRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 10 | 11 | 12;

export interface LkartaCard {
  id: string;
  suit: LkartaSuit;
  rank: LkartaRank;
}

export interface LkartaViewState {
  turnSeat: number;
  activeSuit: LkartaSuit;
  topCard: LkartaCard;
  drawCount: number;
  pendingDrawTwo: number;
  pendingDrawnCardId: string | null;
  winnerSeat: number | null;
  lastAction: string;
  yourHand: LkartaCard[];
}

// ---------- Animal Guessing Game (2 Players) ----------
export type AnimalsPhase = 'setup' | 'ask' | 'answer' | 'finished';

export type AnimalsHistoryEntry =
  | {
      id: string;
      kind: 'question';
      question: string;
      sourceLocale?: AppLocale;
      translations?: LocalizedText;
      answer: 'yes' | 'no' | null;
      askedBySeat: number;
      answeredBySeat: number | null;
      timestamp: number;
    }
  | {
      id: string;
      kind: 'guess';
      guess: string;
      sourceLocale?: AppLocale;
      translations?: LocalizedText;
      correct: boolean;
      guessedBySeat: number;
      timestamp: number;
    };

export interface AnimalsViewState {
  phase: AnimalsPhase;
  selectorSeat: number;
  guesserSeat: number;
  turnSeat: number;
  /** Visible ONLY to the selector during play, or to both players after the round finishes. */
  secretAnimal: string | null;
  secretAnimalId: string | null;
  secretAnimalTranslations?: LocalizedText | null;
  pendingQuestion: string | null;
  pendingQuestionTranslations?: LocalizedText | null;
  history: AnimalsHistoryEntry[];
  questionsAsked: number;
  wrongGuesses: number;
  winnerSeat: number | null;
  lastAction: string;
}

export type GameViewState =
  | { kind: 'xo'; data: XoViewState }
  | { kind: 'uno'; data: UnoViewState }
  | { kind: 'domino'; data: DominoViewState }
  | { kind: 'lkarta'; data: LkartaViewState }
  | { kind: 'animals'; data: AnimalsViewState }
  | { kind: 'goalball'; data: GoalballViewState }
  | { kind: 'tennis'; data: TennisViewState }
  | { kind: 'truthwheel'; data: TruthWheelViewState };

export interface RoomSnapshot {
  code: string;
  gameType: GameType;
  maxPlayers: number;
  hostId: string;
  status: RoomStatus;
  round: number;
  seats: RoomSeat[];
  spectators: RoomSpectator[];
  yourSeat: number;
  isSpectator: boolean;
  game: GameViewState;
  rematchVotes: string[];
  messages: ChatMessage[];
  isPrivate: boolean;
  match?: MatchState;
  updatedAt: number;
}

export type GameAction =
  | { kind: 'xo:move'; index: number }
  | { kind: 'uno:play'; cardId: string; chosenColor?: UnoColor }
  | { kind: 'uno:draw' }
  | { kind: 'uno:pass' }
  | { kind: 'uno:shout' }
  | { kind: 'domino:play'; tileId: string; end: 'left' | 'right' }
  | { kind: 'domino:draw' }
  | { kind: 'domino:pass' }
  | { kind: 'lkarta:play'; cardId: string; chosenSuit?: LkartaSuit }
  | { kind: 'lkarta:draw' }
  | { kind: 'lkarta:pass' }
  | { kind: 'animals:select'; animal: string; animalId?: string }
  | { kind: 'animals:ask'; question: string }
  | { kind: 'animals:answer'; answer: 'yes' | 'no' }
  | { kind: 'animals:guess'; guess: string }
  | { kind: 'goalball:move'; direction: GoalballDirection }
  | { kind: 'goalball:defend'; lane: GoalballLane | null }
  | { kind: 'goalball:throw'; target: GoalballThrowTarget }
  | { kind: 'goalball:start' }
  | { kind: 'goalball:pause' }
  | { kind: 'goalball:restart' }
  | { kind: 'tennis:action'; action: TennisActionInput }
  | { kind: 'tennis:start' }
  | { kind: 'tennis:pause' }
  | { kind: 'tennis:restart' }
  | TruthWheelActionInput;

// ---------- Social / Community ----------
export interface OnlineUser {
  id: string;
  name: string;
  status: 'lobby' | 'waiting' | 'playing' | 'spectating' | 'recent';
  online?: boolean;
  lastActiveAt?: number;
  gameType?: GameType;
  roomCode?: string;
  inVoice?: boolean;
}

export interface FriendRequestItem {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  createdAt: number;
}

export interface FriendSummary {
  id: string;
  name: string;
  online: boolean;
  status: 'offline' | 'lobby' | 'waiting' | 'playing' | 'spectating';
  lastActiveAt?: number;
  gameType?: GameType;
  roomCode?: string;
}

export interface DirectMessage {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  text: string;
  sourceLocale?: AppLocale;
  translations?: LocalizedText;
  timestamp: number;
}

export interface LobbyMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  sourceLocale?: AppLocale;
  translations?: LocalizedText;
  timestamp: number;
}

export interface RoomInviteNotice {
  id: string;
  fromId: string;
  fromName: string;
  roomCode: string;
  gameType: GameType;
  isSpectate?: boolean;
  timestamp: number;
}

export interface TableSummary {
  code: string;
  tableName: string;
  gameType: GameType;
  hostId: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  spectatorCount: number;
  status: RoomStatus;
  createdAt: number;
}

export type ClientEvent =
  | { type: 'session:init'; playerId: string; name: string; locale?: AppLocale }
  | { type: 'session:locale'; locale: AppLocale }
  | { type: 'queue:join'; gameType: GameType }
  | { type: 'queue:leave' }
  | {
      type: 'room:create';
      gameType: GameType;
      maxPlayers: number;
      isPrivate?: boolean;
      tableName?: string;
      matchConfig?: Partial<RoomMatchConfig>;
    }
  | { type: 'tables:refresh' }
  | { type: 'room:join'; code: string }
  | { type: 'room:spectate'; code: string }
  | { type: 'room:start' }
  | { type: 'room:add-bot' }
  | { type: 'room:fill-bots' }
  | { type: 'room:remove-bot'; seatIndex: number }
  | { type: 'room:leave' }
  | { type: 'room:invite-friend'; targetId: string }
  | { type: 'game:action'; action: GameAction; actionId?: string }
  | { type: 'game:rematch' }
  | { type: 'chat:send'; id: string; text: string; locale?: AppLocale }
  | { type: 'voice:emote'; text: string; role: string; locale?: AppLocale; reactionId?: string }
  | { type: 'lobby:send'; id: string; text: string; locale?: AppLocale }
  | { type: 'friend:request'; targetId: string }
  | { type: 'friend:respond'; fromId: string; accept: boolean }
  | { type: 'friend:remove'; targetId: string }
  | { type: 'dm:send'; id: string; toId: string; text: string; locale?: AppLocale }
  | { type: 'social:sync'; knownFriends?: Array<{ id: string; name: string }> }
  | { type: 'rtc:join'; matchId: string; micEnabled: boolean; rejoin?: boolean }
  | { type: 'rtc:leave'; matchId: string }
  | { type: 'rtc:offer'; matchId: string; targetId: string; sdp: RTCSessionDescriptionInit }
  | { type: 'rtc:answer'; matchId: string; targetId: string; sdp: RTCSessionDescriptionInit }
  | { type: 'rtc:ice-candidate'; matchId: string; targetId: string; candidate: RTCIceCandidateInit }
  | { type: 'rtc:mute-state'; matchId: string; micEnabled: boolean; muted: boolean }
  | { type: 'ping' };

export type ServerEvent =
  | { type: 'session:ready'; playerId: string; onlineCount: number }
  | { type: 'presence:count'; onlineCount: number }
  | { type: 'tables:list'; tables: TableSummary[] }
  | { type: 'social:online-users'; users: OnlineUser[] }
  | {
      type: 'social:state';
      friends: FriendSummary[];
      incomingRequests: FriendRequestItem[];
      outgoingRequests: FriendRequestItem[];
      lobbyMessages: LobbyMessage[];
      directMessages: DirectMessage[];
    }
  | { type: 'social:notice'; message: string }
  | { type: 'lobby:message'; message: LobbyMessage }
  | { type: 'lobby:update'; message: LobbyMessage }
  | { type: 'dm:message'; message: DirectMessage }
  | { type: 'dm:update'; message: DirectMessage }
  | { type: 'room:invite-received'; invite: RoomInviteNotice }
  | { type: 'queue:status'; queued: boolean; gameType: GameType; waitingCount: number }
  | { type: 'room:state'; room: RoomSnapshot }
  | { type: 'room:closed'; reason: string }
  | { type: 'room:error'; message: string }
  | { type: 'chat:message'; message: ChatMessage }
  | { type: 'chat:update'; message: ChatMessage }
  | {
      type: 'voice:emote';
      fromId: string;
      fromName: string;
      text: string;
      role: string;
      sourceLocale?: AppLocale;
      translations?: LocalizedText;
      timestamp: number;
    }
  | { type: 'rtc:peers'; matchId: string; peers: Array<{ id: string; name: string; muted: boolean; micEnabled: boolean }> }
  | { type: 'rtc:peer-joined'; matchId: string; peer: { id: string; name: string; muted: boolean; micEnabled: boolean } }
  | { type: 'rtc:peer-left'; matchId: string; peerId: string }
  | { type: 'rtc:offer'; matchId: string; fromId: string; sdp: RTCSessionDescriptionInit }
  | { type: 'rtc:answer'; matchId: string; fromId: string; sdp: RTCSessionDescriptionInit }
  | { type: 'rtc:ice-candidate'; matchId: string; fromId: string; candidate: RTCIceCandidateInit }
  | { type: 'rtc:mute-state'; matchId: string; fromId: string; muted: boolean; micEnabled: boolean }
  | { type: 'pong' };

export const WINNING_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function evaluateBoard(board: BoardState): {
  winner: SymbolMark | 'DRAW' | null;
  winningLine: number[] | null;
} {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    const mark = board[a];
    if (mark && mark === board[b] && mark === board[c]) {
      return { winner: mark, winningLine: [...line] };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'DRAW', winningLine: null };
  }
  return { winner: null, winningLine: null };
}

export function createEmptyBoard(): BoardState {
  return [null, null, null, null, null, null, null, null, null];
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
