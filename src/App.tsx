import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  AudioLines,
  Check,
  Copy,
  Download,
  Eye,
  Play,
  Plus,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Trash2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AccessibilityModal } from './components/AccessibilityModal';
import { BottomNav, type MainTab } from './components/BottomNav';
import { CommunityView } from './components/CommunityView';
import { DeleteAccountFlow, type DeletionReasonId } from './components/DeleteAccountFlow';
import { GameBoard } from './components/GameBoard';
import { AnimalsTable } from './components/games/AnimalsTable';
import { DominoTable } from './components/games/DominoTable';
import { GoalballTable } from './components/games/GoalballTable';
import { LkartaTable } from './components/games/LkartaTable';
import { TennisTable } from './components/games/TennisTable';
import { TruthWheelTable } from './components/games/TruthWheelTable';
import { UnoTable } from './components/games/UnoTable';
import { HowToPlayModal } from './components/HowToPlayModal';
import { InstallModal } from './components/InstallModal';
import { GameVoiceDock } from './components/GameVoiceDock';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { LobbyView, type LocalStats } from './components/LobbyView';
import { MarkIcon } from './components/MarkIcon';
import { MessagesView } from './components/MessagesView';
import {
  clearStoredProfile,
  isAccountDeactivated,
  loadStoredProfile,
  OnboardingGate,
  saveStoredProfile,
  setAccountDeactivated,
  type PlayerProfile,
} from './components/OnboardingGate';
import { LeaveTableDialog } from './components/LeaveTableDialog';
import { MatchHud } from './components/MatchHud';
import { ProfileView } from './components/ProfileView';
import { TableOptionsDrawer } from './components/TableOptionsDrawer';
import { CreateTableModal, JoinTableModal } from './components/TablesPanel';
import { VoiceStudioModal } from './components/VoiceStudioModal';
import { useAccessibility } from './hooks/useAccessibility';
import {
  getStoredPlayerName,
  saveStoredPlayerName,
  useMultiplayer,
} from './hooks/useMultiplayer';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useVoiceCall } from './hooks/useVoiceCall';
import { useVoiceCommands } from './hooks/useVoiceCommands';
import { useVoiceEngine } from './hooks/useVoiceEngine';
import { HOW_TO_PLAY_LABELS } from './i18n/howToPlay';
import { useLanguage } from './i18n/LanguageContext';
import { LOCALES, type AppLocale } from './i18n/translations';
import {
  type AnimalsEngineState,
  applyAnimalsAnswer,
  applyAnimalsAsk,
  applyAnimalsGuess,
  applyAnimalsSelect,
  chooseAnimalsBotAction,
  initAnimalsGame,
  toAnimalsView,
} from './shared/games/animals';
import {
  applyDominoDraw,
  applyDominoPass,
  applyDominoPlay,
  chooseDominoBotAction,
  type DominoEngineState,
  getDominoOpenEnds,
  initDominoGame,
  toDominoView,
} from './shared/games/domino';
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
} from './shared/games/goalball';
import {
  applyLkartaDraw,
  applyLkartaPass,
  applyLkartaPlay,
  chooseLkartaBotAction,
  initLkartaGame,
  type LkartaEngineState,
  toLkartaView,
} from './shared/games/lkarta';
import {
  applyTennisAction,
  formatTennisPointScore,
  initTennisGame,
  restartTennisMatch,
  startTennisMatch,
  stepTennisState,
  type TennisEngineState,
  toggleTennisPause,
  toTennisView,
} from './shared/games/tennis';
import {
  applyTruthWheelAction,
  chooseTruthWheelBotAction,
  initTruthWheelGame,
  stepTruthWheelState,
  toTruthWheelView,
  type TruthWheelActionInput,
  type TruthWheelEngineState,
} from './shared/games/truthWheel';
import {
  advanceToNextRound,
  applyMatchResolution,
  createMatchState,
  getDominoHandPoints,
  getLkartaHandPoints,
  getUnoHandPoints,
  type MatchState,
  normalizeMatchConfig,
  resolveRoundOutcome,
  type RoomMatchConfig,
} from './shared/matchSystem';
import {
  applyUnoDraw,
  applyUnoPass,
  applyUnoPlay,
  applyUnoShout,
  chooseUnoBotAction,
  initUnoGame,
  toUnoView,
  type UnoEngineState,
} from './shared/games/uno';
import {
  formatDominoOpenEndsSpeech,
  formatDominoReadySpeech,
  formatRoundResultSpeech,
  formatYourTurnSpeech,
  localizeGameActionSummary,
} from './shared/i18nGameText';
import {
  type BoardState,
  createEmptyBoard,
  evaluateBoard,
  GAME_CATALOG,
  type GameAction,
  type GameType,
  type RoomSeat,
  type RoomSnapshot,
  type ServerEvent,
  type SymbolMark,
} from './shared/protocol';
import {
  BOT_REACTION_LINES,
  pickRandomLine,
  type QuickVoiceReaction,
  resolveBotVoiceRole,
  type VoiceRole,
} from './shared/voice';
import { type BotDifficulty, chooseBotMove } from './utils/bot';
import {
  playCardDrawSound,
  playCardSnapSound,
  playDominoClackSound,
  playDominoKnockSound,
  playDrawSound,
  playLkartaAccentSound,
  playMoveSound,
  playUnoAccentSound,
  playVoiceCueSound,
  playWinSound,
} from './utils/sound';

const STATS_KEY = 'ewilkarim_stats_v1';
const SOUND_KEY = 'ewilkarim_sound_v1';
const BOT_NAMES = ['Atlas Bot', 'Zina Bot', 'Rami Bot'];

const SPECTATOR_UI: Record<
  AppLocale,
  {
    bannerTitle: string;
    bannerDesc: string;
    watchingCount: (n: number) => string;
    waitingLobby: string;
    watchBtn: string;
    invitedToWatch: (from: string, game: string) => string;
    spectatorsHeading: (n: number) => string;
    noSpectators: string;
    scoreMatchup: (p1: string, s1: number | string, p2: string, s2: number | string) => string;
    xoTurn: (name: string, sym: string) => string;
    xoWon: (name: string) => string;
  }
> = {
  en: {
    bannerTitle: 'Spectator Mode',
    bannerDesc: 'Watching live without occupying a player seat. Use chat or reactions to cheer!',
    watchingCount: (n) => `${n} watching`,
    waitingLobby: 'Watching lobby — waiting for the host to start the match.',
    watchBtn: 'Watch',
    invitedToWatch: (from, game) => `${from} invited you to watch ${game}`,
    spectatorsHeading: (n) => `Spectators (${n})`,
    noSpectators: 'No one is spectating yet.',
    scoreMatchup: (p1, s1, p2, s2) => `${p1}: ${s1}  vs  ${p2}: ${s2}`,
    xoTurn: (name, sym) => `${name}'s turn (${sym})`,
    xoWon: (name) => `${name} won the round!`,
  },
  es: {
    bannerTitle: 'Modo espectador',
    bannerDesc: 'Viendo en vivo sin ocupar un asiento. ¡Usa el chat o reacciones para animar!',
    watchingCount: (n) => `${n} viendo`,
    waitingLobby: 'Viendo la sala — esperando a que el anfitrión inicie la partida.',
    watchBtn: 'Ver',
    invitedToWatch: (from, game) => `${from} te invitó a ver ${game}`,
    spectatorsHeading: (n) => `Espectadores (${n})`,
    noSpectators: 'Nadie está viendo todavía.',
    scoreMatchup: (p1, s1, p2, s2) => `${p1}: ${s1}  vs  ${p2}: ${s2}`,
    xoTurn: (name, sym) => `Turno de ${name} (${sym})`,
    xoWon: (name) => `¡${name} ganó la ronda!`,
  },
  ar: {
    bannerTitle: 'وضع المشاهد',
    bannerDesc: 'مشاهدة مباشرة دون حجز مقعد لاعب. استخدم الدردشة أو التفاعلات للتشجيع!',
    watchingCount: (n) => `${n} يشاهد`,
    waitingLobby: 'مشاهدة الغرفة — بانتظار بدء المباراة من المضيف.',
    watchBtn: 'مشاهدة',
    invitedToWatch: (from, game) => `دعاك ${from} لمشاهدة ${game}`,
    spectatorsHeading: (n) => `المشاهدون (${n})`,
    noSpectators: 'لا يوجد مشاهدون بعد.',
    scoreMatchup: (p1, s1, p2, s2) => `${p1}: ${s1}  مقابل  ${p2}: ${s2}`,
    xoTurn: (name, sym) => `دور ${name} (${sym})`,
    xoWon: (name) => `فاز ${name} بالجولة!`,
  },
  pl: {
    bannerTitle: 'Tryb widza',
    bannerDesc: 'Oglądasz na żywo bez zajmowania miejsca gracza. Użyj czatu lub reakcji, aby kibicować!',
    watchingCount: (n) => `Ogląda: ${n}`,
    waitingLobby: 'Oglądasz poczekalnię — oczekiwanie na start meczu przez gospodarza.',
    watchBtn: 'Oglądaj',
    invitedToWatch: (from, game) => `${from} zaprosił Cię do oglądania: ${game}`,
    spectatorsHeading: (n) => `Widzowie (${n})`,
    noSpectators: 'Nikt jeszcze nie ogląda.',
    scoreMatchup: (p1, s1, p2, s2) => `${p1}: ${s1}  vs  ${p2}: ${s2}`,
    xoTurn: (name, sym) => `Tura: ${name} (${sym})`,
    xoWon: (name) => `${name} wygrał rundę!`,
  },
};

function loadStats(): LocalStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { wins: 0, losses: 0, draws: 0 };
    const parsed = JSON.parse(raw) as Partial<LocalStats>;
    return {
      wins: Number(parsed.wins) || 0,
      losses: Number(parsed.losses) || 0,
      draws: Number(parsed.draws) || 0,
    };
  } catch {
    return { wins: 0, losses: 0, draws: 0 };
  }
}

function saveStats(stats: LocalStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

const DM_READ_KEY = 'resonance_dm_read_at_v1';

function loadDmReadState(): Record<string, number> {
  try {
    const raw = localStorage.getItem(DM_READ_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function saveDmReadState(next: Record<string, number>): void {
  try {
    localStorage.setItem(DM_READ_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

type ActiveTab = 'games' | 'community' | 'messages' | 'profile';

type SubPage =
  | { name: 'create-table'; initialGame?: GameType }
  | { name: 'join-table' }
  | { name: 'settings' }
  | { name: 'voice-studio' }
  | { name: 'how-to-play'; game: GameType }
  | { name: 'install' };

type OfflineSession =
  | {
      kind: 'xo';
      isLocalPassPlay: boolean;
      difficulty: BotDifficulty;
      board: BoardState;
      turnSeat: number;
      startingSeat: number;
      winnerSeat: number | 'DRAW' | null;
      winningLine: number[] | null;
      scores: number[];
      draws: number;
      round: number;
    }
  | {
      kind: 'uno';
      playerCount: number;
      engine: UnoEngineState;
      scores: number[];
      round: number;
      tick: number;
    }
  | {
      kind: 'domino';
      playerCount: number;
      engine: DominoEngineState;
      scores: number[];
      round: number;
      tick: number;
    }
  | {
      kind: 'lkarta';
      playerCount: number;
      engine: LkartaEngineState;
      scores: number[];
      round: number;
      tick: number;
    }
  | {
      kind: 'animals';
      isLocalPassPlay: boolean;
      playerCount: number;
      engine: AnimalsEngineState;
      scores: number[];
      round: number;
      tick: number;
    }
  | {
      kind: 'goalball';
      difficulty: BotDifficulty;
      playerCount: number;
      engine: GoalballEngineState;
      scores: number[];
      round: number;
      tick: number;
    }
  | {
      kind: 'tennis';
      difficulty: BotDifficulty;
      playerCount: number;
      engine: TennisEngineState;
      scores: number[];
      round: number;
      tick: number;
    }
  | {
      kind: 'truthwheel';
      isLocalPassPlay: boolean;
      playerCount: number;
      engine: TruthWheelEngineState;
      scores: number[];
      round: number;
      tick: number;
    };

export default function App() {
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile | null>(() => loadStoredProfile());
  const [playerName, setPlayerName] = useState<string>(() => {
    const profile = loadStoredProfile();
    if (profile?.nickname) return profile.nickname;
    return getStoredPlayerName() || `Player ${Math.floor(100 + Math.random() * 899)}`;
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('games');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SOUND_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const [stats, setStats] = useState<LocalStats>(() => loadStats());
  const [subPageStack, setSubPageStack] = useState<SubPage[]>([]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [tableOptionsOpen, setTableOptionsOpen] = useState(false);
  const [voiceSheetOpen, setVoiceSheetOpen] = useState(false);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [deleteFlowOpen, setDeleteFlowOpen] = useState(false);
  const [accountDeactivated, setAccountDeactivatedState] = useState<boolean>(() =>
    isAccountDeactivated()
  );
  const [selectedDmPeer, setSelectedDmPeer] = useState<{ id: string; name: string } | null>(null);
  const [dmLastRead, setDmLastRead] = useState<Record<string, number>>(() => loadDmReadState());
  const [offline, setOffline] = useState<OfflineSession | null>(null);
  const [offlineMatch, setOfflineMatch] = useState<MatchState | null>(null);
  const recordedOfflineRoundRef = useRef<number | null>(null);
  const appContentRef = useRef<HTMLDivElement | null>(null);
  const onlineOptionsBtnRef = useRef<HTMLButtonElement | null>(null);
  const offlineOptionsBtnRef = useRef<HTMLButtonElement | null>(null);
  const tableGuardPushedRef = useRef(false);
  const suppressPopGuardRef = useRef(false);
  const inActiveTableRef = useRef(false);
  const activeSubPageRef = useRef<SubPage | null>(null);
  const activeTabRef = useRef<ActiveTab>('games');
  const tableOptionsOpenRef = useRef(false);
  const leaveDialogOpenRef = useRef(false);

  const activeSubPage = subPageStack.length > 0 ? subPageStack[subPageStack.length - 1] : null;
  const pushSubPage = useCallback((page: SubPage) => {
    setSubPageStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.name === page.name && (page.name !== 'how-to-play' || (top.name === 'how-to-play' && top.game === page.game))) {
        return prev;
      }
      return [...prev, page];
    });
  }, []);
  const popSubPage = useCallback(() => {
    setSubPageStack((prev) => prev.slice(0, -1));
  }, []);
  const replaceSubPage = useCallback((page: SubPage) => {
    setSubPageStack((prev) => (prev.length > 0 ? [...prev.slice(0, -1), page] : [page]));
  }, []);
  const clearSubPages = useCallback(() => {
    setSubPageStack([]);
  }, []);
  const setHowToPlayGame = useCallback(
    (game: GameType) => {
      setSubPageStack((prev) => {
        const top = prev[prev.length - 1];
        if (top?.name === 'how-to-play') {
          return [...prev.slice(0, -1), { name: 'how-to-play', game }];
        }
        return [...prev, { name: 'how-to-play', game }];
      });
    },
    []
  );

  const { locale, t } = useLanguage();
  const guideLabels = HOW_TO_PLAY_LABELS[locale];
  const a11y = useAccessibility();
  const voiceEngine = useVoiceEngine(soundEnabled, LOCALES[locale].voiceLocale);
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const handleSelectLocale = useCallback(
    (next: AppLocale) => {
      voiceEngine.updateSetting('language', LOCALES[next].voiceLocale);
    },
    [voiceEngine]
  );

  // Keep voice language synced with active app language
  useEffect(() => {
    const expected = LOCALES[locale].voiceLocale;
    if (voiceEngine.settings.language !== expected) {
      voiceEngine.updateSetting('language', expected);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  const recordedOnlineRoundRef = useRef<string | null>(null);
  const lastAnnouncedTurnRef = useRef<string>('');
  const lastOnlineActionTextRef = useRef<string>('');
  const pendingRoomFromUrlRef = useRef<string | null>(null);
  const rtcSignalHandlerRef = useRef<(event: ServerEvent) => void>(() => {});
  const voiceResyncRef = useRef<() => void>(() => {});

  const handleNameChange = useCallback((value: string) => {
    setPlayerName(value);
    saveStoredPlayerName(value);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_KEY, next ? 'on' : 'off');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const recordOutcome = useCallback((outcome: 'win' | 'loss' | 'draw') => {
    setStats((prev) => {
      const next = {
        wins: prev.wins + (outcome === 'win' ? 1 : 0),
        losses: prev.losses + (outcome === 'loss' ? 1 : 0),
        draws: prev.draws + (outcome === 'draw' ? 1 : 0),
      };
      saveStats(next);
      return next;
    });
  }, []);

  const speakGameLine = useCallback(
    (
      text: string,
      role: VoiceRole = 'announcer',
      category: 'announcer' | 'bot' | 'reaction' | 'reader' | 'assistant' = 'announcer',
      force = false
    ) => {
      void voiceEngine.speak(text, role, {
        category,
        force,
        onAriaAnnounce: (s) => a11y.announceOnly(s),
      });
    },
    [a11y, voiceEngine]
  );

  const handleOnlineRoomEvent = useCallback(
    (snapshot: RoomSnapshot) => {
      // Play game-specific foley & voice announcements for online action updates
      if (
        snapshot.status === 'playing' &&
        snapshot.game.kind !== 'xo' &&
        snapshot.game.kind !== 'animals' &&
        snapshot.game.kind !== 'goalball' &&
        snapshot.game.kind !== 'tennis' &&
        snapshot.game.kind !== 'truthwheel'
      ) {
        const lastTxt = snapshot.game.data.lastAction || '';
        const actionKey =
          snapshot.game.kind === 'domino'
            ? `${snapshot.code}:${snapshot.round}:${lastTxt}:${snapshot.game.data.turnSeat}:${snapshot.game.data.chain.length}:${snapshot.game.data.boneyardCount}:${snapshot.game.data.openLeft ?? ''}:${snapshot.game.data.openRight ?? ''}`
            : `${snapshot.code}:${snapshot.round}:${lastTxt}:${snapshot.game.data.turnSeat}`;
        if (lastTxt && actionKey !== lastOnlineActionTextRef.current) {
          lastOnlineActionTextRef.current = actionKey;
          const lower = lastTxt.toLowerCase();
          if (snapshot.game.kind === 'uno') {
            if (lower.includes('uno')) playUnoAccentSound('shout', soundEnabled);
            else if (lower.includes('skip')) playUnoAccentSound('skip', soundEnabled);
            else if (lower.includes('reverse')) playUnoAccentSound('reverse', soundEnabled);
            else if (lower.includes('wild')) playUnoAccentSound('wild', soundEnabled);
            else if (lower.includes('draw 2') || lower.includes('draw 4') || lower.includes('+')) playUnoAccentSound('draw', soundEnabled);
            else if (lower.includes('drew')) playCardDrawSound(soundEnabled);
            else playCardSnapSound(soundEnabled);
          } else if (snapshot.game.kind === 'domino') {
            const isPassOrBlock = lower.includes('pass') || lower.includes('block');
            const isDraw = lower.includes('drew');
            if (isPassOrBlock) playDominoKnockSound(soundEnabled);
            else if (isDraw) playCardDrawSound(soundEnabled);
            else playDominoClackSound(soundEnabled);

            const { openLeft, openRight, winnerSeat, turnSeat } = snapshot.game.data;
            if (winnerSeat === null && openLeft !== null && openRight !== null) {
              const watching = Boolean(snapshot.isSpectator || snapshot.yourSeat === -1);
              const isYourTurnNext = !watching && turnSeat === snapshot.yourSeat;
              const prefix = isPassOrBlock || isDraw ? localizeGameActionSummary('domino', lastTxt, locale) : undefined;
              const msg = formatDominoOpenEndsSpeech(openLeft, openRight, locale, {
                prefix,
                yourTurn: isYourTurnNext,
              });
              lastAnnouncedTurnRef.current = `${snapshot.code}:${snapshot.round}:${turnSeat}:${snapshot.status}`;
              speakGameLine(msg, 'announcer', 'announcer');
            }
          } else if (snapshot.game.kind === 'lkarta') {
            if (lower.includes('hez 2') || lower.includes('draw two') || lower.includes('+2')) playLkartaAccentSound('hez2', soundEnabled);
            else if (lower.includes('skip')) playLkartaAccentSound('skip', soundEnabled);
            else if (lower.includes('7') || lower.includes('wild')) playLkartaAccentSound('wild7', soundEnabled);
            else if (lower.includes('drew')) playLkartaAccentSound('draw', soundEnabled);
            else playLkartaAccentSound('play', soundEnabled);
          }
        }
      }

      if (snapshot.status === 'playing' && snapshot.game.kind === 'truthwheel') {
        const tw = snapshot.game.data;
        const twKey = `${snapshot.code}:${snapshot.round}:${tw.turnIndex}:${tw.phase}:${tw.activePrompt?.id ?? ''}:${tw.activePenalty?.id ?? ''}`;
        if (twKey !== lastOnlineActionTextRef.current) {
          lastOnlineActionTextRef.current = twKey;
          const askerName = tw.askerSeat !== null ? snapshot.seats[tw.askerSeat]?.name || 'Asker' : '';
          const targetName = tw.targetSeat !== null ? snapshot.seats[tw.targetSeat]?.name || 'Target' : '';
          if (tw.phase === 'PAIR_RESOLVED' && askerName && targetName) {
            speakGameLine(`${askerName} asks ${targetName}`, 'announcer', 'announcer');
          } else if (tw.phase === 'ANSWER_PHASE' && tw.activePrompt) {
            speakGameLine(tw.activePrompt.text, 'announcer', 'announcer');
          } else if (tw.phase === 'FORFEIT_PHASE' && tw.activePenalty) {
            speakGameLine(tw.activePenalty.text, 'announcer', 'announcer', true);
          }
        }
      }

      if (snapshot.game.kind !== 'goalball' && snapshot.game.kind !== 'tennis' && snapshot.game.kind !== 'truthwheel') {
        const turnKey = `${snapshot.code}:${snapshot.round}:${snapshot.game.data.turnSeat}:${snapshot.status}`;
        if (snapshot.status === 'playing' && turnKey !== lastAnnouncedTurnRef.current) {
          lastAnnouncedTurnRef.current = turnKey;
          if (snapshot.game.data.turnSeat === snapshot.yourSeat) {
            speakGameLine(
              formatYourTurnSpeech(GAME_CATALOG[snapshot.gameType].name, locale),
              'announcer',
              'announcer'
            );
          }
        }
      }

      if (snapshot.status === 'finished') {
        const roundKey = `${snapshot.code}:${snapshot.round}`;
        if (recordedOnlineRoundRef.current !== roundKey) {
          recordedOnlineRoundRef.current = roundKey;
          const winnerSeat = snapshot.game.data.winnerSeat;
          const watching = Boolean(snapshot.isSpectator || snapshot.yourSeat === -1);
          if (watching) {
            if (winnerSeat === 'DRAW') {
              playDrawSound(soundEnabled);
              speakGameLine(formatRoundResultSpeech({ kind: 'draw' }, locale), 'announcer', 'announcer');
            } else if (typeof winnerSeat === 'number') {
              playWinSound(true, soundEnabled);
              const winName = snapshot.seats[winnerSeat]?.name || 'Player';
              speakGameLine(
                formatRoundResultSpeech({ kind: 'otherWon', name: winName }, locale),
                'announcer',
                'announcer'
              );
            }
          } else if (snapshot.game.kind === 'goalball' || snapshot.game.kind === 'tennis') {
            recordOutcome(winnerSeat === snapshot.yourSeat ? 'win' : 'loss');
          } else if (winnerSeat === 'DRAW') {
            playDrawSound(soundEnabled);
            recordOutcome('draw');
            speakGameLine(formatRoundResultSpeech({ kind: 'draw' }, locale), 'announcer', 'announcer');
          } else if (winnerSeat === snapshot.yourSeat) {
            playWinSound(true, soundEnabled);
            recordOutcome('win');
            speakGameLine(formatRoundResultSpeech({ kind: 'youWon' }, locale), 'announcer', 'announcer');
          } else if (winnerSeat !== null) {
            playWinSound(false, soundEnabled);
            recordOutcome('loss');
            const winSeatObj = typeof winnerSeat === 'number' ? snapshot.seats[winnerSeat] : undefined;
            const winName = winSeatObj?.name || 'Opponent';
            if (winSeatObj?.isBot) {
              speakGameLine(
                formatRoundResultSpeech({ kind: 'otherWon', name: winName }, locale),
                resolveBotVoiceRole(winName, winnerSeat as number),
                'bot'
              );
            } else {
              speakGameLine(
                formatRoundResultSpeech({ kind: 'otherWon', name: winName }, locale),
                'announcer',
                'announcer'
              );
            }
          }
        }
      }
    },
    [locale, recordOutcome, soundEnabled, speakGameLine]
  );

  const mp = useMultiplayer({
    playerName,
    locale,
    onRtcSignal: (event) => rtcSignalHandlerRef.current(event),
    onSocketReconnected: () => voiceResyncRef.current(),
    onRoomEvent: handleOnlineRoomEvent,
    onSocialAnnouncement: (text) => speakGameLine(text, 'announcer', 'announcer'),
    onVoiceEmote: (emote) => {
      playVoiceCueSound('emote', soundEnabled);
      const validRoles: VoiceRole[] = ['announcer', 'atlas', 'zina', 'rami', 'nour', 'narrator'];
      const role: VoiceRole = validRoles.includes(emote.role as VoiceRole)
        ? (emote.role as VoiceRole)
        : 'announcer';
      const localized = emote.translations?.[locale] || emote.text;
      speakGameLine(`${emote.fromName}: ${localized}`, role, 'reaction');
    },
  });

  const voice = useVoiceCall({
    playerId: mp.playerId,
    matchId: mp.room?.code ?? null,
    sendEvent: mp.sendEvent,
    soundEnabled,
  });

  rtcSignalHandlerRef.current = voice.handleSignal;
  voiceResyncRef.current = voice.resyncVoice;

  // Auto-join room from ?room=CODE invite URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code && code.length >= 4) {
      pendingRoomFromUrlRef.current = code.toUpperCase();
    }
  }, []);

  useEffect(() => {
    if (mp.connectionState === 'online' && pendingRoomFromUrlRef.current && !mp.room) {
      const code = pendingRoomFromUrlRef.current;
      pendingRoomFromUrlRef.current = null;
      mp.joinPrivateRoom(code);
      setActiveTab('games');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [mp.connectionState, mp.room, mp.joinPrivateRoom]);

  useEffect(() => {
    if (mp.room && offline) {
      setOffline(null);
      setActiveTab('games');
    }
  }, [mp.room, offline]);

  const offlineNames = (count: number, isLocalXo = false) =>
    Array.from({ length: count }, (_, idx) => {
      if (idx === 0) return isLocalXo ? 'Player 1' : playerName.trim() || 'You';
      if (isLocalXo) return 'Player 2';
      return BOT_NAMES[(idx - 1) % BOT_NAMES.length];
    });

  // Offline Bot Turn Scheduler for all 5 games
  useEffect(() => {
    if (!offline) return;
    if (offline.kind === 'xo') {
      if (offline.isLocalPassPlay || offline.winnerSeat !== null || offline.turnSeat !== 1) return;
      const timer = window.setTimeout(() => {
        const moveIdx = chooseBotMove(offline.board, 'O', offline.difficulty);
        if (moveIdx < 0) return;
        setOffline((prev) => {
          if (!prev || prev.kind !== 'xo' || prev.winnerSeat !== null || prev.board[moveIdx] !== null) return prev;
          const nextBoard = [...prev.board] as BoardState;
          nextBoard[moveIdx] = 'O';
          const res = evaluateBoard(nextBoard);
          if (res.winner === 'DRAW') {
            playDrawSound(soundEnabled);
            recordOutcome('draw');
            speakGameLine('Round ended in a draw!', 'announcer', 'announcer');
          } else if (res.winner === 'O') {
            playWinSound(false, soundEnabled);
            recordOutcome('loss');
            speakGameLine(pickRandomLine(BOT_REACTION_LINES.win), 'atlas', 'bot');
          } else {
            playMoveSound('O', soundEnabled);
            speakGameLine(`Row ${Math.floor(moveIdx / 3) + 1}, column ${(moveIdx % 3) + 1}. Your turn!`, 'atlas', 'bot');
          }
          return {
            ...prev,
            board: nextBoard,
            turnSeat: res.winner ? 1 : 0,
            winnerSeat: res.winner === 'DRAW' ? 'DRAW' : res.winner === 'O' ? 1 : res.winner === 'X' ? 0 : null,
            winningLine: res.winningLine,
            scores: [
              prev.scores[0] + (res.winner === 'X' ? 1 : 0),
              prev.scores[1] + (res.winner === 'O' ? 1 : 0),
            ],
            draws: prev.draws + (res.winner === 'DRAW' ? 1 : 0),
          };
        });
      }, 560);
      return () => window.clearTimeout(timer);
    }

    if (offline.kind === 'animals' && offline.isLocalPassPlay) return;
    if (offline.kind === 'goalball') {
      let lastFrame = performance.now();
      let rafId = 0;
      const recordedGoalballRoundRef = { done: false };
      const tickGoalball = (now: number) => {
        const dt = Math.min(0.06, Math.max(0.004, (now - lastFrame) / 1000));
        lastFrame = now;
        setOffline((prev) => {
          if (!prev || prev.kind !== 'goalball') return prev;
          const names = offlineNames(2);
          const hadWinner = prev.engine.winnerSeat !== null;
          stepGoalballState(prev.engine, dt, names, {
            botSeats: [1],
            botDifficulty: prev.difficulty,
          });
          if (!hadWinner && prev.engine.winnerSeat !== null && !recordedGoalballRoundRef.done) {
            recordedGoalballRoundRef.done = true;
            recordOutcome(prev.engine.winnerSeat === 0 ? 'win' : 'loss');
            const nextScores = [...prev.scores];
            nextScores[prev.engine.winnerSeat] += 1;
            return { ...prev, scores: nextScores, tick: prev.tick + 1 };
          }
          if (
            prev.engine.phase === 'playing' ||
            prev.engine.phase === 'serving' ||
            prev.engine.phase === 'goal-pause'
          ) {
            return { ...prev, tick: prev.tick + 1 };
          }
          return prev;
        });
        rafId = requestAnimationFrame(tickGoalball);
      };
      rafId = requestAnimationFrame(tickGoalball);
      return () => cancelAnimationFrame(rafId);
    }
    if (offline.kind === 'tennis') {
      let lastFrame = performance.now();
      let rafId = 0;
      const recordedTennisRoundRef = { done: false };
      const tickTennis = (now: number) => {
        const dt = Math.min(0.06, Math.max(0.004, (now - lastFrame) / 1000));
        lastFrame = now;
        setOffline((prev) => {
          if (!prev || prev.kind !== 'tennis') return prev;
          const names = offlineNames(2);
          const hadWinner = prev.engine.winnerSeat !== null;
          stepTennisState(prev.engine, dt, names, {
            botSeats: [1],
            botDifficulty: prev.difficulty,
          });
          if (!hadWinner && prev.engine.winnerSeat !== null && !recordedTennisRoundRef.done) {
            recordedTennisRoundRef.done = true;
            recordOutcome(prev.engine.winnerSeat === 0 ? 'win' : 'loss');
            const nextScores = [...prev.scores];
            nextScores[prev.engine.winnerSeat] += 1;
            return { ...prev, scores: nextScores, tick: prev.tick + 1 };
          }
          if (
            prev.engine.phase === 'playing' ||
            prev.engine.phase === 'serving' ||
            prev.engine.phase === 'point-pause'
          ) {
            return { ...prev, tick: prev.tick + 1 };
          }
          return prev;
        });
        rafId = requestAnimationFrame(tickTennis);
      };
      rafId = requestAnimationFrame(tickTennis);
      return () => cancelAnimationFrame(rafId);
    }
    if (offline.kind === 'truthwheel') {
      const twInterval = window.setInterval(() => {
        setOffline((prev) => {
          if (!prev || prev.kind !== 'truthwheel') return prev;
          const names = offlineNames(prev.playerCount);
          const changed = stepTruthWheelState(prev.engine, Date.now(), names);
          return changed ? { ...prev, tick: prev.tick + 1 } : prev;
        });
      }, 250);

      let botTimeout: number | undefined;
      if (!offline.isLocalPassPlay && offline.engine.winnerSeat === null) {
        const g = offline.engine;
        const activeSeat =
          g.phase === 'PAIR_RESOLVED' || g.phase === 'PROMPT_SELECTION'
            ? g.askerSeat
            : g.phase === 'ANSWER_PHASE' || g.phase === 'FORFEIT_PHASE'
              ? g.targetSeat
              : null;
        if (activeSeat !== null && activeSeat !== 0) {
          const botAction = chooseTruthWheelBotAction(g, activeSeat);
          if (botAction) {
            botTimeout = window.setTimeout(() => {
              setOffline((prev) => {
                if (!prev || prev.kind !== 'truthwheel' || prev.isLocalPassPlay) return prev;
                const names = offlineNames(prev.playerCount);
                const ok = applyTruthWheelAction(
                  prev.engine,
                  activeSeat,
                  botAction,
                  names,
                  Date.now(),
                  { isHost: false }
                );
                if (!ok) return prev;
                const view = toTruthWheelView(prev.engine, locale);
                if (view.phase === 'ANSWER_PHASE' && view.activePrompt) {
                  speakGameLine(view.activePrompt.text, 'announcer', 'announcer');
                } else if (view.phase === 'FORFEIT_PHASE' && view.activePenalty) {
                  speakGameLine(view.activePenalty.text, 'announcer', 'announcer', true);
                }
                return { ...prev, tick: prev.tick + 1 };
              });
            }, g.phase === 'ANSWER_PHASE' ? 2100 : 1200);
          }
        }
      }

      return () => {
        window.clearInterval(twInterval);
        if (botTimeout !== undefined) window.clearTimeout(botTimeout);
      };
    }

    const eng = offline.engine;
    if (eng.winnerSeat !== null || eng.turnSeat === 0) return;
    const names = offlineNames(offline.playerCount);
    const botSeat = eng.turnSeat;
    const botName = names[botSeat] || 'Bot';
    const botRole = resolveBotVoiceRole(botName, botSeat);

    const timer = window.setTimeout(() => {
      setOffline((prev) => {
        if (!prev || prev.kind === 'xo' || prev.kind === 'goalball' || prev.kind === 'tennis' || prev.kind === 'truthwheel' || prev.engine.winnerSeat !== null) return prev;
        if (prev.kind === 'animals' && prev.isLocalPassPlay) return prev;
        if (prev.engine.turnSeat !== botSeat) return prev;

        if (prev.kind === 'animals') {
          const action = chooseAnimalsBotAction(prev.engine, botSeat, locale);
          if (!action) return prev;
          let ok = false;
          if (action.kind === 'animals:select') {
            ok = applyAnimalsSelect(prev.engine, botSeat, action.animal, names, action.animalId);
            if (ok) playVoiceCueSound('emote', soundEnabled);
          } else if (action.kind === 'animals:ask') {
            ok = Boolean(applyAnimalsAsk(prev.engine, botSeat, action.question, names, locale));
            if (ok) playVoiceCueSound('listen', soundEnabled);
          } else if (action.kind === 'animals:answer') {
            ok = applyAnimalsAnswer(prev.engine, botSeat, action.answer, names);
            if (ok) playMoveSound(action.answer === 'yes' ? 'O' : 'X', soundEnabled);
          } else if (action.kind === 'animals:guess') {
            ok = Boolean(applyAnimalsGuess(prev.engine, botSeat, action.guess, names, locale));
            if (ok && prev.engine.winnerSeat === null) playDominoKnockSound(soundEnabled);
          }
          if (!ok) return prev;
          if (prev.engine.winnerSeat !== null) {
            playWinSound(prev.engine.winnerSeat === 0, soundEnabled);
            recordOutcome(prev.engine.winnerSeat === 0 ? 'win' : 'loss');
            speakGameLine(prev.engine.lastAction, botRole, 'bot');
            const nextScores = [...prev.scores];
            nextScores[prev.engine.winnerSeat] += 1;
            return { ...prev, scores: nextScores, tick: prev.tick + 1 };
          }
          speakGameLine(prev.engine.lastAction, botRole, 'bot');
          return { ...prev, tick: prev.tick + 1 };
        }

        if (prev.kind === 'uno') {
          const action = chooseUnoBotAction(prev.engine, botSeat);
          if (action.kind === 'uno:play') {
            applyUnoPlay(prev.engine, botSeat, action.cardId, action.chosenColor, names);
            const low = prev.engine.lastAction.toLowerCase();
            if (low.includes('skip')) playUnoAccentSound('skip', soundEnabled);
            else if (low.includes('reverse')) playUnoAccentSound('reverse', soundEnabled);
            else if (low.includes('wild')) playUnoAccentSound('wild', soundEnabled);
            else if (low.includes('draw')) playUnoAccentSound('draw', soundEnabled);
            else playCardSnapSound(soundEnabled);
          } else if (action.kind === 'uno:draw') {
            applyUnoDraw(prev.engine, botSeat, names);
            playCardDrawSound(soundEnabled);
          } else {
            applyUnoPass(prev.engine, botSeat, names);
            playDominoKnockSound(soundEnabled);
          }
          if (prev.engine.winnerSeat !== null) {
            playWinSound(prev.engine.winnerSeat === 0, soundEnabled);
            recordOutcome(prev.engine.winnerSeat === 0 ? 'win' : 'loss');
            speakGameLine(pickRandomLine(BOT_REACTION_LINES.win), botRole, 'bot');
            const nextScores = [...prev.scores];
            nextScores[prev.engine.winnerSeat] += 1;
            return { ...prev, scores: nextScores, tick: prev.tick + 1 };
          }
          speakGameLine(prev.engine.lastAction, botRole, 'bot');
          return { ...prev, tick: prev.tick + 1 };
        }

        if (prev.kind === 'domino') {
          const action = chooseDominoBotAction(prev.engine, botSeat);
          if (action.kind === 'domino:play') {
            applyDominoPlay(prev.engine, botSeat, action.tileId, action.end, names);
            playDominoClackSound(soundEnabled);
          } else if (action.kind === 'domino:draw') {
            applyDominoDraw(prev.engine, botSeat, names);
            playCardDrawSound(soundEnabled);
          } else {
            applyDominoPass(prev.engine, botSeat, names);
            playDominoKnockSound(soundEnabled);
          }
          if (prev.engine.winnerSeat !== null) {
            playWinSound(prev.engine.winnerSeat === 0, soundEnabled);
            recordOutcome(prev.engine.winnerSeat === 0 ? 'win' : 'loss');
            const winLine = localizeGameActionSummary('domino', prev.engine.lastAction, locale);
            window.setTimeout(() => speakGameLine(winLine, botRole, 'bot'), 0);
            const nextScores = [...prev.scores];
            nextScores[prev.engine.winnerSeat] += 1;
            return { ...prev, scores: nextScores, tick: prev.tick + 1 };
          }
          const { openLeft, openRight } = getDominoOpenEnds(prev.engine.chain);
          const prefix =
            action.kind === 'domino:play'
              ? locale === 'ar'
                ? `لعب ${botName}`
                : locale === 'es'
                  ? `${botName} jugó`
                  : locale === 'pl'
                    ? `${botName} zagrał`
                    : `${botName} played`
              : localizeGameActionSummary('domino', prev.engine.lastAction, locale);
          const line =
            openLeft !== null && openRight !== null
              ? formatDominoOpenEndsSpeech(openLeft, openRight, locale, {
                  prefix,
                  yourTurn: prev.engine.turnSeat === 0,
                })
              : prefix;
          window.setTimeout(() => speakGameLine(line, 'announcer', 'announcer'), 0);
          return { ...prev, tick: prev.tick + 1 };
        }

        const action = chooseLkartaBotAction(prev.engine, botSeat);
        if (action.kind === 'lkarta:play') {
          applyLkartaPlay(prev.engine, botSeat, action.cardId, action.chosenSuit, names);
          const low = prev.engine.lastAction.toLowerCase();
          if (low.includes('hez 2') || low.includes('draw two') || low.includes('+2')) playLkartaAccentSound('hez2', soundEnabled);
          else if (low.includes('skip')) playLkartaAccentSound('skip', soundEnabled);
          else if (low.includes('7') || low.includes('wild')) playLkartaAccentSound('wild7', soundEnabled);
          else playLkartaAccentSound('play', soundEnabled);
        } else if (action.kind === 'lkarta:draw') {
          applyLkartaDraw(prev.engine, botSeat, names);
          playLkartaAccentSound('draw', soundEnabled);
        } else {
          applyLkartaPass(prev.engine, botSeat, names);
          playDominoKnockSound(soundEnabled);
        }
        if (prev.engine.winnerSeat !== null) {
          playWinSound(prev.engine.winnerSeat === 0, soundEnabled);
          recordOutcome(prev.engine.winnerSeat === 0 ? 'win' : 'loss');
          speakGameLine(prev.engine.lastAction, botRole, 'bot');
          const nextScores = [...prev.scores];
          nextScores[prev.engine.winnerSeat] += 1;
          return { ...prev, scores: nextScores, tick: prev.tick + 1 };
        }
        speakGameLine(prev.engine.lastAction, botRole, 'bot');
        return { ...prev, tick: prev.tick + 1 };
      });
    }, offline.kind === 'domino' ? 2200 : 760);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offline, soundEnabled, recordOutcome]);

  // Decoupled offline RoundResolver -> MatchResolver hook
  useEffect(() => {
    if (!offline || !offlineMatch) return;
    if (offlineMatch.phase === 'MATCH_END' || offlineMatch.phase === 'ROUND_END') return;
    const rawWinner =
      offline.kind === 'xo' ? offline.winnerSeat : offline.engine.winnerSeat;
    if (rawWinner === null) return;
    if (recordedOfflineRoundRef.current === offline.round) return;
    recordedOfflineRoundRef.current = offline.round;

    const pCount = offline.kind === 'xo' ? 2 : offline.playerCount;
    const handPointsBySeat: Record<number, number> | undefined =
      offline.kind === 'domino'
        ? Object.fromEntries(offline.engine.hands.map((h, i) => [i, getDominoHandPoints(h)]))
        : offline.kind === 'uno'
          ? Object.fromEntries(offline.engine.hands.map((h, i) => [i, getUnoHandPoints(h)]))
          : offline.kind === 'lkarta'
            ? Object.fromEntries(offline.engine.hands.map((h, i) => [i, getLkartaHandPoints(h)]))
            : undefined;

    const roundOutcome = resolveRoundOutcome({
      gameType: offline.kind,
      winnerSeat: rawWinner,
      participatingSeats: Array.from({ length: pCount }, (_, i) => i),
      handPointsBySeat,
    });
    const names = offlineNames(pCount);
    setOfflineMatch((prev) =>
      prev ? applyMatchResolution(prev, roundOutcome, names) : prev
    );
  }, [offline, offlineMatch]);

  const startOfflineBot = useCallback(
    (
      gameType: GameType,
      count: number,
      difficulty: BotDifficulty,
      matchConfig?: Partial<RoomMatchConfig>
    ) => {
      const clamped = Math.max(2, Math.min(4, count));
      const normalizedConfig = normalizeMatchConfig(gameType, matchConfig);
      recordedOfflineRoundRef.current = null;
      setOfflineMatch(
        createMatchState(
          normalizedConfig,
          gameType === 'xo' || gameType === 'animals' || gameType === 'goalball' || gameType === 'tennis'
            ? 2
            : clamped
        )
      );
      setActiveTab('games');
      if (gameType === 'xo') {
        setOffline({
          kind: 'xo',
          isLocalPassPlay: false,
          difficulty,
          board: createEmptyBoard(),
          turnSeat: 0,
          startingSeat: 0,
          winnerSeat: null,
          winningLine: null,
          scores: [0, 0],
          draws: 0,
          round: 1,
        });
        speakGameLine('XO match started against Atlas Bot. Your turn as X!', 'announcer', 'announcer');
      } else if (gameType === 'uno') {
        setOffline({
          kind: 'uno',
          playerCount: clamped,
          engine: initUnoGame(clamped, 0),
          scores: Array(clamped).fill(0),
          round: 1,
          tick: 0,
        });
        speakGameLine(`UNO table ready with ${clamped - 1} ${clamped - 1 === 1 ? 'bot' : 'bots'}. Cards are dealt, your turn!`, 'announcer', 'announcer');
      } else if (gameType === 'domino') {
        setOffline({
          kind: 'domino',
          playerCount: clamped,
          engine: initDominoGame(clamped),
          scores: Array(clamped).fill(0),
          round: 1,
          tick: 0,
        });
        speakGameLine(formatDominoReadySpeech(clamped - 1, locale), 'announcer', 'announcer');
      } else if (gameType === 'animals') {
        setOffline({
          kind: 'animals',
          isLocalPassPlay: false,
          playerCount: 2,
          engine: initAnimalsGame(1),
          scores: [0, 0],
          round: 1,
          tick: 0,
        });
        speakGameLine('Animal Quiz started! Atlas Bot is secretly choosing an animal for you to guess.', 'announcer', 'announcer');
      } else if (gameType === 'goalball') {
        setOffline({
          kind: 'goalball',
          difficulty,
          playerCount: 2,
          engine: initGoalballGame(0, false),
          scores: [0, 0],
          round: 1,
          tick: 0,
        });
        speakGameLine('Goalball ready. Put on headphones or turn on stereo sound. Press Start or Enter to play. Use W A S D or one-finger swipes to move, and Space to check the score. First to 5 goals wins.', 'announcer', 'announcer', true);
      } else if (gameType === 'tennis') {
        setOffline({
          kind: 'tennis',
          difficulty,
          playerCount: 2,
          engine: initTennisGame(0, false),
          scores: [0, 0],
          round: 1,
          tick: 0,
        });
        speakGameLine('Grand Slam Tennis ready on Center Court. Put on headphones for stereo audio. Press Start or Enter to play. Use A and D or one-finger swipes to move, Space or tap to swing and serve, and S for the score. First to 3 games wins.', 'announcer', 'announcer', true);
      } else if (gameType === 'truthwheel') {
        setOffline({
          kind: 'truthwheel',
          isLocalPassPlay: false,
          playerCount: clamped,
          engine: initTruthWheelGame(clamped),
          scores: Array(clamped).fill(0),
          round: 1,
          tick: 0,
        });
        speakGameLine(`Truth and Forfeit Wheel ready with ${clamped - 1} ${clamped - 1 === 1 ? 'bot' : 'bots'}. Choose intensity and spin!`, 'announcer', 'announcer');
      } else {
        setOffline({
          kind: 'lkarta',
          playerCount: clamped,
          engine: initLkartaGame(clamped, 0),
          scores: Array(clamped).fill(0),
          round: 1,
          tick: 0,
        });
        speakGameLine(`Moroccan Lkarta Hez 2 table ready with ${clamped - 1} ${clamped - 1 === 1 ? 'bot' : 'bots'}. Your turn!`, 'announcer', 'announcer');
      }
    },
    [locale, speakGameLine]
  );

  const startLocalXO = useCallback(() => {
    setActiveTab('games');
    setOffline({
      kind: 'xo',
      isLocalPassPlay: true,
      difficulty: 'medium',
      board: createEmptyBoard(),
      turnSeat: 0,
      startingSeat: 0,
      winnerSeat: null,
      winningLine: null,
      scores: [0, 0],
      draws: 0,
      round: 1,
    });
    speakGameLine('Local Pass and Play XO started. Player 1 goes first!', 'announcer', 'announcer');
  }, [speakGameLine]);

  const startLocalAnimals = useCallback(() => {
    setActiveTab('games');
    setOffline({
      kind: 'animals',
      isLocalPassPlay: true,
      playerCount: 2,
      engine: initAnimalsGame(0),
      scores: [0, 0],
      round: 1,
      tick: 0,
    });
    speakGameLine('Local Pass and Play Animal Quiz started. Player 1, secretly pick an animal!', 'announcer', 'announcer');
  }, [speakGameLine]);

  const startLocalTruthWheel = useCallback(
    (count: number) => {
      const clamped = Math.max(2, Math.min(4, count));
      setActiveTab('games');
      setOffline({
        kind: 'truthwheel',
        isLocalPassPlay: true,
        playerCount: clamped,
        engine: initTruthWheelGame(clamped),
        scores: Array(clamped).fill(0),
        round: 1,
        tick: 0,
      });
      speakGameLine(`Local Pass and Play Truth Wheel started for ${clamped} players!`, 'announcer', 'announcer');
    },
    [speakGameLine]
  );

  const handleOfflineAction = useCallback(
    (action: GameAction) => {
      setOffline((prev) => {
        if (!prev) return prev;
        if (prev.kind === 'xo' && action.kind === 'xo:move') {
          if (prev.winnerSeat !== null || prev.board[action.index] !== null) return prev;
          if (!prev.isLocalPassPlay && prev.turnSeat !== 0) return prev;
          const sym: SymbolMark = prev.turnSeat === 0 ? 'X' : 'O';
          const nextBoard = [...prev.board] as BoardState;
          nextBoard[action.index] = sym;
          const res = evaluateBoard(nextBoard);
          if (res.winner === 'DRAW') {
            playDrawSound(soundEnabled);
            if (!prev.isLocalPassPlay) recordOutcome('draw');
            speakGameLine('Round ended in a draw!', 'announcer', 'announcer');
          } else if (res.winner) {
            playWinSound(res.winner === 'X', soundEnabled);
            if (!prev.isLocalPassPlay) recordOutcome(res.winner === 'X' ? 'win' : 'loss');
            speakGameLine(`${res.winner} won this round!`, 'announcer', 'announcer');
          } else {
            playMoveSound(sym, soundEnabled);
          }
          return {
            ...prev,
            board: nextBoard,
            turnSeat: res.winner ? prev.turnSeat : prev.turnSeat === 0 ? 1 : 0,
            winnerSeat: res.winner === 'DRAW' ? 'DRAW' : res.winner === 'X' ? 0 : res.winner === 'O' ? 1 : null,
            winningLine: res.winningLine,
            scores: [
              prev.scores[0] + (res.winner === 'X' ? 1 : 0),
              prev.scores[1] + (res.winner === 'O' ? 1 : 0),
            ],
            draws: prev.draws + (res.winner === 'DRAW' ? 1 : 0),
          };
        }

        if (prev.kind === 'uno') {
          const names = offlineNames(prev.playerCount);
          let ok = false;
          if (action.kind === 'uno:play') {
            ok = applyUnoPlay(prev.engine, 0, action.cardId, action.chosenColor, names);
            if (ok) {
              const low = prev.engine.lastAction.toLowerCase();
              if (low.includes('skip')) playUnoAccentSound('skip', soundEnabled);
              else if (low.includes('reverse')) playUnoAccentSound('reverse', soundEnabled);
              else if (low.includes('wild')) playUnoAccentSound('wild', soundEnabled);
              else if (low.includes('draw')) playUnoAccentSound('draw', soundEnabled);
              else playCardSnapSound(soundEnabled);
            }
          } else if (action.kind === 'uno:draw') {
            ok = applyUnoDraw(prev.engine, 0, names);
            if (ok) playCardDrawSound(soundEnabled);
          } else if (action.kind === 'uno:pass') {
            ok = applyUnoPass(prev.engine, 0, names);
            if (ok) playDominoKnockSound(soundEnabled);
          } else if (action.kind === 'uno:shout') {
            ok = applyUnoShout(prev.engine, 0, names);
            if (ok) {
              playUnoAccentSound('shout', soundEnabled);
              speakGameLine('UNO! One card left!', 'announcer', 'announcer');
            }
          }
          if (!ok) return prev;
          if (prev.engine.winnerSeat !== null) {
            playWinSound(prev.engine.winnerSeat === 0, soundEnabled);
            recordOutcome(prev.engine.winnerSeat === 0 ? 'win' : 'loss');
            speakGameLine(prev.engine.winnerSeat === 0 ? 'You won UNO! Incredible round!' : prev.engine.lastAction, 'announcer', 'announcer');
            const nextScores = [...prev.scores];
            nextScores[prev.engine.winnerSeat] += 1;
            return { ...prev, scores: nextScores, tick: prev.tick + 1 };
          }
          return { ...prev, tick: prev.tick + 1 };
        }

        if (prev.kind === 'domino') {
          const names = offlineNames(prev.playerCount);
          let ok = false;
          if (action.kind === 'domino:play') {
            ok = applyDominoPlay(prev.engine, 0, action.tileId, action.end, names);
            if (ok) playDominoClackSound(soundEnabled);
          } else if (action.kind === 'domino:draw') {
            ok = applyDominoDraw(prev.engine, 0, names);
            if (ok) playCardDrawSound(soundEnabled);
          } else if (action.kind === 'domino:pass') {
            ok = applyDominoPass(prev.engine, 0, names);
            if (ok) playDominoKnockSound(soundEnabled);
          }
          if (!ok) return prev;
          if (prev.engine.winnerSeat !== null) {
            playWinSound(prev.engine.winnerSeat === 0, soundEnabled);
            recordOutcome(prev.engine.winnerSeat === 0 ? 'win' : 'loss');
            const winLine = localizeGameActionSummary('domino', prev.engine.lastAction, locale);
            window.setTimeout(() => speakGameLine(winLine, 'announcer', 'announcer'), 0);
            const nextScores = [...prev.scores];
            nextScores[prev.engine.winnerSeat] += 1;
            return { ...prev, scores: nextScores, tick: prev.tick + 1 };
          }
          const { openLeft, openRight } = getDominoOpenEnds(prev.engine.chain);
          if (openLeft !== null && openRight !== null) {
            const prefix =
              action.kind === 'domino:play'
                ? undefined
                : localizeGameActionSummary('domino', prev.engine.lastAction, locale);
            const line = formatDominoOpenEndsSpeech(openLeft, openRight, locale, { prefix });
            window.setTimeout(() => speakGameLine(line, 'announcer', 'announcer'), 0);
          }
          return { ...prev, tick: prev.tick + 1 };
        }

        if (prev.kind === 'lkarta') {
          const names = offlineNames(prev.playerCount);
          let ok = false;
          if (action.kind === 'lkarta:play') {
            ok = applyLkartaPlay(prev.engine, 0, action.cardId, action.chosenSuit, names);
            if (ok) {
              const low = prev.engine.lastAction.toLowerCase();
              if (low.includes('hez 2') || low.includes('draw two') || low.includes('+2')) playLkartaAccentSound('hez2', soundEnabled);
              else if (low.includes('skip')) playLkartaAccentSound('skip', soundEnabled);
              else if (low.includes('7') || low.includes('wild')) playLkartaAccentSound('wild7', soundEnabled);
              else playLkartaAccentSound('play', soundEnabled);
            }
          } else if (action.kind === 'lkarta:draw') {
            ok = applyLkartaDraw(prev.engine, 0, names);
            if (ok) playLkartaAccentSound('draw', soundEnabled);
          } else if (action.kind === 'lkarta:pass') {
            ok = applyLkartaPass(prev.engine, 0, names);
            if (ok) playDominoKnockSound(soundEnabled);
          }
          if (!ok) return prev;
          if (prev.engine.winnerSeat !== null) {
            playWinSound(prev.engine.winnerSeat === 0, soundEnabled);
            recordOutcome(prev.engine.winnerSeat === 0 ? 'win' : 'loss');
            speakGameLine(prev.engine.lastAction, 'announcer', 'announcer');
            const nextScores = [...prev.scores];
            nextScores[prev.engine.winnerSeat] += 1;
            return { ...prev, scores: nextScores, tick: prev.tick + 1 };
          }
          return { ...prev, tick: prev.tick + 1 };
        }

        if (prev.kind === 'animals') {
          const names = offlineNames(2, prev.isLocalPassPlay);
          const actorSeat = prev.isLocalPassPlay ? prev.engine.turnSeat : 0;
          let ok = false;
          if (action.kind === 'animals:select') {
            ok = applyAnimalsSelect(prev.engine, actorSeat, action.animal, names, action.animalId);
            if (ok) playVoiceCueSound('emote', soundEnabled);
          } else if (action.kind === 'animals:ask') {
            ok = Boolean(applyAnimalsAsk(prev.engine, actorSeat, action.question, names, locale));
            if (ok) playVoiceCueSound('listen', soundEnabled);
          } else if (action.kind === 'animals:answer') {
            ok = applyAnimalsAnswer(prev.engine, actorSeat, action.answer, names);
            if (ok) playMoveSound(action.answer === 'yes' ? 'O' : 'X', soundEnabled);
          } else if (action.kind === 'animals:guess') {
            ok = Boolean(applyAnimalsGuess(prev.engine, actorSeat, action.guess, names, locale));
            if (ok && prev.engine.winnerSeat === null) {
              playDominoKnockSound(soundEnabled);
              speakGameLine(prev.engine.lastAction, 'announcer', 'announcer');
            }
          }
          if (!ok) return prev;
          if (prev.engine.winnerSeat !== null) {
            playWinSound(prev.engine.winnerSeat === 0, soundEnabled);
            if (!prev.isLocalPassPlay) {
              recordOutcome(prev.engine.winnerSeat === 0 ? 'win' : 'loss');
            }
            speakGameLine(prev.engine.lastAction, 'announcer', 'announcer');
            const nextScores = [...prev.scores];
            nextScores[prev.engine.winnerSeat] += 1;
            return { ...prev, scores: nextScores, tick: prev.tick + 1 };
          }
          return { ...prev, tick: prev.tick + 1 };
        }

        if (prev.kind === 'goalball') {
          const names = offlineNames(2);
          if (action.kind === 'goalball:defend') {
            applyGoalballDefend(prev.engine, 0, action.lane, names);
            return { ...prev, tick: prev.tick + 1 };
          }
          if (action.kind === 'goalball:throw') {
            applyGoalballThrow(prev.engine, 0, action.target, names);
            return { ...prev, tick: prev.tick + 1 };
          }
          if (action.kind === 'goalball:move') {
            applyGoalballMove(prev.engine, 0, action.direction, names);
            return { ...prev, tick: prev.tick + 1 };
          }
          if (action.kind === 'goalball:start') {
            startGoalballMatch(prev.engine, names);
            return { ...prev, tick: prev.tick + 1 };
          }
          if (action.kind === 'goalball:pause') {
            toggleGoalballPause(prev.engine);
            return { ...prev, tick: prev.tick + 1 };
          }
          if (action.kind === 'goalball:restart') {
            restartGoalballMatch(prev.engine);
            return { ...prev, round: prev.round + 1, tick: prev.tick + 1 };
          }
          return prev;
        }

        if (prev.kind === 'tennis') {
          const names = offlineNames(2);
          if (action.kind === 'tennis:action') {
            applyTennisAction(prev.engine, 0, action.action, names);
            return { ...prev, tick: prev.tick + 1 };
          }
          if (action.kind === 'tennis:start') {
            startTennisMatch(prev.engine, names);
            return { ...prev, tick: prev.tick + 1 };
          }
          if (action.kind === 'tennis:pause') {
            toggleTennisPause(prev.engine);
            return { ...prev, tick: prev.tick + 1 };
          }
          if (action.kind === 'tennis:restart') {
            restartTennisMatch(prev.engine);
            return { ...prev, round: prev.round + 1, tick: prev.tick + 1 };
          }
          return prev;
        }

        if (prev.kind === 'truthwheel') {
          if (!action.kind.startsWith('truthwheel:')) return prev;
          const names = prev.isLocalPassPlay
            ? Array.from({ length: prev.playerCount }, (_, i) => `Player ${i + 1}`)
            : offlineNames(prev.playerCount);
          const ok = applyTruthWheelAction(
            prev.engine,
            0,
            action as TruthWheelActionInput,
            names,
            Date.now(),
            { isHost: true, isLocalPassPlay: prev.isLocalPassPlay }
          );
          if (!ok) return prev;
          const view = toTruthWheelView(prev.engine, locale);
          if (view.phase === 'ANSWER_PHASE' && view.activePrompt) {
            speakGameLine(view.activePrompt.text, 'announcer', 'announcer');
          } else if (view.phase === 'FORFEIT_PHASE' && view.activePenalty) {
            speakGameLine(view.activePenalty.text, 'announcer', 'announcer', true);
          }
          return { ...prev, tick: prev.tick + 1 };
        }

        return prev;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, soundEnabled, recordOutcome, playerName, speakGameLine]
  );

  const handleOfflineRematch = useCallback(() => {
    recordedOfflineRoundRef.current = null;
    let nextRoundNumber = 1;
    if (offlineMatch) {
      if (offlineMatch.phase === 'MATCH_END') {
        const fresh = createMatchState(offlineMatch.config, offlineMatch.scoreboard.length);
        setOfflineMatch(fresh);
        nextRoundNumber = 1;
      } else {
        const adv = advanceToNextRound(offlineMatch);
        setOfflineMatch(adv);
        nextRoundNumber = adv.roundNumber;
      }
    }
    setOffline((prev) => {
      if (!prev) return prev;
      const nextRound = offlineMatch ? nextRoundNumber : prev.round + 1;
      if (prev.kind === 'xo') {
        const nextStart = prev.startingSeat === 0 ? 1 : 0;
        return {
          ...prev,
          board: createEmptyBoard(),
          startingSeat: nextStart,
          turnSeat: nextStart,
          winnerSeat: null,
          winningLine: null,
          round: nextRound,
        };
      }
      if (prev.kind === 'uno') {
        return { ...prev, engine: initUnoGame(prev.playerCount, nextRound % prev.playerCount), round: nextRound, tick: prev.tick + 1 };
      }
      if (prev.kind === 'domino') {
        return { ...prev, engine: initDominoGame(prev.playerCount), round: nextRound, tick: prev.tick + 1 };
      }
      if (prev.kind === 'animals') {
        return { ...prev, engine: initAnimalsGame(nextRound % 2), round: nextRound, tick: prev.tick + 1 };
      }
      if (prev.kind === 'goalball') {
        restartGoalballMatch(prev.engine);
        return { ...prev, round: nextRound, tick: prev.tick + 1 };
      }
      if (prev.kind === 'tennis') {
        restartTennisMatch(prev.engine);
        return { ...prev, round: nextRound, tick: prev.tick + 1 };
      }
      if (prev.kind === 'truthwheel') {
        return {
          ...prev,
          engine: initTruthWheelGame(prev.playerCount),
          round: nextRound,
          tick: prev.tick + 1,
        };
      }
      return { ...prev, engine: initLkartaGame(prev.playerCount, nextRound % prev.playerCount), round: nextRound, tick: prev.tick + 1 };
    });
  }, [offlineMatch]);

  const handleLeaveOnline = useCallback(() => {
    voice.leaveVoice();
    voice.resetVoice();
    recordedOnlineRoundRef.current = null;
    lastAnnouncedTurnRef.current = '';
    lastOnlineActionTextRef.current = '';
    mp.leaveRoom();
  }, [mp, voice]);

  const handleRequestLeaveTable = useCallback(() => {
    setTableOptionsOpen(false);
    setVoiceSheetOpen(false);
    setLeaveDialogOpen(true);
  }, []);

  const handleCancelLeaveTable = useCallback(() => {
    setLeaveDialogOpen(false);
  }, []);

  const handleConfirmLeaveTable = useCallback(() => {
    setLeaveDialogOpen(false);
    setTableOptionsOpen(false);
    setVoiceSheetOpen(false);
    if (mp.room) {
      handleLeaveOnline();
    } else {
      setOffline(null);
      setOfflineMatch(null);
      recordedOfflineRoundRef.current = null;
    }
  }, [mp.room, handleLeaveOnline]);

  const handleMarkThreadRead = useCallback((peerId: string) => {
    setDmLastRead((prev) => {
      const nowTs = Date.now();
      if ((prev[peerId] || 0) >= nowTs - 150) return prev;
      const next = { ...prev, [peerId]: nowTs };
      saveDmReadState(next);
      return next;
    });
  }, []);

  const handleMessageUser = useCallback(
    (userId: string, userName: string) => {
      setSelectedDmPeer({ id: userId, name: userName });
      handleMarkThreadRead(userId);
      setActiveTab('messages');
    },
    [handleMarkThreadRead]
  );

  const handleSaveProfile = useCallback(
    (next: PlayerProfile) => {
      saveStoredProfile(next);
      setPlayerProfile(next);
      setPlayerName(next.nickname);
      saveStoredPlayerName(next.nickname);
      a11y.announceOnly(
        locale === 'ar'
          ? 'تم حفظ بيانات ملفك الشخصي.'
          : locale === 'es'
            ? 'Perfil guardado.'
            : locale === 'pl'
              ? 'Profil zapisany.'
              : 'Profile saved.'
      );
    },
    [a11y, locale]
  );

  const handleDeactivateAccount = useCallback(() => {
    if (mp.room) handleLeaveOnline();
    setOffline(null);
    setOfflineMatch(null);
    setTableOptionsOpen(false);
    setVoiceSheetOpen(false);
    clearSubPages();
    setAccountDeactivated(true);
    setAccountDeactivatedState(true);
    a11y.announceOnly(
      locale === 'ar'
        ? 'تم تعطيل حسابك مؤقتاً.'
        : locale === 'es'
          ? 'Tu cuenta está desactivada temporalmente.'
          : locale === 'pl'
            ? 'Twoje konto zostało tymczasowo dezaktywowane.'
            : 'Your account has been temporarily deactivated.'
    );
  }, [mp.room, handleLeaveOnline, clearSubPages, a11y, locale]);

  const handleReactivateAccount = useCallback(() => {
    setAccountDeactivated(false);
    setAccountDeactivatedState(false);
    setActiveTab('games');
    a11y.announceOnly(
      locale === 'ar'
        ? 'مرحباً بعودتك! تم إعادة تفعيل حسابك.'
        : locale === 'es'
          ? '¡Bienvenido de nuevo! Tu cuenta está activa.'
          : locale === 'pl'
            ? 'Witamy z powrotem! Twoje konto jest aktywne.'
            : 'Welcome back! Your account has been reactivated.'
    );
  }, [a11y, locale]);

  const handleConfirmDeleteAccount = useCallback(
    async (reason: DeletionReasonId, customReason?: string) => {
      const res = await fetch('/api/player/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: mp.playerId,
          reason,
          customReason,
        }),
      });
      if (!res.ok) {
        throw new Error('Failed to delete account');
      }
      voice.leaveVoice();
      voice.resetVoice();
      clearStoredProfile();
      try {
        localStorage.removeItem(STATS_KEY);
        localStorage.removeItem(DM_READ_KEY);
      } catch {
        // ignore storage errors
      }
      mp.resetAccount();
      setStats({ wins: 0, losses: 0, draws: 0 });
      setDmLastRead({});
      setSelectedDmPeer(null);
      setOffline(null);
      setOfflineMatch(null);
      setTableOptionsOpen(false);
      setVoiceSheetOpen(false);
      setLeaveDialogOpen(false);
      setDeleteFlowOpen(false);
      clearSubPages();
      setAccountDeactivatedState(false);
      setPlayerName('');
      setPlayerProfile(null);
      setActiveTab('games');
      a11y.announceOnly(
        locale === 'ar'
          ? 'تم حذف حسابك نهائياً.'
          : locale === 'es'
            ? 'Tu cuenta ha sido eliminada permanentemente.'
            : locale === 'pl'
              ? 'Twoje konto zostało trwale usunięte.'
              : 'Your account has been permanently deleted.'
      );
    },
    [mp, voice, clearSubPages, a11y, locale]
  );

  // Describe the active table for "Read Table" voice reader and AI Host context
  const describeActiveTable = useCallback((): string => {
    const room = mp.room;
    if (room && room.status !== 'waiting') {
      const watching = Boolean(room.isSpectator || room.yourSeat === -1);
      const seatCounts = room.seats.map((s) => `${s.name} ${s.handCount}`).join(', ');
      if (room.game.kind === 'xo') {
        const g = room.game.data;
        const marks = g.board.map((c, i) => `${i + 1}:${c || 'empty'}`).join(', ');
        if (watching) {
          const turnName = room.seats[g.turnSeat]?.name || 'Player';
          return `Spectating XO. ${turnName}'s turn. Board: ${marks}.`;
        }
        return `Online XO. ${g.turnSeat === room.yourSeat ? 'It is your turn.' : 'Waiting for opponent.'} Board: ${marks}.`;
      }
      if (room.game.kind === 'uno') {
        const g = room.game.data;
        if (watching) {
          const turnName = room.seats[g.turnSeat]?.name || 'Player';
          return `Spectating UNO. Top card is ${g.topCard.color} ${g.topCard.value}, active color ${g.activeColor}. ${turnName}'s turn. Card counts: ${seatCounts}.`;
        }
        return `Online UNO. Top card is ${g.topCard.color} ${g.topCard.value}, active color ${g.activeColor}. You have ${g.yourHand.length} cards: ${g.yourHand.map((c) => `${c.color} ${c.value}`).join(', ')}. ${g.turnSeat === room.yourSeat ? 'Your turn.' : 'Opponent turn.'}`;
      }
      if (room.game.kind === 'domino') {
        const g = room.game.data;
        const endsText =
          g.openLeft !== null && g.openRight !== null
            ? formatDominoOpenEndsSpeech(g.openLeft, g.openRight, locale)
            : locale === 'ar'
              ? 'اللوحة فارغة.'
              : locale === 'es'
                ? 'El tablero está vacío.'
                : locale === 'pl'
                  ? 'Plansza jest pusta.'
                  : 'The board is empty.';
        const turnName = room.seats[g.turnSeat]?.name || 'Player';
        if (watching) {
          if (locale === 'ar') return `مشاهدة الدومينو. ${endsText} المتبقي ${g.boneyardCount}. دور ${turnName}. عدد القطع: ${seatCounts}.`;
          if (locale === 'es') return `Viendo Dominó. ${endsText} Pozo: ${g.boneyardCount}. Turno de ${turnName}. Fichas: ${seatCounts}.`;
          if (locale === 'pl') return `Oglądasz Domino. ${endsText} Pula: ${g.boneyardCount}. Tura: ${turnName}. Kamienie: ${seatCounts}.`;
          return `Spectating Domino. ${endsText} Boneyard has ${g.boneyardCount} tiles. ${turnName}'s turn. Tile counts: ${seatCounts}.`;
        }
        const hand = g.yourHand.map((t) => `${t.left}–${t.right}`).join(', ');
        const isMine = g.turnSeat === room.yourSeat;
        if (locale === 'ar') return `دومينو. ${endsText} المتبقي ${g.boneyardCount}. قطعك: ${hand}. ${isMine ? 'دورك الآن.' : `دور ${turnName}.`}`;
        if (locale === 'es') return `Dominó. ${endsText} Pozo: ${g.boneyardCount}. Tus fichas: ${hand}. ${isMine ? 'Tu turno.' : `Turno de ${turnName}.`}`;
        if (locale === 'pl') return `Domino. ${endsText} Pula: ${g.boneyardCount}. Twoje kamienie: ${hand}. ${isMine ? 'Twoja kolej.' : `Tura: ${turnName}.`}`;
        return `Online Domino. ${endsText} Boneyard has ${g.boneyardCount} tiles. Your tiles: ${hand}. ${isMine ? 'Your turn.' : 'Opponent turn.'}`;
      }
      if (room.game.kind === 'animals') {
        const g = room.game.data;
        const secretPart =
          g.secretAnimal && (!watching && room.yourSeat === g.selectorSeat || g.winnerSeat !== null)
            ? `Secret animal is ${g.secretAnimal}. `
            : '';
        if (watching) {
          const turnName = room.seats[g.turnSeat]?.name || 'Player';
          return `Spectating Animal Quiz. Phase ${g.phase}. ${secretPart}Questions asked: ${g.questionsAsked}. ${g.pendingQuestion ? `Pending question: ${g.pendingQuestion}. ` : ''}${turnName}'s turn.`;
        }
        return `Online Animal Quiz. Phase ${g.phase}. ${secretPart}Questions asked: ${g.questionsAsked}. ${g.pendingQuestion ? `Pending question: ${g.pendingQuestion}. ` : ''}${g.turnSeat === room.yourSeat ? 'Your turn.' : 'Waiting for opponent.'}`;
      }
      if (room.game.kind === 'goalball') {
        const g = room.game.data;
        if (watching) {
          const p0 = room.seats[0]?.name || 'Player 1';
          const p1 = room.seats[1]?.name || 'Player 2';
          return `Spectating Goalball. Score: ${p0} ${g.scores[0]}, ${p1} ${g.scores[1]}. Speed ${g.speedMultiplier.toFixed(1)}x. Phase: ${g.phase}.`;
        }
        const opp = room.yourSeat === 0 ? 1 : 0;
        return `Online Goalball. Score: You ${g.scores[room.yourSeat]}, Opponent ${g.scores[opp]}. Speed ${g.speedMultiplier.toFixed(1)}x. Phase: ${g.phase}.`;
      }
      if (room.game.kind === 'tennis') {
        const g = room.game.data;
        const names: [string, string] = [
          room.seats[0]?.name || 'Player 1',
          room.seats[1]?.name || 'Player 2',
        ];
        if (watching) {
          return `Spectating Grand Slam Tennis. Games: ${names[0]} ${g.games[0]}, ${names[1]} ${g.games[1]}. Points: ${formatTennisPointScore(g.points, g.servingSeat, names)}. Phase: ${g.phase}.`;
        }
        const opp = room.yourSeat === 0 ? 1 : 0;
        return `Online Grand Slam Tennis. Games: You ${g.games[room.yourSeat]}, Opponent ${g.games[opp]}. Points: ${formatTennisPointScore(g.points, g.servingSeat, names)}. Phase: ${g.phase}.`;
      }
      if (room.game.kind === 'truthwheel') {
        const tw = room.game.data;
        const asker = tw.askerSeat !== null ? room.seats[tw.askerSeat]?.name || 'Asker' : 'none';
        const target = tw.targetSeat !== null ? room.seats[tw.targetSeat]?.name || 'Target' : 'none';
        return `Truth and Forfeit Wheel. Phase ${tw.phase}. Turn ${tw.turnIndex + 1} of ${tw.totalTurns}. Asker ${asker}, Target ${target}. ${tw.activePrompt ? `Prompt: ${tw.activePrompt.text}. ` : ''}${tw.activePenalty ? `Penalty: ${tw.activePenalty.text}.` : ''}`;
      }
      const g = room.game.data;
      if (watching) {
        const turnName = room.seats[g.turnSeat]?.name || 'Player';
        return `Spectating Moroccan Lkarta. Top card is ${g.topCard.rank} of ${g.topCard.suit}, active suit ${g.activeSuit}. ${turnName}'s turn. Card counts: ${seatCounts}.`;
      }
      return `Online Moroccan Lkarta. Top card is ${g.topCard.rank} of ${g.topCard.suit}, active suit ${g.activeSuit}. Your cards: ${g.yourHand.map((c) => `${c.rank} of ${c.suit}`).join(', ')}. ${g.turnSeat === room.yourSeat ? 'Your turn.' : 'Opponent turn.'}`;
    }

    if (offline) {
      if (offline.kind === 'xo') {
        const marks = offline.board.map((c, i) => `${i + 1}:${c || 'empty'}`).join(', ');
        return `XO match. ${offline.turnSeat === 0 ? 'Your turn as X.' : 'Bot turn.'} Board: ${marks}.`;
      }
      if (offline.kind === 'uno') {
        const v = toUnoView(offline.engine, 0);
        return `UNO match. Top card is ${v.topCard.color} ${v.topCard.value}, active color ${v.activeColor}. You have ${v.yourHand.length} cards: ${v.yourHand.map((c) => `${c.color} ${c.value}`).join(', ')}. ${v.turnSeat === 0 ? 'Your turn.' : 'Bot turn.'}`;
      }
      if (offline.kind === 'domino') {
        const v = toDominoView(offline.engine, 0);
        const endsText =
          v.openLeft !== null && v.openRight !== null
            ? formatDominoOpenEndsSpeech(v.openLeft, v.openRight, locale)
            : locale === 'ar'
              ? 'اللوحة فارغة.'
              : locale === 'es'
                ? 'El tablero está vacío.'
                : locale === 'pl'
                  ? 'Plansza jest pusta.'
                  : 'The board is empty.';
        const hand = v.yourHand.map((t) => `${t.left}–${t.right}`).join(', ');
        const isMine = v.turnSeat === 0;
        if (locale === 'ar') return `دومينو. ${endsText} المتبقي ${v.boneyardCount}. قطعك: ${hand}. ${isMine ? 'دورك الآن.' : 'دور البوت.'}`;
        if (locale === 'es') return `Dominó. ${endsText} Pozo: ${v.boneyardCount}. Tus fichas: ${hand}. ${isMine ? 'Tu turno.' : 'Turno del bot.'}`;
        if (locale === 'pl') return `Domino. ${endsText} Pula: ${v.boneyardCount}. Twoje kamienie: ${hand}. ${isMine ? 'Twoja kolej.' : 'Tura bota.'}`;
        return `Domino match. ${endsText} Boneyard has ${v.boneyardCount}. Your tiles: ${hand}. ${isMine ? 'Your turn.' : 'Bot turn.'}`;
      }
      if (offline.kind === 'animals') {
        const viewerSeat = offline.isLocalPassPlay ? offline.engine.turnSeat : 0;
        const v = toAnimalsView(offline.engine, viewerSeat, locale);
        const secretPart =
          v.secretAnimal && (viewerSeat === v.selectorSeat || v.winnerSeat !== null) && !offline.isLocalPassPlay
            ? `Secret animal is ${v.secretAnimal}. `
            : '';
        return `Animal Quiz. Phase ${v.phase}. ${secretPart}Questions asked: ${v.questionsAsked}. ${v.pendingQuestion ? `Pending question: ${v.pendingQuestion}. ` : ''}${v.turnSeat === viewerSeat ? 'Your turn.' : 'Opponent turn.'}`;
      }
      if (offline.kind === 'goalball') {
        const g = offline.engine;
        return `Goalball match. Score: You ${g.scores[0]}, Bot ${g.scores[1]}. Speed ${(g.currentSpeed / g.baseSpeed).toFixed(1)}x. Phase: ${g.phase}.`;
      }
      if (offline.kind === 'tennis') {
        const g = offline.engine;
        return `Grand Slam Tennis match. Games: You ${g.games[0]}, Bot ${g.games[1]}. Points: ${formatTennisPointScore(g.points, g.servingSeat, [playerName || 'You', 'Atlas Bot'])}. Phase: ${g.phase}.`;
      }
      if (offline.kind === 'truthwheel') {
        const tw = toTruthWheelView(offline.engine, locale);
        return `Truth and Forfeit Wheel. Phase ${tw.phase}. Turn ${tw.turnIndex + 1} of ${tw.totalTurns}. ${tw.activePrompt ? `Prompt: ${tw.activePrompt.text}. ` : ''}${tw.activePenalty ? `Penalty: ${tw.activePenalty.text}.` : ''}`;
      }
      const v = toLkartaView(offline.engine, 0);
      return `Moroccan Lkarta. Top card is ${v.topCard.rank} of ${v.topCard.suit}, active suit ${v.activeSuit}. Your hand: ${v.yourHand.map((c) => `${c.rank} of ${c.suit}`).join(', ')}. ${v.turnSeat === 0 ? 'Your turn.' : 'Bot turn.'}`;
    }

    return 'You are in the Resonance lobby. Create a table, join an open table, or play XO, UNO, Domino, Moroccan Lkarta, Animal Quiz, Goalball, Tennis, or Truth Wheel.';
  }, [locale, mp.room, offline]);

  const handleReadTable = useCallback(() => {
    speakGameLine(describeActiveTable(), 'narrator', 'reader', true);
  }, [describeActiveTable, speakGameLine]);

  const handleTriggerReaction = useCallback(
    (reaction: QuickVoiceReaction) => {
      playVoiceCueSound('emote', soundEnabled);
      const localizedSpoken = t.quickReactions[reaction.id]?.spoken || reaction.spoken;
      if (mp.room) {
        mp.sendVoiceEmote(localizedSpoken, reaction.role, reaction.id);
        return;
      }
      speakGameLine(localizedSpoken, reaction.role, 'reaction', true);
      if (offline) {
        const botName = offline.kind === 'xo' ? 'Atlas Bot' : BOT_NAMES[0];
        const botRole = resolveBotVoiceRole(botName, 1);
        window.setTimeout(() => {
          speakGameLine(pickRandomLine(BOT_REACTION_LINES.emoteReply), botRole, 'bot');
        }, 1800);
      }
    },
    [mp, offline, soundEnabled, speakGameLine, t]
  );

  // Interactive spoken command handler (works for hands-free & blind players + live AI Table Host)
  const handleVoiceCommand = useCallback(
    (rawTranscript: string) => {
      const text = rawTranscript.toLowerCase().trim();
      if (!text) return;

      // Global navigation & audio commands (English, Arabic & Polish)
      if (/\b(community|friends|online users)\b/.test(text) || /المجتمع|أصدقاء|اصدقاء|متصلون|społeczność|spolecznosc|znajomi/.test(text)) {
        setActiveTab('community');
        speakGameLine(t.navCommunity, 'announcer', 'reader', true);
        return;
      }
      if (/\b(lobby|games menu|go home)\b/.test(text) || /الردهة|الألعاب|الالعاب|الرئيسية|gry|menu/.test(text)) {
        setActiveTab('games');
        speakGameLine(t.navGames, 'announcer', 'reader', true);
        return;
      }
      if (/\b(stop talking|be quiet|silence|shut up)\b/.test(text) || /توقف|اسكت|صمت|cisza|przestań|przestan|stop/.test(text)) {
        voiceEngine.stop();
        return;
      }
      if (/\b(mute sound|sound off)\b/.test(text) || /كتم الصوت|أطفئ الصوت|wycisz/.test(text)) {
        setSoundEnabled(false);
        return;
      }
      if (/\b(unmute|sound on)\b/.test(text) || /شغل الصوت|إلغاء الكتم|odcisz|włącz dźwięk|wlacz dzwiek/.test(text)) {
        setSoundEnabled(true);
        speakGameLine(t.enableSounds, 'announcer', 'reader', true);
        return;
      }
      if (/\b(how to play|rules|guide|help)\b/.test(text) || /كيف تلعب|طريقة اللعب|القواعد|قوانين|jak grać|jak grac|zasady|pomoc/.test(text)) {
        const target: GameType = mp.room?.gameType || offline?.kind || 'lkarta';
        setHowToPlayGame(target);
        return;
      }
      if (/\b(read|board|table|my hand|my cards|my tiles|status|whose turn)\b/.test(text) || /اقرأ|اقرا|الطاولة|أوراقي|اوراقي|اللوحة|دور من|przeczytaj|stół|stol|moje karty|czyja tura/.test(text)) {
        handleReadTable();
        return;
      }
      const isWatchingRoom = Boolean(mp.room && (mp.room.isSpectator || mp.room.yourSeat === -1));
      if (/\b(rematch|play again|new round|new deal)\b/.test(text) || /إعادة|اعادة|العب مجددا|جولة جديدة|rewanż|rewanz|zagraj ponownie|nowe rozdanie/.test(text)) {
        if (mp.room && !isWatchingRoom && mp.room.status === 'finished') {
          mp.voteRematch();
          speakGameLine(t.joinRematch, 'announcer', 'reader', true);
          return;
        }
        if (offline) {
          handleOfflineRematch();
          speakGameLine(t.newDeal, 'announcer', 'reader', true);
          return;
        }
      }

      const dispatchAction = (action: GameAction) => {
        if (mp.room) {
          if (!isWatchingRoom) mp.sendAction(action);
        } else {
          handleOfflineAction(action);
        }
      };

      const activeKind = mp.room?.game.kind || offline?.kind || null;

      // XO cell commands (EN / AR / PL)
      if (activeKind === 'xo') {
        const cellMap: Array<[RegExp, number]> = [
          [/\b(top left|one|1)\b|أعلى يسار|فوق يسار|واحد|góra lewo|jeden/, 0],
          [/\b(top center|top middle|two|2)\b|أعلى وسط|فوق وسط|اثنين|اثنان|góra środek|dwa/, 1],
          [/\b(top right|three|3)\b|أعلى يمين|فوق يمين|ثلاثة|góra prawo|trzy/, 2],
          [/\b(middle left|left center|four|4)\b|وسط يسار|أربعة|اربعة|środek lewo|cztery/, 3],
          [/\b(center|middle|five|5)\b|الوسط|وسط|خمسة|środek|srodek|pięć|piec/, 4],
          [/\b(middle right|right center|six|6)\b|وسط يمين|ستة|środek prawo|sześć|szesc/, 5],
          [/\b(bottom left|seven|7)\b|أسفل يسار|تحت يسار|سبعة|dół lewo|siedem/, 6],
          [/\b(bottom center|bottom middle|eight|8)\b|أسفل وسط|تحت وسط|ثمانية|dół środek|osiem/, 7],
          [/\b(bottom right|nine|9)\b|أسفل يمين|تحت يمين|تسعة|dół prawo|dziewięć|dziewiec/, 8],
        ];
        for (const [re, idx] of cellMap) {
          if (re.test(text)) {
            dispatchAction({ kind: 'xo:move', index: idx });
            return;
          }
        }
      }

      // UNO voice commands (EN / AR / PL)
      if (activeKind === 'uno') {
        if (/\buno\b/.test(text) || /أونو|اونو/.test(text)) {
          dispatchAction({ kind: 'uno:shout' });
          return;
        }
        if (/\b(draw|pick|take)\b/.test(text) || /اسحب|هز|خذ|dobierz|weź|wez/.test(text)) {
          dispatchAction({ kind: 'uno:draw' });
          return;
        }
        if (/\b(pass|skip turn)\b/.test(text) || /مرر|تخطي|pasuj|pomiń|pomin/.test(text)) {
          dispatchAction({ kind: 'uno:pass' });
          return;
        }
      }

      // Domino voice commands (EN / AR / PL)
      if (activeKind === 'domino') {
        if (/\b(draw|boneyard|pick)\b/.test(text) || /اسحب|خذ|dobierz|weź|wez/.test(text)) {
          dispatchAction({ kind: 'domino:draw' });
          return;
        }
        if (/\b(pass|knock)\b/.test(text) || /مرر|تخطي|دق|pasuj|pomiń|pomin/.test(text)) {
          dispatchAction({ kind: 'domino:pass' });
          return;
        }
      }

      // Lkarta voice commands (EN / AR / PL)
      if (activeKind === 'lkarta') {
        if (/\b(draw|hez|pick|take)\b/.test(text) || /اسحب|هز|خذ|dobierz|weź|wez/.test(text)) {
          dispatchAction({ kind: 'lkarta:draw' });
          return;
        }
        if (/\bpass\b/.test(text) || /مرر|تخطي|pasuj|pomiń|pomin/.test(text)) {
          dispatchAction({ kind: 'lkarta:pass' });
          return;
        }
      }

      // Animal Quiz voice commands (EN / AR / PL)
      if (activeKind === 'animals') {
        if (/^\s*(yes|yep|yeah|correct|نعم|ايوه|أيوه|أجل|tak)\s*[.!؟?]*$/i.test(text)) {
          dispatchAction({ kind: 'animals:answer', answer: 'yes' });
          return;
        }
        if (/^\s*(no|nope|wrong|لا|كلا|nie)\s*[.!؟?]*$/i.test(text)) {
          dispatchAction({ kind: 'animals:answer', answer: 'no' });
          return;
        }
      }

      // Open-ended question / rules / banter -> live AI Host or Bot reply!
      const replyRole: VoiceRole =
        offline && offline.kind !== 'xo'
          ? resolveBotVoiceRole(BOT_NAMES[0], 1)
          : offline?.kind === 'xo' && !offline.isLocalPassPlay
            ? 'atlas'
            : 'announcer';
      void voiceEngine.askAssistant(rawTranscript, describeActiveTable(), replyRole);
    },
    [
      describeActiveTable,
      handleOfflineAction,
      handleOfflineRematch,
      handleReadTable,
      mp,
      offline,
      speakGameLine,
      t,
      voiceEngine,
    ]
  );

  const voiceCommands = useVoiceCommands({
    language: voiceEngine.settings.language,
    onCommand: handleVoiceCommand,
    onStartCue: () => playVoiceCueSound('listen', soundEnabled),
    onStopCue: () => playVoiceCueSound('stop', soundEnabled),
  });

  const handleCopyCode = async () => {
    if (!mp.room) return;
    try {
      await navigator.clipboard.writeText(mp.room.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleShareInvite = async () => {
    if (!mp.room) return;
    const inviteUrl = `${window.location.origin}/?room=${mp.room.code}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Resonance — ${GAME_CATALOG[mp.room.gameType].name}`,
          text: `Join my ${GAME_CATALOG[mp.room.gameType].name} table on Resonance! Code: ${mp.room.code}`,
          url: inviteUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  const renderOnlineXo = (room: RoomSnapshot) => {
    if (room.game.kind !== 'xo') return null;
    const g = room.game.data;
    const watching = Boolean(room.isSpectator || room.yourSeat === -1);
    const yourSym: SymbolMark = room.yourSeat === 0 ? 'X' : 'O';
    const opp = room.seats[room.yourSeat === 0 ? 1 : 0];
    const activeName = room.seats[g.turnSeat]?.name || `Player ${g.turnSeat + 1}`;
    const activeSym: SymbolMark = g.turnSeat === 0 ? 'X' : 'O';
    const winnerName = typeof g.winnerSeat === 'number' ? room.seats[g.winnerSeat]?.name || `Player ${g.winnerSeat + 1}` : '';

    return (
      <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">
        <div className="shrink-0 grid grid-cols-3 gap-2 max-w-[400px] w-full mx-auto">
          {[0, 1].map((seatIdx) => {
            const s = room.seats[seatIdx];
            const sym: SymbolMark = seatIdx === 0 ? 'X' : 'O';
            const isTurn = room.status === 'playing' && g.turnSeat === seatIdx;
            const isYou = !watching && room.yourSeat === seatIdx;
            return (
              <div
                key={seatIdx}
                className={`rounded-xl bg-[#161B22] border px-2.5 py-1.5 text-center ${
                  isTurn
                    ? sym === 'X'
                      ? 'border-[#E5A93B]/60'
                      : 'border-[#2DC4B6]/60'
                    : 'border-[#262F3B]'
                } ${seatIdx === 1 ? 'order-3' : 'order-1'}`}
              >
                <div className="flex items-center justify-center gap-1 text-[11px]">
                  <span className={`font-bold ${sym === 'X' ? 'text-[#E5A93B]' : 'text-[#2DC4B6]'}`}>
                    {sym}
                  </span>
                  <span className="text-[#CBD5E1] truncate max-w-[70px]">
                    {isYou ? t.you : s?.name || t.waitingForHost.slice(0, 8)}
                  </span>
                </div>
                <div className="mt-0.5 text-xl font-bold font-display text-[#F8FAFC] tabular-nums leading-none">
                  {s?.score ?? 0}
                </div>
              </div>
            );
          })}
          <div className="order-2 rounded-xl bg-[#161B22] border border-[#262F3B] px-2.5 py-1.5 text-center flex flex-col justify-center">
            <div className="text-[11px] text-[#94A3B8]">{t.roundLabel}</div>
            <div className="mt-0.5 text-xl font-bold font-display text-[#94A3B8] tabular-nums leading-none">
              {room.round}
            </div>
          </div>
        </div>

        <div className="shrink-0 text-center text-xs font-semibold" role="status" aria-live="polite">
          {g.winnerSeat === 'DRAW' ? (
            <span className="text-[#CBD5E1]">{t.roundDraw}</span>
          ) : g.winnerSeat !== null ? (
            <span className={watching || g.winnerSeat === room.yourSeat ? 'text-[#E5A93B]' : 'text-[#CBD5E1]'}>
              {watching
                ? SPECTATOR_UI[locale].xoWon(winnerName)
                : g.winnerSeat === room.yourSeat
                  ? t.youWonRound
                  : t.otherWonRound(opp?.name || '')}
            </span>
          ) : watching ? (
            <span className={activeSym === 'X' ? 'text-[#E5A93B]' : 'text-[#2DC4B6]'}>
              {SPECTATOR_UI[locale].xoTurn(activeName, activeSym)}
            </span>
          ) : g.turnSeat === room.yourSeat ? (
            <span className={yourSym === 'X' ? 'text-[#E5A93B]' : 'text-[#2DC4B6]'}>
              {t.yourTurnMark(yourSym)}
            </span>
          ) : (
            <span className="text-[#94A3B8]">
              {t.otherTurn(opp?.name || '')}
            </span>
          )}
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center">
          <GameBoard
            board={g.board}
            turn={g.turnSeat === 0 ? 'X' : 'O'}
            winner={g.winnerSeat === 'DRAW' ? 'DRAW' : g.winnerSeat === 0 ? 'X' : g.winnerSeat === 1 ? 'O' : null}
            winningLine={g.winningLine}
            interactive={!watching && room.status === 'playing' && g.turnSeat === room.yourSeat}
            previewSymbol={watching ? activeSym : yourSym}
            onSelectCell={(idx) => {
              if (!watching) mp.sendAction({ kind: 'xo:move', index: idx });
            }}
          />
        </div>
      </div>
    );
  };

  const renderOfflineSeats = (
    count: number,
    scores: number[],
    handCounts: number[],
    isLocalPair = false
  ): RoomSeat[] => {
    const names = offlineNames(count, isLocalPair);
    return names.map((name, idx) => ({
      id: `off-${idx}`,
      seatIndex: idx,
      name,
      isBot: !isLocalPair && idx !== 0,
      connected: true,
      muted: false,
      inVoice: false,
      score: scores[idx] ?? 0,
      handCount: handCounts[idx] ?? 0,
    }));
  };

  const inOnlineRoom = Boolean(mp.room);
  const inOfflineMatch = !inOnlineRoom && Boolean(offline);
  const inActiveTable = inOnlineRoom || inOfflineMatch;
  const isSocialOverlayOverTable =
    activeTab === 'community' || activeTab === 'messages' || activeTab === 'profile';
  const inGameViewport = inActiveTable && !activeSubPage && !isSocialOverlayOverTable;
  const showBottomNav = !inActiveTable && !activeSubPage;
  const activeTableGameName =
    inOnlineRoom && mp.room
      ? GAME_CATALOG[mp.room.gameType].name
      : inOfflineMatch && offline
        ? GAME_CATALOG[offline.kind].name
        : '';
  const isActiveTableMatchPlaying =
    inOnlineRoom && mp.room
      ? mp.room.status === 'playing'
      : inOfflineMatch && offlineMatch
        ? offlineMatch.phase !== 'MATCH_END'
        : false;
  const leaveTableLabel =
    locale === 'ar'
      ? 'مغادرة الطاولة'
      : locale === 'es'
        ? 'Salir de la mesa'
        : locale === 'pl'
          ? 'Opuść stół'
          : 'Leave Table';

  useEffect(() => {
    inActiveTableRef.current = inActiveTable;
    activeSubPageRef.current = activeSubPage;
    activeTabRef.current = activeTab;
    tableOptionsOpenRef.current = tableOptionsOpen;
    leaveDialogOpenRef.current = leaveDialogOpen;
  }, [inActiveTable, activeSubPage, activeTab, tableOptionsOpen, leaveDialogOpen]);

  // Keep background table inert for keyboard/screen-reader focus while Leave confirmation is open
  useEffect(() => {
    if (appContentRef.current) {
      appContentRef.current.inert = leaveDialogOpen;
    }
  }, [leaveDialogOpen]);

  // Guard OS/browser back button & edge swipe so players cannot accidentally exit a table
  useEffect(() => {
    if (!inActiveTable) {
      setLeaveDialogOpen(false);
      if (tableGuardPushedRef.current && window.history.state?.resonanceTableGuard) {
        tableGuardPushedRef.current = false;
        suppressPopGuardRef.current = true;
        window.history.back();
      } else {
        tableGuardPushedRef.current = false;
      }
      return;
    }

    if (!tableGuardPushedRef.current) {
      window.history.pushState(
        { ...(window.history.state || {}), resonanceTableGuard: true },
        '',
        window.location.href
      );
      tableGuardPushedRef.current = true;
    }
  }, [inActiveTable]);

  useEffect(() => {
    const handlePopState = () => {
      if (suppressPopGuardRef.current) {
        suppressPopGuardRef.current = false;
        return;
      }
      if (!inActiveTableRef.current) return;

      // Immediately re-push guard so back button/gesture never leaves the table directly
      window.history.pushState(
        { ...(window.history.state || {}), resonanceTableGuard: true },
        '',
        window.location.href
      );
      tableGuardPushedRef.current = true;

      if (activeSubPageRef.current) {
        popSubPage();
        return;
      }
      if (
        activeTabRef.current === 'community' ||
        activeTabRef.current === 'messages' ||
        activeTabRef.current === 'profile'
      ) {
        setActiveTab('games');
        return;
      }
      if (leaveDialogOpenRef.current) {
        setLeaveDialogOpen(false);
        return;
      }
      if (tableOptionsOpenRef.current) {
        setTableOptionsOpen(false);
        return;
      }
      setVoiceSheetOpen(false);
      setLeaveDialogOpen(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [popSubPage]);
  const isSpectator = Boolean(mp.room && (mp.room.isSpectator || mp.room.yourSeat === -1));
  const isHost = Boolean(mp.room && !isSpectator && mp.room.hostId === mp.playerId);
  const humanCount = mp.room ? mp.room.seats.filter((s) => !s.isBot).length : 0;
  const inVoiceCount = mp.room ? mp.room.seats.filter((s) => !s.isBot && s.inVoice).length : 0;
  const pendingReqCount = mp.incomingRequests.length;
  const canInviteToRoom = Boolean(mp.room && !isSpectator);
  const specUi = SPECTATOR_UI[locale];

  const unreadDmCount = mp.directMessages.reduce((count, m) => {
    if (m.fromId === mp.playerId) return count;
    return m.timestamp > (dmLastRead[m.fromId] || 0) ? count + 1 : count;
  }, 0);

  if (!playerProfile) {
    return (
      <OnboardingGate
        playerId={mp.playerId}
        initialNickname={playerName}
        onSelectLocale={handleSelectLocale}
        onComplete={(profile) => {
          setPlayerProfile(profile);
          setPlayerName(profile.nickname);
          saveStoredPlayerName(profile.nickname);
        }}
      />
    );
  }

  if (accountDeactivated) {
    const deactCopy =
      locale === 'ar'
        ? {
            title: 'الحساب معطّل مؤقتاً',
            desc: 'ملفك وإحصاءاتك وأصدقاؤك محفوظون بأمان. يمكنك إعادة التفعيل في أي وقت.',
            reactivate: 'إعادة تفعيل الحساب',
            deleteInstead: 'حذف الحساب نهائياً',
          }
        : locale === 'es'
          ? {
              title: 'Cuenta desactivada temporalmente',
              desc: 'Tu perfil, estadísticas y amigos siguen a salvo. Reactiva tu cuenta cuando quieras.',
              reactivate: 'Reactivar cuenta',
              deleteInstead: 'Eliminar cuenta permanentemente',
            }
          : locale === 'pl'
            ? {
                title: 'Konto tymczasowo dezaktywowane',
                desc: 'Twój profil, statystyki i znajomi są bezpieczni. Możesz wrócić w dowolnej chwili.',
                reactivate: 'Aktywuj ponownie',
                deleteInstead: 'Usuń konto na stałe',
              }
            : {
                title: 'Account Temporarily Deactivated',
                desc: 'Your profile, stats, and friends are safely paused. You can reactivate anytime.',
                reactivate: 'Reactivate Account',
                deleteInstead: 'Permanently Delete Account',
              };
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#0E1116] text-[#F1F5F9] px-4 py-10">
        <div className="w-full max-w-md rounded-3xl bg-[#141921] border border-[#262F3B] p-6 sm:p-8 text-center space-y-5 shadow-2xl">
          <img src="/icon.svg" alt="" className="w-12 h-12 rounded-2xl mx-auto" aria-hidden="true" />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-extrabold text-[#F8FAFC]">
              {deactCopy.title}
            </h1>
            <p className="text-sm text-[#94A3B8] leading-relaxed">{deactCopy.desc}</p>
          </div>
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={handleReactivateAccount}
              className="w-full min-h-[48px] rounded-xl bg-[#E5A93B] text-[#11151B] font-bold text-sm hover:bg-[#EEB651]"
            >
              {deactCopy.reactivate}
            </button>
            <button
              type="button"
              onClick={() => setDeleteFlowOpen(true)}
              className="w-full min-h-[44px] rounded-xl bg-[#2A1C1F] border border-[#E05252]/40 text-[#FCA5A5] font-semibold text-xs hover:bg-[#3A2226]"
            >
              {deactCopy.deleteInstead}
            </button>
          </div>
        </div>
        <DeleteAccountFlow
          open={deleteFlowOpen}
          onClose={() => setDeleteFlowOpen(false)}
          onDeactivateTemporarily={() => setDeleteFlowOpen(false)}
          onOpenSettings={() => {
            handleReactivateAccount();
            pushSubPage({ name: 'settings' });
          }}
          onOpenVoiceStudio={() => {
            handleReactivateAccount();
            pushSubPage({ name: 'voice-studio' });
          }}
          onOpenCommunity={() => {
            handleReactivateAccount();
            setActiveTab('community');
          }}
          onConfirmDelete={handleConfirmDeleteAccount}
        />
      </div>
    );
  }

  const renderSubPage = () => {
    if (!activeSubPage) return null;
    if (activeSubPage.name === 'create-table') {
      return (
        <CreateTableModal
          open
          isServerOnline={mp.connectionState === 'online'}
          initialGame={activeSubPage.initialGame}
          onClose={popSubPage}
          onCreate={(gt, maxP, opts) => {
            mp.createPrivateRoom(gt, maxP, opts);
            setActiveTab('games');
            clearSubPages();
          }}
          onStartOfflineBot={(gt, playerCount, difficulty, matchConfig) => {
            startOfflineBot(gt, playerCount, difficulty, matchConfig);
            clearSubPages();
          }}
          onStartLocalXO={() => {
            startLocalXO();
            clearSubPages();
          }}
          onStartLocalAnimals={() => {
            startLocalAnimals();
            clearSubPages();
          }}
          onStartLocalTruthWheel={(count) => {
            startLocalTruthWheel(count);
            clearSubPages();
          }}
          onOpenHowToPlay={(gt) => pushSubPage({ name: 'how-to-play', game: gt })}
        />
      );
    }
    if (activeSubPage.name === 'join-table') {
      return (
        <JoinTableModal
          open
          tables={mp.tables}
          isServerOnline={mp.connectionState === 'online'}
          onClose={popSubPage}
          onRefresh={mp.refreshTables}
          onJoinTable={(code) => {
            mp.joinPrivateRoom(code);
            setActiveTab('games');
            clearSubPages();
          }}
          onSpectateTable={(code) => {
            mp.spectateRoom(code);
            setActiveTab('games');
            clearSubPages();
          }}
          onSwitchToCreate={() => replaceSubPage({ name: 'create-table' })}
        />
      );
    }
    if (activeSubPage.name === 'settings') {
      return (
        <AccessibilityModal
          open
          settings={a11y.settings}
          onUpdate={(key, value) => {
            a11y.updateSetting(key, value);
            if (key === 'speechRate') {
              voiceEngine.updateSetting('speechRate', value as number);
            }
          }}
          onSelectLocale={handleSelectLocale}
          onTestSpeech={() =>
            speakGameLine(t.testSpeechSample, 'narrator', 'reader', true)
          }
          onPreviewSpeechRate={(rate) =>
            void voiceEngine.speak(t.testSpeechSample, 'narrator', {
              force: true,
              category: 'reader',
              interrupt: true,
              rateOverride: rate,
            })
          }
          onOpenVoiceStudio={() => pushSubPage({ name: 'voice-studio' })}
          onClose={popSubPage}
        />
      );
    }
    if (activeSubPage.name === 'voice-studio') {
      return (
        <VoiceStudioModal
          open
          settings={voiceEngine.settings}
          soundEnabled={soundEnabled}
          studioAvailable={voiceEngine.studioAvailable}
          speakingRole={voiceEngine.speakingRole}
          isLoading={voiceEngine.isLoading}
          studioError={voiceEngine.studioError}
          onUpdate={(key, value) => {
            voiceEngine.updateSetting(key, value);
            if (key === 'speechRate') {
              a11y.updateSetting('speechRate', value as number);
            }
          }}
          onPreviewSpeechRate={(rate) =>
            void voiceEngine.speak(t.testSpeechSample, 'narrator', {
              force: true,
              category: 'reader',
              interrupt: true,
              rateOverride: rate,
            })
          }
          onSelectLocale={handleSelectLocale}
          onToggleSound={toggleSound}
          onAudition={voiceEngine.auditionRole}
          onStop={voiceEngine.stop}
          onClearError={voiceEngine.clearError}
          onClose={popSubPage}
        />
      );
    }
    if (activeSubPage.name === 'how-to-play') {
      return (
        <HowToPlayModal
          game={activeSubPage.game}
          isSpeaking={Boolean(voiceEngine.speakingRole)}
          onSelectGame={setHowToPlayGame}
          onReadAloud={(text) => speakGameLine(text, 'narrator', 'reader', true)}
          onStopReading={voiceEngine.stop}
          onClose={popSubPage}
        />
      );
    }
    return (
      <InstallModal
        open
        isInstallable={isInstallable}
        isIOS={isIOS}
        onClose={popSubPage}
        onInstall={install}
      />
    );
  };

  return (
    <div
      className={
        inGameViewport
          ? 'h-dvh overflow-hidden flex flex-col bg-[#0E1116] text-[#F1F5F9]'
          : 'min-h-dvh flex flex-col bg-[#0E1116] text-[#F1F5F9]'
      }
    >
      {/* Screen-reader ARIA live announcer */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {a11y.announcement}
      </div>

      {/* Persistent WebRTC audio mount (invisible & hidden from screen readers so calls survive subpages) */}
      <div ref={voice.audioContainerRef} className="hidden" aria-hidden="true" />

      <div
        ref={appContentRef}
        aria-hidden={leaveDialogOpen || undefined}
        className="flex-1 min-h-0 flex flex-col"
      >
      {activeSubPage ? (
        renderSubPage()
      ) : activeTab === 'community' ? (
        <CommunityView
          playerId={mp.playerId}
          onlineUsers={mp.onlineUsers}
          friends={mp.friends}
          incomingRequests={mp.incomingRequests}
          outgoingRequests={mp.outgoingRequests}
          lobbyMessages={mp.lobbyMessages}
          directMessages={mp.directMessages}
          canInviteToRoom={canInviteToRoom}
          activeRoomCode={mp.room?.code ?? null}
          socialNotice={mp.socialNotice}
          onRefresh={mp.refreshSocial}
          onSendFriendRequest={mp.sendFriendRequest}
          onRespondRequest={mp.respondFriendRequest}
          onRemoveFriend={mp.removeFriend}
          onInviteFriend={mp.inviteFriendToRoom}
          onSpectateRoom={(code) => {
            mp.spectateRoom(code);
            setActiveTab('games');
          }}
          onSendLobbyMessage={mp.sendLobbyChat}
          onSendDirectMessage={mp.sendDirectMessage}
          onMessageUser={handleMessageUser}
          onClearNotice={mp.clearSocialNotice}
          onBackToGames={() => setActiveTab('games')}
        />
      ) : activeTab === 'messages' ? (
        <MessagesView
          playerId={mp.playerId}
          friends={mp.friends}
          onlineUsers={mp.onlineUsers}
          incomingRequests={mp.incomingRequests}
          outgoingRequests={mp.outgoingRequests}
          directMessages={mp.directMessages}
          lastReadByPeer={dmLastRead}
          selectedPeerId={selectedDmPeer?.id ?? null}
          selectedPeerName={selectedDmPeer?.name ?? null}
          socialNotice={mp.socialNotice}
          onSelectPeer={(peerId, peerName) =>
            setSelectedDmPeer(peerId ? { id: peerId, name: peerName || 'Player' } : null)
          }
          onMarkThreadRead={handleMarkThreadRead}
          onSendDirectMessage={mp.sendDirectMessage}
          onRespondRequest={mp.respondFriendRequest}
          onClearNotice={mp.clearSocialNotice}
          onOpenCommunity={() => setActiveTab('community')}
        />
      ) : activeTab === 'profile' ? (
        <ProfileView
          playerId={mp.playerId}
          profile={playerProfile}
          playerName={playerName}
          stats={stats}
          onSaveProfile={handleSaveProfile}
          onOpenSettings={() => pushSubPage({ name: 'settings' })}
          onOpenVoiceStudio={() => pushSubPage({ name: 'voice-studio' })}
          onDeactivateAccount={handleDeactivateAccount}
          onOpenDeleteAccount={() => setDeleteFlowOpen(true)}
        />
      ) : (
        <>

      {!inOnlineRoom && !inOfflineMatch && (
        <>
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 h-14 pt-safe bg-[#0E1116]/95 backdrop-blur-md border-b border-[#1E2530]">
        <div className="max-w-6xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab('games');
              if (inOnlineRoom) handleLeaveOnline();
              else setOffline(null);
            }}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] rounded-lg"
          >
            <img src="/icon.svg" alt="" className="w-7 h-7 rounded-lg" aria-hidden="true" />
            <span className="font-display font-extrabold tracking-tight text-base sm:text-lg text-[#F8FAFC]">
              Resonance
            </span>
          </button>

          {/* Right Utility Controls (4-tab navigation lives in BottomNav) */}

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <LanguageSwitcher onSelectLocale={handleSelectLocale} compact />

            <button
              type="button"
              onClick={() => pushSubPage({ name: 'voice-studio' })}
              aria-label={t.voicesLabel}
              className={`min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center transition-colors ${
                voiceEngine.speakingRole || voiceCommands.isListening
                  ? 'bg-[#2DC4B6]/20 text-[#2DC4B6]'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#161B22]'
              }`}
            >
              <AudioLines className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => pushSubPage({ name: 'settings' })}
              aria-label={t.accessibilityLabel}
              className={`min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center transition-colors ${
                a11y.settings.highContrast || a11y.settings.speechEnabled
                  ? 'bg-[#E5A93B]/20 text-[#E5A93B]'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#161B22]'
              }`}
            >
              <Accessibility className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? t.muteSounds : t.enableSounds}
              className="min-w-[38px] min-h-[38px] rounded-lg text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#161B22] flex items-center justify-center transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {!isInstalled && (
              <button
                type="button"
                onClick={() => pushSubPage({ name: 'install' })}
                aria-label={t.installApp}
                className="min-h-[36px] px-2.5 sm:px-3 rounded-lg bg-[#161B22] border border-[#262F3B] text-xs font-semibold text-[#F1F5F9] hover:border-[#E5A93B]/60 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#E5A93B]" />
                <span className="hidden sm:inline">{t.installApp}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Incoming Friend Room Invite Banner */}
      {mp.roomInvite && (
        <div className="sticky top-14 z-20 bg-[#2A2112] border-b border-[#E5A93B]/50 px-4 py-2.5">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <span className="text-xs sm:text-sm text-[#F8FAFC] truncate">
              {mp.roomInvite.isSpectate
                ? specUi.invitedToWatch(mp.roomInvite.fromName, GAME_CATALOG[mp.roomInvite.gameType].name)
                : t.invitedYouToPlay(mp.roomInvite.fromName, GAME_CATALOG[mp.roomInvite.gameType].name)}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (mp.roomInvite!.isSpectate) {
                    mp.spectateRoom(mp.roomInvite!.roomCode);
                  } else {
                    mp.joinPrivateRoom(mp.roomInvite!.roomCode);
                  }
                  setActiveTab('games');
                }}
                className="min-h-[34px] px-3 rounded-lg bg-[#E5A93B] text-[#11151B] text-xs font-bold whitespace-nowrap flex items-center gap-1"
              >
                {mp.roomInvite.isSpectate && <Eye className="w-3.5 h-3.5" aria-hidden="true" />}
                {mp.roomInvite.isSpectate ? specUi.watchBtn : t.join}
              </button>
              <button
                type="button"
                onClick={mp.dismissRoomInvite}
                className="min-h-[34px] px-2.5 rounded-lg bg-black/40 text-white text-xs whitespace-nowrap"
              >
                {t.dismiss}
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* Active Online Room, Offline Match, or Homepage */}
      {inOnlineRoom && mp.room ? (
        <main
          aria-label={GAME_CATALOG[mp.room.gameType].name}
          className="flex-1 min-h-0 overflow-hidden w-full max-w-6xl mx-auto px-2.5 sm:px-4 pt-2 pb-safe flex flex-col gap-2"
        >
          <h1 className="sr-only">{GAME_CATALOG[mp.room.gameType].name}</h1>

          {/* Ultra-Compact Single-Row Table Bar */}
          <div className="shrink-0 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleRequestLeaveTable}
              aria-label={leaveTableLabel}
              className="min-h-[38px] px-2.5 rounded-xl bg-[#141921] border border-[#262F3B] text-xs font-semibold text-[#CBD5E1] hover:text-[#F1F5F9] flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
              <span className="hidden sm:inline">{leaveTableLabel}</span>
            </button>

            <div className="min-w-0 flex items-center justify-center gap-1.5 text-xs text-[#94A3B8] tabular-nums">
              <span className="text-[#F8FAFC] font-bold truncate">
                {GAME_CATALOG[mp.room.gameType].name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{mp.room.seats.length}/{mp.room.maxPlayers}</span>
              {mp.room.spectators.length > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[#6CE8DB] shrink-0">
                  <Eye className="w-3 h-3" aria-hidden="true" />
                  {mp.room.spectators.length}
                </span>
              )}
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline font-mono text-[#E5A93B] tracking-wider shrink-0">
                {mp.room.code}
              </span>
            </div>

            <button
              ref={onlineOptionsBtnRef}
              type="button"
              onClick={() => setTableOptionsOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={tableOptionsOpen}
              aria-label={
                locale === 'ar'
                  ? 'خيارات الطاولة'
                  : locale === 'es'
                    ? 'Opciones de mesa'
                    : locale === 'pl'
                      ? 'Opcje stołu'
                      : 'Table Options'
              }
              className="min-h-[38px] px-2.5 rounded-xl bg-[#141921] border border-[#2C3746] hover:border-[#E5A93B]/60 text-xs font-semibold text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
              <span className="hidden sm:inline">
                {locale === 'ar'
                  ? 'خيارات'
                  : locale === 'es'
                    ? 'Opciones'
                    : locale === 'pl'
                      ? 'Opcje'
                      : 'Options'}
              </span>
            </button>
          </div>

          {isSpectator && (
            <div
              role="status"
              aria-live="polite"
              className="shrink-0 rounded-xl bg-[#10282A] border border-[#2DC4B6]/45 px-3 py-1.5 flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-1.5 min-w-0 text-[#B5ECE7]">
                <Eye className="w-3.5 h-3.5 text-[#6CE8DB] shrink-0" aria-hidden="true" />
                <span className="font-bold text-[#F8FAFC] truncate">{specUi.bannerTitle}</span>
              </div>
              <span className="text-[11px] font-semibold text-[#6CE8DB] tabular-nums shrink-0">
                {specUi.watchingCount(mp.room.spectators.length)}
              </span>
            </div>
          )}

          {/* Core Single-Viewport Table Content */}
          <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
            {mp.room.status === 'waiting' ? (
              <section className="flex-1 min-h-0 overflow-y-auto rounded-2xl bg-[#161B22] border border-[#262F3B] p-4 flex flex-col justify-between gap-3">
                <div className="text-center">
                  <h2 className="text-lg font-bold font-display text-[#F8FAFC]">
                    {t.waitingRoomTitle(GAME_CATALOG[mp.room.gameType].name)}
                  </h2>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">
                    {t.waitingRoomSubtitle(mp.room.maxPlayers)}
                  </p>
                  <div className="mt-2.5 inline-flex items-center rounded-xl bg-[#11151B] border border-[#262F3B] px-4 py-1.5">
                    <span className="font-mono text-xl font-bold tracking-[0.22em] text-[#E5A93B] select-all">
                      {mp.room.code}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="min-h-[38px] px-3 rounded-xl bg-[#11151B] border border-[#2C3746] text-xs font-semibold text-[#F1F5F9] flex items-center gap-1.5 hover:bg-[#1E2530]"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-[#2DC4B6]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCode ? t.copied : t.copyCode}
                    </button>
                    <button
                      type="button"
                      onClick={handleShareInvite}
                      className="min-h-[38px] px-3 rounded-xl bg-[#E5A93B] text-[#11151B] text-xs font-bold flex items-center gap-1.5 hover:bg-[#EEB651]"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                      {copiedLink ? t.linkCopied : t.shareInvite}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('community')}
                      className="min-h-[38px] px-3 rounded-xl bg-[#1C2430] border border-[#2C3746] text-xs font-semibold text-[#2DC4B6] flex items-center gap-1.5 hover:bg-[#242E3D]"
                    >
                      <Users className="w-3.5 h-3.5" />
                      {t.inviteFriends}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Array.from({ length: mp.room.maxPlayers }).map((_, idx) => {
                    const seat = mp.room!.seats[idx];
                    if (!seat) {
                      return (
                        <div
                          key={idx}
                          className="rounded-xl bg-[#11151B]/60 border border-dashed border-[#2C3746] px-3 py-2.5 flex items-center justify-between text-xs text-[#64748B]"
                        >
                          <span>{t.seatOpen(idx + 1)}</span>
                          {isHost && (
                            <button
                              type="button"
                              onClick={mp.addBot}
                              className="text-[#2DC4B6] hover:underline font-semibold flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              {t.addBot}
                            </button>
                          )}
                        </div>
                      );
                    }
                    return (
                      <div
                        key={seat.id}
                        className="rounded-xl bg-[#11151B] border border-[#262F3B] px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#F1F5F9] truncate">
                            {seat.name}
                            {seat.id === mp.playerId ? t.youTag : ''}
                          </div>
                          <div className="text-[10px] text-[#94A3B8]">
                            {seat.isBot
                              ? t.botPlayer
                              : seat.id === mp.room!.hostId
                                ? t.hostLabel
                                : t.readyLabel}
                          </div>
                        </div>
                        {isHost && seat.isBot && (
                          <button
                            type="button"
                            onClick={() => mp.removeBot(idx)}
                            aria-label={t.dismiss}
                            className="min-w-[32px] min-h-[32px] rounded-lg text-[#94A3B8] hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/20 flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {isHost ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    {mp.room.seats.length < mp.room.maxPlayers && (
                      <button
                        type="button"
                        onClick={mp.fillBots}
                        className="sm:flex-1 min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] text-xs font-semibold text-[#F1F5F9] hover:bg-[#1E2530]"
                      >
                        {t.fillRemainingBots}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={mp.room.seats.length < 2}
                      onClick={mp.startRoom}
                      className="sm:flex-1 min-h-[44px] rounded-xl bg-[#2DC4B6] text-[#081214] font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#36D1C2] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Play className="w-4 h-4" />
                      {t.startGame(mp.room.seats.length)}
                    </button>
                  </div>
                ) : isSpectator ? (
                  <p className="text-center text-xs text-[#6CE8DB]">{specUi.waitingLobby}</p>
                ) : (
                  <p className="text-center text-xs text-[#94A3B8]">{t.waitingForHost}</p>
                )}
              </section>
            ) : (
              <>
                {mp.room.match && (
                  <MatchHud
                    match={mp.room.match}
                    seats={mp.room.seats}
                    yourSeat={mp.room.yourSeat}
                    isSpectator={isSpectator}
                    compact
                  />
                )}

                <div className="flex-1 min-h-0 overflow-hidden">
                  {mp.room.game.kind === 'xo' && renderOnlineXo(mp.room)}
                  {mp.room.game.kind === 'uno' && (
                    <UnoTable
                      view={mp.room.game.data}
                      seats={mp.room.seats}
                      yourSeat={mp.room.yourSeat}
                      isSpectator={isSpectator}
                      onPlay={(cardId, chosenColor) =>
                        mp.sendAction({ kind: 'uno:play', cardId, chosenColor })
                      }
                      onDraw={() => mp.sendAction({ kind: 'uno:draw' })}
                      onPass={() => mp.sendAction({ kind: 'uno:pass' })}
                      onShout={() => mp.sendAction({ kind: 'uno:shout' })}
                      onReadBoard={(s) => speakGameLine(s, 'narrator', 'reader', true)}
                    />
                  )}
                  {mp.room.game.kind === 'domino' && (
                    <DominoTable
                      view={mp.room.game.data}
                      seats={mp.room.seats}
                      yourSeat={mp.room.yourSeat}
                      isSpectator={isSpectator}
                      onPlay={(tileId, end) =>
                        mp.sendAction({ kind: 'domino:play', tileId, end })
                      }
                      onDraw={() => mp.sendAction({ kind: 'domino:draw' })}
                      onPass={() => mp.sendAction({ kind: 'domino:pass' })}
                      onReadBoard={(s) => speakGameLine(s, 'narrator', 'reader', true)}
                    />
                  )}
                  {mp.room.game.kind === 'lkarta' && (
                    <LkartaTable
                      view={mp.room.game.data}
                      seats={mp.room.seats}
                      yourSeat={mp.room.yourSeat}
                      isSpectator={isSpectator}
                      onPlay={(cardId, chosenSuit) =>
                        mp.sendAction({ kind: 'lkarta:play', cardId, chosenSuit })
                      }
                      onDraw={() => mp.sendAction({ kind: 'lkarta:draw' })}
                      onPass={() => mp.sendAction({ kind: 'lkarta:pass' })}
                      onReadBoard={(s) => speakGameLine(s, 'narrator', 'reader', true)}
                    />
                  )}
                  {mp.room.game.kind === 'animals' && (
                    <AnimalsTable
                      view={mp.room.game.data}
                      seats={mp.room.seats}
                      yourSeat={mp.room.yourSeat}
                      onSelectAnimal={(animal, animalId) =>
                        mp.sendAction({ kind: 'animals:select', animal, animalId })
                      }
                      onAskQuestion={(question) =>
                        mp.sendAction({ kind: 'animals:ask', question })
                      }
                      onAnswer={(answer) =>
                        mp.sendAction({ kind: 'animals:answer', answer })
                      }
                      onGuess={(guess) =>
                        mp.sendAction({ kind: 'animals:guess', guess })
                      }
                      onReadBoard={(s) => speakGameLine(s, 'narrator', 'reader', true)}
                    />
                  )}
                  {mp.room.game.kind === 'goalball' && (
                    <div
                      className={`h-full min-h-0 flex flex-col gap-1.5 ${
                        isSpectator ? 'pointer-events-none select-none' : ''
                      }`}
                    >
                      {isSpectator && (
                        <div className="shrink-0 rounded-xl bg-[#161B22] border border-[#262F3B] px-3 py-1.5 text-center text-xs font-semibold text-[#F1F5F9] tabular-nums">
                          {specUi.scoreMatchup(
                            mp.room.seats[0]?.name || 'Player 1',
                            mp.room.game.data.scores[0],
                            mp.room.seats[1]?.name || 'Player 2',
                            mp.room.game.data.scores[1]
                          )}
                        </div>
                      )}
                      <div className="flex-1 min-h-0">
                        <GoalballTable
                          view={mp.room.game.data}
                          yourSeat={isSpectator ? 0 : mp.room.yourSeat}
                          names={[
                            mp.room.seats[0]?.name || 'Player 1',
                            mp.room.seats[1]?.name || 'Player 2',
                          ]}
                          soundEnabled={soundEnabled}
                          onDefend={(lane) => {
                            if (!isSpectator) mp.sendAction({ kind: 'goalball:defend', lane });
                          }}
                          onThrow={(target) => {
                            if (!isSpectator) mp.sendAction({ kind: 'goalball:throw', target });
                          }}
                          onStart={() => {
                            if (!isSpectator) mp.sendAction({ kind: 'goalball:start' });
                          }}
                          onTogglePause={() => {
                            if (!isSpectator) mp.sendAction({ kind: 'goalball:pause' });
                          }}
                          onRestart={() => {
                            if (!isSpectator) mp.sendAction({ kind: 'goalball:restart' });
                          }}
                          onSpeak={(s, urgent, role) =>
                            speakGameLine(
                              s,
                              role ?? 'announcer',
                              role === 'atlas' ? 'bot' : 'announcer',
                              Boolean(urgent)
                            )
                          }
                        />
                      </div>
                    </div>
                  )}
                  {mp.room.game.kind === 'tennis' && (
                    <div
                      className={`h-full min-h-0 flex flex-col gap-1.5 ${
                        isSpectator ? 'pointer-events-none select-none' : ''
                      }`}
                    >
                      {isSpectator && (
                        <div className="shrink-0 rounded-xl bg-[#161B22] border border-[#262F3B] px-3 py-1.5 text-center text-xs font-semibold text-[#F1F5F9] tabular-nums">
                          {specUi.scoreMatchup(
                            mp.room.seats[0]?.name || 'Player 1',
                            mp.room.game.data.games[0],
                            mp.room.seats[1]?.name || 'Player 2',
                            mp.room.game.data.games[1]
                          )}
                        </div>
                      )}
                      <div className="flex-1 min-h-0">
                        <TennisTable
                          view={mp.room.game.data}
                          yourSeat={isSpectator ? 0 : mp.room.yourSeat}
                          names={[
                            mp.room.seats[0]?.name || 'Player 1',
                            mp.room.seats[1]?.name || 'Player 2',
                          ]}
                          soundEnabled={soundEnabled}
                          onAction={(action) => {
                            if (!isSpectator) mp.sendAction({ kind: 'tennis:action', action });
                          }}
                          onStart={() => {
                            if (!isSpectator) mp.sendAction({ kind: 'tennis:start' });
                          }}
                          onTogglePause={() => {
                            if (!isSpectator) mp.sendAction({ kind: 'tennis:pause' });
                          }}
                          onRestart={() => {
                            if (!isSpectator) mp.sendAction({ kind: 'tennis:restart' });
                          }}
                          onSpeak={(s, urgent, role) =>
                            speakGameLine(
                              s,
                              role ?? 'announcer',
                              role === 'atlas' ? 'bot' : 'announcer',
                              Boolean(urgent)
                            )
                          }
                        />
                      </div>
                    </div>
                  )}
                  {mp.room.game.kind === 'truthwheel' && (
                    <TruthWheelTable
                      view={mp.room.game.data}
                      seats={mp.room.seats}
                      yourSeat={mp.room.yourSeat}
                      isHost={isHost}
                      isSpectator={isSpectator}
                      onAction={(action) => {
                        if (!isSpectator) mp.sendAction(action);
                      }}
                      onSpeak={(s, urgent) =>
                        speakGameLine(s, 'announcer', 'announcer', Boolean(urgent))
                      }
                    />
                  )}
                </div>

                {!isSpectator && mp.room.status === 'finished' && (
                  <div className="shrink-0">
                    {mp.room.rematchVotes.includes(mp.playerId) ? (
                      <div className="w-full min-h-[44px] rounded-xl bg-[#161B22] border border-[#262F3B] text-xs font-medium text-[#94A3B8] flex items-center justify-center">
                        {t.waitingRematch}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={mp.voteRematch}
                        className="w-full min-h-[44px] rounded-xl bg-[#E5A93B] text-[#11151B] font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#EEB651] active:scale-[0.98] transition-all"
                      >
                        <RotateCcw className="w-4 h-4" />
                        {mp.room.match?.phase === 'TIE_BREAKER'
                          ? locale === 'ar'
                            ? 'بدء الجولة الفاصلة'
                            : locale === 'es'
                              ? 'Iniciar desempate'
                              : locale === 'pl'
                                ? 'Rozpocznij dogrywkę'
                                : 'Start Tie-Breaker Round'
                          : mp.room.match?.phase === 'ROUND_END'
                            ? locale === 'ar'
                              ? 'الجولة التالية'
                              : locale === 'es'
                                ? 'Siguiente ronda'
                                : locale === 'pl'
                                  ? 'Następna runda'
                                  : 'Next Round'
                            : mp.room.rematchVotes.length > 0
                              ? t.joinRematch
                              : t.playAgain}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Single-Row Direct Mic & Voice Chat Dock */}
          <GameVoiceDock
            isListening={voiceCommands.isListening}
            micSupported={voiceCommands.supported}
            interimTranscript={voiceCommands.interimTranscript}
            micError={voiceCommands.error}
            speakingRole={voiceEngine.speakingRole}
            speakingText={voiceEngine.speakingText}
            isLoadingVoice={voiceEngine.isLoading}
            voiceError={voiceEngine.studioError}
            onToggleMic={voiceCommands.toggleListening}
            onReadBoard={handleReadTable}
            onStopVoice={voiceEngine.stop}
            onClearMicError={voiceCommands.clearError}
            onClearVoiceError={voiceEngine.clearError}
            showVoiceChat={!isSpectator}
            voiceSheetOpen={voiceSheetOpen}
            onSetVoiceSheetOpen={setVoiceSheetOpen}
            voiceStatus={voice.status}
            peers={voice.peers}
            humanCount={humanCount}
            inVoiceCount={inVoiceCount}
            micEnabled={voice.micEnabled}
            pttMode={voice.pttMode}
            pttActive={voice.pttActive}
            muteOnJoin={voice.muteOnJoin}
            micPermission={voice.micPermission}
            listenOnly={voice.listenOnly}
            isSpeakerMuted={voice.isSpeakerMuted}
            localSpeaking={voice.localSpeaking}
            durationSeconds={voice.durationSeconds}
            voiceCallError={voice.errorMessage}
            onJoinVoice={voice.joinVoice}
            onRetryMic={voice.retryMic}
            onLeaveVoice={voice.leaveVoice}
            onToggleMute={voice.toggleMute}
            onTogglePttMode={voice.togglePttMode}
            onSetPttActive={voice.setPttActive}
            onToggleMuteOnJoin={voice.toggleMuteOnJoin}
            onToggleSpeaker={voice.toggleSpeaker}
            onClearVoiceCallError={voice.clearError}
          />

          {/* Collapsed Table Options Drawer (table-only actions) */}
          <TableOptionsDrawer
            open={tableOptionsOpen}
            onClose={() => setTableOptionsOpen(false)}
            gameType={mp.room.gameType}
            gameName={GAME_CATALOG[mp.room.gameType].name}
            isOnline
            isHost={isHost}
            isSpectator={isSpectator}
            roomCode={mp.room.code}
            roomStatus={mp.room.status}
            maxPlayers={mp.room.maxPlayers}
            seats={mp.room.seats}
            yourSeat={mp.room.yourSeat}
            spectators={mp.room.spectators}
            messages={mp.room.messages}
            playerId={mp.playerId}
            match={mp.room.match}
            soundEnabled={soundEnabled}
            copiedCode={copiedCode}
            copiedLink={copiedLink}
            onToggleSound={toggleSound}
            onCopyCode={handleCopyCode}
            onShareInvite={handleShareInvite}
            onAddBot={mp.addBot}
            onFillBots={mp.fillBots}
            onInviteFriends={() => setActiveTab('community')}
            onOpenRules={() => setHowToPlayGame(mp.room!.gameType)}
            onTriggerReaction={handleTriggerReaction}
            onSendChat={mp.sendChat}
            onLeaveTable={handleRequestLeaveTable}
          />
        </main>
      ) : inOfflineMatch && offline ? (
        <main
          aria-label={GAME_CATALOG[offline.kind].name}
          className="flex-1 min-h-0 overflow-hidden w-full max-w-4xl mx-auto px-2.5 sm:px-4 pt-2 pb-safe flex flex-col gap-2"
        >
          <h1 className="sr-only">{GAME_CATALOG[offline.kind].name}</h1>

          {/* Ultra-Compact Single-Row Table Bar */}
          <div className="shrink-0 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleRequestLeaveTable}
              aria-label={leaveTableLabel}
              className="min-h-[38px] px-2.5 rounded-xl bg-[#141921] border border-[#262F3B] text-xs font-semibold text-[#CBD5E1] hover:text-[#F1F5F9] flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
              <span className="hidden sm:inline">{leaveTableLabel}</span>
            </button>

            <span className="min-w-0 text-xs text-[#94A3B8] tabular-nums truncate text-center">
              <strong className="text-[#F8FAFC] font-bold">
                {GAME_CATALOG[offline.kind].name}
              </strong>{' '}
              · {t.roundLabel} {offline.round}
            </span>

            <button
              ref={offlineOptionsBtnRef}
              type="button"
              onClick={() => setTableOptionsOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={tableOptionsOpen}
              aria-label={
                locale === 'ar'
                  ? 'خيارات الطاولة'
                  : locale === 'es'
                    ? 'Opciones de mesa'
                    : locale === 'pl'
                      ? 'Opcje stołu'
                      : 'Table Options'
              }
              className="min-h-[38px] px-2.5 rounded-xl bg-[#141921] border border-[#2C3746] hover:border-[#E5A93B]/60 text-xs font-semibold text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
              <span className="hidden sm:inline">
                {locale === 'ar'
                  ? 'خيارات'
                  : locale === 'es'
                    ? 'Opciones'
                    : locale === 'pl'
                      ? 'Opcje'
                      : 'Options'}
              </span>
            </button>
          </div>

          {offlineMatch && (
            <MatchHud
              match={offlineMatch}
              seats={(offline.kind === 'xo' || offline.kind === 'animals' || offline.kind === 'goalball' || offline.kind === 'tennis'
                ? offlineNames(2)
                : offlineNames(offline.playerCount)
              ).map((name, idx) => ({
                id: `off-seat-${idx}`,
                seatIndex: idx,
                name,
                isBot: idx > 0,
                connected: true,
                muted: false,
                inVoice: false,
                score: offlineMatch.scoreboard[idx]?.score ?? 0,
                handCount: 0,
              }))}
              yourSeat={0}
              compact
            />
          )}

          {/* Core Single-Viewport Table Content */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {offline.kind === 'xo' && (
              <div className="h-full min-h-0 flex flex-col gap-2 max-w-[400px] mx-auto overflow-hidden">
                <div className="shrink-0 grid grid-cols-3 gap-2">
                  <div
                    className={`rounded-xl bg-[#161B22] border px-2.5 py-1.5 text-center ${
                      offline.winnerSeat === null && offline.turnSeat === 0
                        ? 'border-[#E5A93B]/60'
                        : 'border-[#262F3B]'
                    }`}
                  >
                    <div className="text-[11px] text-[#E5A93B] font-bold truncate">
                      X · {offline.isLocalPassPlay ? t.playerLabel(1) : t.you}
                    </div>
                    <div className="mt-0.5 text-xl font-bold font-display tabular-nums leading-none">
                      {offline.scores[0]}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#161B22] border border-[#262F3B] px-2.5 py-1.5 text-center">
                    <div className="text-[11px] text-[#94A3B8]">{t.draws}</div>
                    <div className="mt-0.5 text-xl font-bold font-display text-[#94A3B8] tabular-nums leading-none">
                      {offline.draws}
                    </div>
                  </div>
                  <div
                    className={`rounded-xl bg-[#161B22] border px-2.5 py-1.5 text-center ${
                      offline.winnerSeat === null && offline.turnSeat === 1
                        ? 'border-[#2DC4B6]/60'
                        : 'border-[#262F3B]'
                    }`}
                  >
                    <div className="text-[11px] text-[#2DC4B6] font-bold truncate">
                      O · {offline.isLocalPassPlay ? t.playerLabel(2) : t.botPlayer}
                    </div>
                    <div className="mt-0.5 text-xl font-bold font-display tabular-nums leading-none">
                      {offline.scores[1]}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-center text-xs font-semibold" role="status" aria-live="polite">
                  {offline.winnerSeat === 'DRAW' ? (
                    t.roundDraw
                  ) : offline.winnerSeat !== null ? (
                    <span className={offline.winnerSeat === 0 ? 'text-[#E5A93B]' : 'text-[#2DC4B6]'}>
                      {offline.isLocalPassPlay
                        ? t.otherWonRound(t.playerLabel(offline.winnerSeat + 1))
                        : offline.winnerSeat === 0
                          ? t.youWonRound
                          : t.otherWonRound(t.botPlayer)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      <span className={offline.turnSeat === 0 ? 'text-[#E5A93B]' : 'text-[#2DC4B6]'}>
                        <MarkIcon symbol={offline.turnSeat === 0 ? 'X' : 'O'} className="w-3.5 h-3.5" strokeWidth={13} />
                      </span>
                      <span>
                        {offline.isLocalPassPlay
                          ? t.otherTurn(t.playerLabel(offline.turnSeat + 1))
                          : offline.turnSeat === 0
                            ? t.yourTurn
                            : t.botThinking}
                      </span>
                    </span>
                  )}
                </div>

                <div className="flex-1 min-h-0 flex items-center justify-center">
                  <GameBoard
                    board={offline.board}
                    turn={offline.turnSeat === 0 ? 'X' : 'O'}
                    winner={offline.winnerSeat === 'DRAW' ? 'DRAW' : offline.winnerSeat === 0 ? 'X' : offline.winnerSeat === 1 ? 'O' : null}
                    winningLine={offline.winningLine}
                    interactive={offline.winnerSeat === null && (offline.isLocalPassPlay || offline.turnSeat === 0)}
                    previewSymbol={offline.turnSeat === 0 ? 'X' : 'O'}
                    onSelectCell={(index) => handleOfflineAction({ kind: 'xo:move', index })}
                  />
                </div>
              </div>
            )}

            {offline.kind === 'uno' && (
              <UnoTable
                view={{
                  ...toUnoView(offline.engine, 0),
                  lastAction: localizeGameActionSummary('uno', offline.engine.lastAction, locale),
                }}
                seats={renderOfflineSeats(
                  offline.playerCount,
                  offline.scores,
                  offline.engine.hands.map((h) => h.length)
                )}
                yourSeat={0}
                onPlay={(cardId, chosenColor) =>
                  handleOfflineAction({ kind: 'uno:play', cardId, chosenColor })
                }
                onDraw={() => handleOfflineAction({ kind: 'uno:draw' })}
                onPass={() => handleOfflineAction({ kind: 'uno:pass' })}
                onShout={() => handleOfflineAction({ kind: 'uno:shout' })}
                onReadBoard={(s) => speakGameLine(s, 'narrator', 'reader', true)}
              />
            )}

            {offline.kind === 'domino' && (
              <DominoTable
                view={{
                  ...toDominoView(offline.engine, 0),
                  lastAction: localizeGameActionSummary('domino', offline.engine.lastAction, locale),
                }}
                seats={renderOfflineSeats(
                  offline.playerCount,
                  offline.scores,
                  offline.engine.hands.map((h) => h.length)
                )}
                yourSeat={0}
                onPlay={(tileId, end) =>
                  handleOfflineAction({ kind: 'domino:play', tileId, end })
                }
                onDraw={() => handleOfflineAction({ kind: 'domino:draw' })}
                onPass={() => handleOfflineAction({ kind: 'domino:pass' })}
                onReadBoard={(s) => speakGameLine(s, 'narrator', 'reader', true)}
              />
            )}

            {offline.kind === 'lkarta' && (
              <LkartaTable
                view={{
                  ...toLkartaView(offline.engine, 0),
                  lastAction: localizeGameActionSummary('lkarta', offline.engine.lastAction, locale),
                }}
                seats={renderOfflineSeats(
                  offline.playerCount,
                  offline.scores,
                  offline.engine.hands.map((h) => h.length)
                )}
                yourSeat={0}
                onPlay={(cardId, chosenSuit) =>
                  handleOfflineAction({ kind: 'lkarta:play', cardId, chosenSuit })
                }
                onDraw={() => handleOfflineAction({ kind: 'lkarta:draw' })}
                onPass={() => handleOfflineAction({ kind: 'lkarta:pass' })}
                onReadBoard={(s) => speakGameLine(s, 'narrator', 'reader', true)}
              />
            )}

            {offline.kind === 'animals' && (
              <AnimalsTable
                view={toAnimalsView(
                  offline.engine,
                  offline.isLocalPassPlay ? offline.engine.turnSeat : 0,
                  locale
                )}
                seats={renderOfflineSeats(
                  2,
                  offline.scores,
                  [0, 0],
                  offline.isLocalPassPlay
                )}
                yourSeat={offline.isLocalPassPlay ? offline.engine.turnSeat : 0}
                isLocalPassPlay={offline.isLocalPassPlay}
                onSelectAnimal={(animal, animalId) =>
                  handleOfflineAction({ kind: 'animals:select', animal, animalId })
                }
                onAskQuestion={(question) =>
                  handleOfflineAction({ kind: 'animals:ask', question })
                }
                onAnswer={(answer) =>
                  handleOfflineAction({ kind: 'animals:answer', answer })
                }
                onGuess={(guess) =>
                  handleOfflineAction({ kind: 'animals:guess', guess })
                }
                onReadBoard={(s) => speakGameLine(s, 'narrator', 'reader', true)}
              />
            )}

            {offline.kind === 'goalball' && (
              <GoalballTable
                view={toGoalballView(offline.engine, 0, locale)}
                yourSeat={0}
                names={[playerName || 'You', 'Atlas Bot']}
                soundEnabled={soundEnabled}
                onDefend={(lane) =>
                  handleOfflineAction({ kind: 'goalball:defend', lane })
                }
                onThrow={(target) =>
                  handleOfflineAction({ kind: 'goalball:throw', target })
                }
                onStart={() => handleOfflineAction({ kind: 'goalball:start' })}
                onTogglePause={() => handleOfflineAction({ kind: 'goalball:pause' })}
                onRestart={() => handleOfflineAction({ kind: 'goalball:restart' })}
                onSpeak={(s, urgent, role) =>
                  speakGameLine(
                    s,
                    role ?? 'announcer',
                    role === 'atlas' ? 'bot' : 'announcer',
                    Boolean(urgent)
                  )
                }
              />
            )}

            {offline.kind === 'tennis' && (
              <TennisTable
                view={toTennisView(offline.engine, 0, locale)}
                yourSeat={0}
                names={[playerName || 'You', 'Atlas Bot']}
                soundEnabled={soundEnabled}
                onAction={(action) =>
                  handleOfflineAction({ kind: 'tennis:action', action })
                }
                onStart={() => handleOfflineAction({ kind: 'tennis:start' })}
                onTogglePause={() => handleOfflineAction({ kind: 'tennis:pause' })}
                onRestart={() => handleOfflineAction({ kind: 'tennis:restart' })}
                onSpeak={(s, urgent, role) =>
                  speakGameLine(
                    s,
                    role ?? 'announcer',
                    role === 'atlas' ? 'bot' : 'announcer',
                    Boolean(urgent)
                  )
                }
              />
            )}

            {offline.kind === 'truthwheel' && (
              <TruthWheelTable
                view={toTruthWheelView(offline.engine, locale)}
                seats={(offline.isLocalPassPlay
                  ? Array.from({ length: offline.playerCount }, (_, i) => `Player ${i + 1}`)
                  : offlineNames(offline.playerCount)
                ).map((name, idx) => ({
                  id: `offline-tw-${idx}`,
                  seatIndex: idx,
                  name,
                  isBot: !offline.isLocalPassPlay && idx > 0,
                  connected: true,
                  muted: false,
                  inVoice: false,
                  score: offline.engine.answersGiven[idx] ?? 0,
                  handCount: 0,
                }))}
                yourSeat={0}
                isHost
                isLocalPassPlay={offline.isLocalPassPlay}
                onAction={(action) => handleOfflineAction(action)}
                onSpeak={(s, urgent) =>
                  speakGameLine(s, 'announcer', 'announcer', Boolean(urgent))
                }
              />
            )}
          </div>

          {/* Rematch / Next Round Button shown directly when round ends */}
          {(offline.kind === 'xo' ? offline.winnerSeat !== null : offline.engine.winnerSeat !== null) && (
            <div className="shrink-0">
              <button
                type="button"
                onClick={handleOfflineRematch}
                className="w-full min-h-[44px] rounded-xl bg-[#E5A93B] text-[#11151B] font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#EEB651] active:scale-[0.98] transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                {offlineMatch?.phase === 'TIE_BREAKER'
                  ? locale === 'ar'
                    ? 'بدء الجولة الفاصلة'
                    : locale === 'es'
                      ? 'Iniciar desempate'
                      : locale === 'pl'
                        ? 'Rozpocznij dogrywkę'
                        : 'Start Tie-Breaker Round'
                  : offlineMatch?.phase === 'ROUND_END'
                    ? locale === 'ar'
                      ? 'الجولة التالية'
                      : locale === 'es'
                        ? 'Siguiente ronda'
                        : locale === 'pl'
                          ? 'Następna runda'
                          : 'Next Round'
                    : t.playAgain}
              </button>
            </div>
          )}

          {/* Single-Row Direct Mic & Read Table Dock */}
          <GameVoiceDock
            isListening={voiceCommands.isListening}
            micSupported={voiceCommands.supported}
            interimTranscript={voiceCommands.interimTranscript}
            micError={voiceCommands.error}
            speakingRole={voiceEngine.speakingRole}
            speakingText={voiceEngine.speakingText}
            isLoadingVoice={voiceEngine.isLoading}
            voiceError={voiceEngine.studioError}
            onToggleMic={voiceCommands.toggleListening}
            onReadBoard={handleReadTable}
            onStopVoice={voiceEngine.stop}
            onClearMicError={voiceCommands.clearError}
            onClearVoiceError={voiceEngine.clearError}
          />

          {/* Collapsed Table Options Drawer (table-only actions) */}
          <TableOptionsDrawer
            open={tableOptionsOpen}
            onClose={() => setTableOptionsOpen(false)}
            gameType={offline.kind}
            gameName={GAME_CATALOG[offline.kind].name}
            isOnline={false}
            seats={(offline.kind === 'xo' || offline.kind === 'animals' || offline.kind === 'goalball' || offline.kind === 'tennis'
              ? offlineNames(2)
              : offlineNames(offline.playerCount)
            ).map((name, idx) => ({
              id: `off-opt-${idx}`,
              seatIndex: idx,
              name,
              isBot: idx > 0,
              connected: true,
              muted: false,
              inVoice: false,
              score: offlineMatch?.scoreboard[idx]?.score ?? 0,
              handCount: 0,
            }))}
            yourSeat={0}
            match={offlineMatch}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onOpenRules={() => setHowToPlayGame(offline.kind)}
            onTriggerReaction={handleTriggerReaction}
            onLeaveTable={handleRequestLeaveTable}
          />
        </main>
      ) : (
        <LobbyView
          playerName={playerName}
          onChangeName={handleNameChange}
          connectionState={mp.connectionState}
          onlineCount={mp.onlineCount}
          tables={mp.tables}
          pendingRequestsCount={pendingReqCount}
          isQueued={mp.isQueued}
          queuedGame={mp.queuedGame}
          waitingCount={mp.waitingCount}
          roomError={mp.roomError}
          roomNotice={mp.roomNotice}
          stats={stats}
          isInstalled={isInstalled}
          onJoinQueue={(gt) => {
            mp.joinQueue(gt);
            setActiveTab('games');
          }}
          onOpenCreateTable={() => pushSubPage({ name: 'create-table' })}
          onOpenJoinTable={() => pushSubPage({ name: 'join-table' })}
          onSelectGame={(gameType) => pushSubPage({ name: 'create-table', initialGame: gameType })}
          onOpenCommunity={() => setActiveTab('community')}
          onOpenInstall={() => pushSubPage({ name: 'install' })}
          onClearError={mp.clearError}
          onClearNotice={mp.clearNotice}
        />
      )}
        </>
      )}

      {!isOnline && (
        <div
          role="status"
          className={`fixed start-4 end-4 sm:end-auto z-40 rounded-xl bg-[#E5A93B] text-[#11151B] px-4 py-2.5 text-xs font-semibold shadow-lg ${
            showBottomNav ? 'bottom-20' : 'bottom-4'
          }`}
        >
          {t.offlineBanner}
        </div>
      )}
      </div>

      {showBottomNav && (
        <BottomNav
          activeTab={
            (activeTab === 'games' ? 'home' : activeTab) as MainTab
          }
          onSelectTab={(tab) => setActiveTab(tab === 'home' ? 'games' : tab)}
          unreadMessagesCount={unreadDmCount}
          pendingRequestsCount={pendingReqCount}
        />
      )}

      <LeaveTableDialog
        open={leaveDialogOpen && inActiveTable}
        gameName={activeTableGameName}
        isMatchActive={isActiveTableMatchPlaying}
        fallbackFocusRef={inOnlineRoom ? onlineOptionsBtnRef : offlineOptionsBtnRef}
        onConfirm={handleConfirmLeaveTable}
        onCancel={handleCancelLeaveTable}
        onAnnounce={a11y.announceOnly}
      />

      <DeleteAccountFlow
        open={deleteFlowOpen}
        onClose={() => setDeleteFlowOpen(false)}
        onDeactivateTemporarily={handleDeactivateAccount}
        onOpenSettings={() => pushSubPage({ name: 'settings' })}
        onOpenVoiceStudio={() => pushSubPage({ name: 'voice-studio' })}
        onOpenCommunity={() => setActiveTab('community')}
        onConfirmDelete={handleConfirmDeleteAccount}
      />
    </div>
  );
}
