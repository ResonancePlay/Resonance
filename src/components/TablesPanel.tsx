import React, { useState } from 'react';
import {
  BookOpen,
  Cpu,
  DoorOpen,
  Eye,
  Headphones,
  Lock,
  PawPrint,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  DisconnectPolicy,
  getGameMatchDefaults,
  LossAction,
  normalizeMatchConfig,
  type RoomMatchConfig,
  WinConditionType,
} from '../shared/matchSystem';
import { GAME_CATALOG, type GameType, type TableSummary } from '../shared/protocol';
import type { BotDifficulty } from '../utils/bot';
import { MarkIcon } from './MarkIcon';
import { StandalonePage } from './StandalonePage';

const TABLE_GAME_ORDER: GameType[] = [
  'xo',
  'uno',
  'domino',
  'lkarta',
  'animals',
  'goalball',
  'tennis',
  'truthwheel',
];

const GameThumb: React.FC<{ id: GameType }> = ({ id }) => {
  if (id === 'xo') {
    return (
      <div className="w-10 h-10 rounded-xl bg-[#11151B] border border-white/20 flex items-center justify-center gap-0.5 shrink-0">
        <MarkIcon symbol="X" className="w-3.5 h-3.5 text-[#F0B84C]" strokeWidth={13} />
        <MarkIcon symbol="O" className="w-3.5 h-3.5 text-[#3CD2C4]" strokeWidth={13} />
      </div>
    );
  }
  if (id === 'uno') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#DE4646] to-[#941E1E] border border-white/40 flex items-center justify-center text-white font-display font-extrabold text-[11px] shrink-0">
        UNO
      </div>
    );
  }
  if (id === 'domino') {
    return (
      <div className="domino-ivory w-10 h-10 rounded-xl border border-[#CBC3B0] flex flex-col items-center justify-center gap-0.5 shrink-0">
        <div className="flex gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#11151B]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#11151B]" />
        </div>
        <span className="w-5 h-[1.5px] bg-[#9C927C]" />
        <div className="flex gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#B82C2C]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#B82C2C]" />
        </div>
      </div>
    );
  }
  if (id === 'animals') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#10B981] to-[#065F46] border border-[#6EE7B7]/60 flex items-center justify-center shrink-0">
        <PawPrint className="w-5 h-5 text-[#F0FDF4]" aria-hidden="true" />
      </div>
    );
  }
  if (id === 'goalball') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0284C7] to-[#0C4A6E] border border-[#7DD3FC]/60 flex items-center justify-center shrink-0">
        <Headphones className="w-5 h-5 text-[#F0F9FF]" aria-hidden="true" />
      </div>
    );
  }
  if (id === 'tennis') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#65A30D] to-[#1A2E05] border border-[#BEF264]/70 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 36 36" className="w-5 h-5" aria-hidden="true">
          <circle cx="18" cy="18" r="13" fill="#BEF264" stroke="#365314" strokeWidth="2.5" />
          <path d="M9.5 8.5 A13 13 0 0 1 9.5 27.5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d="M26.5 8.5 A13 13 0 0 0 26.5 27.5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
        </svg>
      </div>
    );
  }
  if (id === 'truthwheel') {
    return (
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#BE185D] to-[#4C1D95] border border-[#F9A8D4]/70 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
          <path d="M18 18 L18 5 A13 13 0 0 1 31 18 Z" fill="#E5A93B" />
          <path d="M18 18 L31 18 A13 13 0 0 1 18 31 Z" fill="#2DC4B6" />
          <path d="M18 18 L18 31 A13 13 0 0 1 5 18 Z" fill="#F472B6" />
          <path d="M18 18 L5 18 A13 13 0 0 1 18 5 Z" fill="#60A5FA" />
          <circle cx="18" cy="18" r="4" fill="#11151B" stroke="#F8FAFC" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }
  return (
    <div className="lkarta-paper w-10 h-10 rounded-xl border border-[#D1C7B1] flex items-center justify-center shrink-0">
      <svg viewBox="0 0 64 64" className="w-6 h-6" aria-hidden="true">
        <circle cx="32" cy="32" r="24" fill="#E5A93B" stroke="#8B5E10" strokeWidth="4" />
        <circle cx="32" cy="32" r="13" fill="none" stroke="#FFF4D2" strokeWidth="3" />
        <circle cx="32" cy="32" r="4" fill="#8B5E10" />
      </svg>
    </div>
  );
};

const COPY = {
  en: {
    createTitle: 'Create a Table',
    createSubtitle: 'Choose a game and table settings, then press Create.',
    modeOnline: 'Online Table',
    modeBot: 'Practice vs Bots',
    chooseGame: 'Choose a game',
    howToPlay: 'How to play',
    tableNameLabel: 'Table name (optional)',
    tableNamePlaceholder: 'e.g. Evening Match',
    tableSize: 'Seats',
    visibilityLabel: 'Visibility',
    publicTable: 'Public (listed in Join a Table)',
    privateTable: 'Private (code only)',
    createBtn: 'Create',
    startBotBtn: 'Create & Play',
    passAndPlay: 'Pass & Play (2 Players)',
    cancel: 'Cancel',
    joinTitle: 'Join a Table',
    joinSubtitle: 'Only tables that have been created appear here.',
    refresh: 'Refresh',
    noOpenTables: 'No tables have been created yet.',
    noOpenTablesHint: 'Click Create a Table to open one.',
    openCreateBtn: 'Create a Table',
    hostedBy: (host: string) => `Host: ${host}`,
    seatsCount: (cur: number, max: number) => `${cur}/${max} players`,
    waiting: 'Open',
    inProgress: 'In progress',
    full: 'Full',
    joinBtn: 'Join',
    watchBtn: 'Watch',
    spectatorsCount: (n: number) => `${n} watching`,
    codeLabel: 'Have a private table code?',
    codePlaceholder: 'Enter table code or link',
    joinCodeBtn: 'Join',
    watchCodeBtn: 'Watch',
    close: 'Close',
    offlineNotice: 'Connecting to live server — created tables appear once online.',
    matchModeLabel: 'Match Rules',
    modeSingle: 'Single Round',
    modeScore: 'Score Target',
    modeLossCap: 'Strike Limit',
    targetScoreLabel: 'Target score',
    overshootHint: 'Exceeding target wins immediately (≥). Ties trigger sudden death.',
    maxLossesLabel: 'Max losses (strikes)',
    lossActionLabel: 'When limit reached',
    eliminatePlayer: 'Eliminate player',
    endMatchNow: 'End match',
    disconnectLabel: 'Mid-match disconnect',
    botTakeover: 'Bot replaces',
    forfeitDisconnect: 'Forfeit',
  },
  ar: {
    createTitle: 'إنشاء طاولة',
    createSubtitle: 'اختر اللعبة وإعدادات الطاولة ثم اضغط إنشاء.',
    modeOnline: 'طاولة أونلاين',
    modeBot: 'اللعب ضد البوتات',
    chooseGame: 'اختر اللعبة',
    howToPlay: 'طريقة اللعب',
    tableNameLabel: 'اسم الطاولة (اختياري)',
    tableNamePlaceholder: 'مثال: تحدي المساء',
    tableSize: 'عدد المقاعد',
    visibilityLabel: 'الخصوصية',
    publicTable: 'عامة (تظهر في الانضمام إلى طاولة)',
    privateTable: 'خاصة (برمز الدعوة فقط)',
    createBtn: 'إنشاء',
    startBotBtn: 'إنشاء والبدء',
    passAndPlay: 'لاعبان على نفس الجهاز',
    cancel: 'إلغاء',
    joinTitle: 'الانضمام إلى طاولة',
    joinSubtitle: 'تظهر هنا الطاولات التي تم إنشاؤها فقط.',
    refresh: 'تحديث',
    noOpenTables: 'لم يتم إنشاء أي طاولة بعد.',
    noOpenTablesHint: 'اضغط إنشاء طاولة لفتح أول طاولة.',
    openCreateBtn: 'إنشاء طاولة',
    hostedBy: (host: string) => `المضيف: ${host}`,
    seatsCount: (cur: number, max: number) => `${cur}/${max} لاعبين`,
    waiting: 'مفتوحة',
    inProgress: 'جارية',
    full: 'ممتلئة',
    joinBtn: 'انضمام',
    watchBtn: 'مشاهدة',
    spectatorsCount: (n: number) => `${n} يشاهدون`,
    codeLabel: 'لديك رمز طاولة خاصة؟',
    codePlaceholder: 'أدخل رمز الطاولة أو الرابط',
    joinCodeBtn: 'انضمام',
    watchCodeBtn: 'مشاهدة',
    close: 'إغلاق',
    offlineNotice: 'جارٍ الاتصال بالخادم — ستظهر الطاولات فور الاتصال.',
    matchModeLabel: 'نظام المباراة',
    modeSingle: 'جولة واحدة',
    modeScore: 'هدف نقاط',
    modeLossCap: 'حد الخسارات',
    targetScoreLabel: 'النقاط المطلوبة للفوز',
    overshootHint: 'تجاوز الهدف يمنح الفوز فوراً (≥). التعادل يحسم بجولة فاصلة.',
    maxLossesLabel: 'الحد الأقصى للخسارات',
    lossActionLabel: 'عند بلوغ الحد',
    eliminatePlayer: 'إقصاء اللاعب',
    endMatchNow: 'إنهاء المباراة',
    disconnectLabel: 'عند انقطاع لاعب',
    botTakeover: 'استبدال ببوت',
    forfeitDisconnect: 'انسحاب',
  },
  pl: {
    createTitle: 'Utwórz stół',
    createSubtitle: 'Wybierz grę i ustawienia stołu, a następnie naciśnij Utwórz.',
    modeOnline: 'Stół online',
    modeBot: 'Gra z botami',
    chooseGame: 'Wybierz grę',
    howToPlay: 'Jak grać',
    tableNameLabel: 'Nazwa stołu (opcjonalnie)',
    tableNamePlaceholder: 'np. Wieczorny mecz',
    tableSize: 'Miejsca',
    visibilityLabel: 'Widoczność',
    publicTable: 'Publiczny (widoczny w Dołącz do stołu)',
    privateTable: 'Prywatny (tylko przez kod)',
    createBtn: 'Utwórz',
    startBotBtn: 'Utwórz i graj',
    passAndPlay: '2 graczy na jednym urządzeniu',
    cancel: 'Anuluj',
    joinTitle: 'Dołącz do stołu',
    joinSubtitle: 'Widoczne są tylko utworzone stoły.',
    refresh: 'Odśwież',
    noOpenTables: 'Nie utworzono jeszcze żadnego stołu.',
    noOpenTablesHint: 'Kliknij Utwórz stół, aby otworzyć pierwszy stół.',
    openCreateBtn: 'Utwórz stół',
    hostedBy: (host: string) => `Gospodarz: ${host}`,
    seatsCount: (cur: number, max: number) => `${cur}/${max} graczy`,
    waiting: 'Otwarty',
    inProgress: 'W trakcie',
    full: 'Pełny',
    joinBtn: 'Dołącz',
    watchBtn: 'Oglądaj',
    spectatorsCount: (n: number) => `Widzów: ${n}`,
    codeLabel: 'Masz kod prywatnego stołu?',
    codePlaceholder: 'Wpisz kod stołu lub link',
    joinCodeBtn: 'Dołącz',
    watchCodeBtn: 'Oglądaj',
    close: 'Zamknij',
    offlineNotice: 'Łączenie z serwerem — utworzone stoły pojawią się po połączeniu.',
    matchModeLabel: 'Zasady meczu',
    modeSingle: 'Jedna runda',
    modeScore: 'Limit punktów',
    modeLossCap: 'Limit porażek',
    targetScoreLabel: 'Punkty do wygranej',
    overshootHint: 'Przekroczenie celu daje wygraną (≥). Remis = dogrywka.',
    maxLossesLabel: 'Maks. porażek',
    lossActionLabel: 'Po osiągnięciu limitu',
    eliminatePlayer: 'Eliminuj gracza',
    endMatchNow: 'Zakończ mecz',
    disconnectLabel: 'Przy rozłączeniu',
    botTakeover: 'Bot przejmuje',
    forfeitDisconnect: 'Walkower',
  },
  es: {
    createTitle: 'Crear una mesa',
    createSubtitle: 'Elige un juego y los ajustes de la mesa, luego pulsa Crear.',
    modeOnline: 'Mesa en línea',
    modeBot: 'Práctica vs bots',
    chooseGame: 'Elige un juego',
    howToPlay: 'Cómo jugar',
    tableNameLabel: 'Nombre de la mesa (opcional)',
    tableNamePlaceholder: 'ej. Partida de la tarde',
    tableSize: 'Asientos',
    visibilityLabel: 'Visibilidad',
    publicTable: 'Pública (visible en Unirse a una mesa)',
    privateTable: 'Privada (solo con código)',
    createBtn: 'Crear',
    startBotBtn: 'Crear y jugar',
    passAndPlay: 'Pasar y jugar (2 jugadores)',
    cancel: 'Cancelar',
    joinTitle: 'Unirse a una mesa',
    joinSubtitle: 'Aquí solo aparecen las mesas que han sido creadas.',
    refresh: 'Actualizar',
    noOpenTables: 'Aún no se ha creado ninguna mesa.',
    noOpenTablesHint: 'Pulsa Crear una mesa para abrir la primera.',
    openCreateBtn: 'Crear una mesa',
    hostedBy: (host: string) => `Anfitrión: ${host}`,
    seatsCount: (cur: number, max: number) => `${cur}/${max} jugadores`,
    waiting: 'Abierta',
    inProgress: 'En curso',
    full: 'Llena',
    joinBtn: 'Unirse',
    watchBtn: 'Ver',
    spectatorsCount: (n: number) => `${n} viendo`,
    codeLabel: '¿Tienes un código de mesa privada?',
    codePlaceholder: 'Introduce código o enlace',
    joinCodeBtn: 'Unirse',
    watchCodeBtn: 'Ver',
    close: 'Cerrar',
    offlineNotice: 'Conectando al servidor: las mesas creadas aparecerán al conectar.',
    matchModeLabel: 'Reglas de partida',
    modeSingle: 'Ronda única',
    modeScore: 'Meta de puntos',
    modeLossCap: 'Límite de faltas',
    targetScoreLabel: 'Puntuación objetivo',
    overshootHint: 'Superar la meta gana al instante (≥). Empates van a muerte súbita.',
    maxLossesLabel: 'Máx. derrotas',
    lossActionLabel: 'Al llegar al límite',
    eliminatePlayer: 'Eliminar jugador',
    endMatchNow: 'Terminar partida',
    disconnectLabel: 'Si se desconecta',
    botTakeover: 'Bot reemplaza',
    forfeitDisconnect: 'Abandono',
  },
} as const;

function extractCode(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/[?&]room=([A-Za-z0-9]{4,8})/);
  if (match) return match[1].toUpperCase();
  return trimmed.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6);
}

interface CreateTableModalProps {
  open: boolean;
  isServerOnline: boolean;
  initialGame?: GameType;
  onClose: () => void;
  onCreate: (
    gameType: GameType,
    maxPlayers: number,
    options: { isPrivate: boolean; tableName?: string; matchConfig?: Partial<RoomMatchConfig> }
  ) => void;
  onStartOfflineBot: (
    gameType: GameType,
    playerCount: number,
    difficulty: BotDifficulty,
    matchConfig?: Partial<RoomMatchConfig>
  ) => void;
  onStartLocalXO: () => void;
  onStartLocalAnimals: () => void;
  onStartLocalTruthWheel?: (playerCount: number) => void;
  onOpenHowToPlay: (gameType: GameType) => void;
}

export const CreateTableModal: React.FC<CreateTableModalProps> = ({
  open,
  isServerOnline,
  initialGame,
  onClose,
  onCreate,
  onStartOfflineBot,
  onStartLocalXO,
  onStartLocalAnimals,
  onStartLocalTruthWheel,
  onOpenHowToPlay,
}) => {
  const { locale, t } = useLanguage();
  const copy = COPY[locale];
  const [mode, setMode] = useState<'online' | 'bot'>('online');
  const [gameType, setGameType] = useState<GameType>('lkarta');
  const [tableName, setTableName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState<number>(4);
  const [botCount, setBotCount] = useState<number>(1);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('medium');
  const [isPrivate, setIsPrivate] = useState(false);

  const initialDefaults = getGameMatchDefaults('lkarta');
  const [matchMode, setMatchMode] = useState<WinConditionType>(initialDefaults.defaultMode);
  const [targetScore, setTargetScore] = useState<number>(initialDefaults.defaultTargetScore);
  const [maxLosses, setMaxLosses] = useState<number>(initialDefaults.defaultMaxLosses);
  const [lossAction, setLossAction] = useState<LossAction>(initialDefaults.defaultLossAction);
  const [disconnectPolicy, setDisconnectPolicy] = useState<DisconnectPolicy>(
    DisconnectPolicy.BOT_REPLACE
  );

  React.useEffect(() => {
    const defs = getGameMatchDefaults(gameType);
    setMatchMode(defs.defaultMode);
    setTargetScore(defs.defaultTargetScore);
    setMaxLosses(defs.defaultMaxLosses);
    setLossAction(defs.defaultLossAction);
  }, [gameType]);

  React.useEffect(() => {
    if (open) {
      setMode(isServerOnline ? 'online' : 'bot');
      setTableName('');
      setIsPrivate(false);
      if (initialGame) setGameType(initialGame);
    }
  }, [open, isServerOnline, initialGame]);

  if (!open) return null;

  const isTwoOnly = GAME_CATALOG[gameType].maxPlayers === 2;
  const effectiveMax = isTwoOnly ? 2 : maxPlayers;
  const effectiveBots = isTwoOnly ? 1 : botCount;
  const matchDefaults = getGameMatchDefaults(gameType);

  const buildMatchConfig = (): RoomMatchConfig =>
    normalizeMatchConfig(gameType, {
      gameId: gameType,
      matchMode,
      targetScore,
      maxLosses,
      lossAction,
      disconnectPolicy,
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matchConfig = buildMatchConfig();
    if (mode === 'bot') {
      onStartOfflineBot(gameType, effectiveBots + 1, botDifficulty, matchConfig);
      onClose();
      return;
    }
    if (!isServerOnline) return;
    onCreate(gameType, effectiveMax, {
      isPrivate,
      tableName: tableName.trim() || undefined,
      matchConfig,
    });
    onClose();
  };

  return (
    <StandalonePage
      title={copy.createTitle}
      subtitle={copy.createSubtitle}
      icon={<Plus className="w-5 h-5 text-[#E5A93B]" aria-hidden="true" />}
      onBack={onClose}
      maxWidthClass="max-w-2xl"
    >
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-5 sm:p-6 space-y-5"
      >
        {/* Mode toggle: Online Table vs Practice vs Bots */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#11151B] border border-[#222B36]">
          <button
            type="button"
            aria-pressed={mode === 'online'}
            onClick={() => setMode('online')}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              mode === 'online'
                ? 'bg-[#262F3B] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Users className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
            <span>{copy.modeOnline}</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === 'bot'}
            onClick={() => setMode('bot')}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              mode === 'bot'
                ? 'bg-[#262F3B] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Cpu className="w-4 h-4 text-[#E5A93B]" aria-hidden="true" />
            <span>{copy.modeBot}</span>
          </button>
        </div>

        {/* Games ONLY appear here inside Create a Table */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-sm font-semibold text-[#F1F5F9]">{copy.chooseGame}</span>
            <button
              type="button"
              onClick={() => onOpenHowToPlay(gameType)}
              className="text-xs font-semibold text-[#6CE8DB] hover:underline flex items-center gap-1"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.howToPlay}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TABLE_GAME_ORDER.map((id) => {
              const active = gameType === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setGameType(id);
                    if (GAME_CATALOG[id].maxPlayers === 2) {
                      setMaxPlayers(2);
                      setBotCount(1);
                    } else if (maxPlayers < 2) {
                      setMaxPlayers(4);
                    }
                  }}
                  className={`min-h-[58px] p-3 rounded-xl border text-start flex items-center gap-3 transition-all ${
                    active
                      ? 'bg-[#E5A93B]/15 border-[#E5A93B] ring-1 ring-[#E5A93B]/50'
                      : 'bg-[#11151B] border-[#262F3B] hover:border-[#4A5568]'
                  }`}
                >
                  <GameThumb id={id} />
                  <div className="min-w-0">
                    <div className="text-sm font-bold font-display text-[#F8FAFC] truncate">
                      {GAME_CATALOG[id].name}
                    </div>
                    <div className="text-xs text-[#94A3B8] truncate">
                      {t.gameSubtitles[id]}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {mode === 'online' ? (
          <>
            <div>
              <label
                htmlFor="create-table-name"
                className="block text-sm font-semibold text-[#F1F5F9] mb-1.5"
              >
                {copy.tableNameLabel}
              </label>
              <input
                id="create-table-name"
                type="text"
                maxLength={32}
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                placeholder={copy.tableNamePlaceholder}
                className="w-full min-h-[46px] rounded-xl bg-[#11151B] border border-[#262F3B] px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60"
              />
            </div>

            {!isTwoOnly && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[#F1F5F9]">{copy.tableSize}</span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#11151B] border border-[#222B36]">
                  {[2, 3, 4].map((count) => (
                    <button
                      key={count}
                      type="button"
                      aria-pressed={effectiveMax === count}
                      onClick={() => setMaxPlayers(count)}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                        effectiveMax === count
                          ? 'bg-[#262F3B] text-[#F8FAFC]'
                          : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {t.playersCount(count)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <span className="block text-sm font-semibold text-[#F1F5F9] mb-2">
                {copy.visibilityLabel}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={!isPrivate}
                  onClick={() => setIsPrivate(false)}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
                    !isPrivate
                      ? 'bg-[#2DC4B6]/15 border-[#2DC4B6] text-[#F8FAFC]'
                      : 'bg-[#11151B] border-[#262F3B] text-[#94A3B8]'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0 text-[#2DC4B6]" aria-hidden="true" />
                  <span className="truncate">{copy.publicTable}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={isPrivate}
                  onClick={() => setIsPrivate(true)}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
                    isPrivate
                      ? 'bg-[#E5A93B]/15 border-[#E5A93B] text-[#F8FAFC]'
                      : 'bg-[#11151B] border-[#262F3B] text-[#94A3B8]'
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0 text-[#E5A93B]" aria-hidden="true" />
                  <span className="truncate">{copy.privateTable}</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            {gameType === 'xo' || gameType === 'goalball' || gameType === 'tennis' ? (
              <div>
                <div className="text-sm font-semibold text-[#F1F5F9] mb-2">{t.botDifficulty}</div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#11151B] border border-[#222B36]">
                  {(['easy', 'medium', 'hard'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={botDifficulty === level}
                      onClick={() => setBotDifficulty(level)}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                        botDifficulty === level
                          ? 'bg-[#262F3B] text-[#F8FAFC]'
                          : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {t.difficultyLabels[level]}
                    </button>
                  ))}
                </div>
              </div>
            ) : !isTwoOnly ? (
              <div>
                <div className="text-sm font-semibold text-[#F1F5F9] mb-2">{t.howManyBots}</div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#11151B] border border-[#222B36]">
                  {[1, 2, 3].map((b) => (
                    <button
                      key={b}
                      type="button"
                      aria-pressed={botCount === b}
                      onClick={() => setBotCount(b)}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                        botCount === b
                          ? 'bg-[#262F3B] text-[#F8FAFC]'
                          : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {t.botCountLabel(b)}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {(gameType === 'xo' || gameType === 'animals' || (gameType === 'truthwheel' && onStartLocalTruthWheel)) && (
              <button
                type="button"
                onClick={() => {
                  if (gameType === 'animals') onStartLocalAnimals();
                  else if (gameType === 'truthwheel' && onStartLocalTruthWheel) {
                    onStartLocalTruthWheel(Math.max(2, Math.min(4, botCount + 1)));
                  } else onStartLocalXO();
                  onClose();
                }}
                className="w-full min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] text-sm font-semibold text-[#6CE8DB] hover:bg-[#1C2430] flex items-center justify-center gap-2"
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>
                  {gameType === 'truthwheel'
                    ? `${t.passAndPlay} (${t.playersCount(Math.max(2, Math.min(4, botCount + 1)))})`
                    : copy.passAndPlay}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Host Configurable Multi-Round Match Rules */}
        <div className="rounded-xl bg-[#11151B] border border-[#262F3B] p-4 space-y-3.5">
          <div className="text-sm font-semibold text-[#F1F5F9]">{copy.matchModeLabel}</div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#161B22] border border-[#222B36]">
            {([
              [WinConditionType.SCORE_TARGET, copy.modeScore],
              [WinConditionType.LOSS_CAP, copy.modeLossCap],
              [WinConditionType.SINGLE_ROUND, copy.modeSingle],
            ] as Array<[WinConditionType, string]>).map(([val, label]) => (
              <button
                key={val}
                type="button"
                aria-pressed={matchMode === val}
                onClick={() => setMatchMode(val)}
                className={`min-h-[38px] px-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors ${
                  matchMode === val
                    ? 'bg-[#E5A93B] text-[#11151B]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {matchMode === WinConditionType.SCORE_TARGET && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#CBD5E1]">{copy.targetScoreLabel}</span>
                <span className="font-extrabold text-[#F4C462] tabular-nums">{targetScore}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {matchDefaults.allowedTargetScores.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={targetScore === preset}
                    onClick={() => setTargetScore(preset)}
                    className={`min-h-[38px] rounded-lg border text-xs font-bold tabular-nums transition-colors ${
                      targetScore === preset
                        ? 'bg-[#E5A93B]/20 border-[#E5A93B] text-[#FDE68A]'
                        : 'bg-[#161B22] border-[#262F3B] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#94A3B8]">{copy.overshootHint}</p>
            </div>
          )}

          {matchMode === WinConditionType.LOSS_CAP && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#CBD5E1]">{copy.maxLossesLabel}</span>
                  <span className="font-extrabold text-[#FCA5A5] tabular-nums">{maxLosses}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {matchDefaults.allowedMaxLosses.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={maxLosses === preset}
                      onClick={() => setMaxLosses(preset)}
                      className={`min-h-[38px] rounded-lg border text-xs font-bold tabular-nums transition-colors ${
                        maxLosses === preset
                          ? 'bg-[#DC2626]/20 border-[#EF4444] text-[#FEE2E2]'
                          : 'bg-[#161B22] border-[#262F3B] text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {matchDefaults.supportsElimination && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#CBD5E1]">{copy.lossActionLabel}</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      [LossAction.ELIMINATE_PLAYER, copy.eliminatePlayer],
                      [LossAction.END_MATCH, copy.endMatchNow],
                    ] as Array<[LossAction, string]>).map(([act, label]) => (
                      <button
                        key={act}
                        type="button"
                        aria-pressed={lossAction === act}
                        onClick={() => setLossAction(act)}
                        className={`min-h-[38px] rounded-lg border text-xs font-semibold transition-colors ${
                          lossAction === act
                            ? 'bg-[#2DC4B6]/15 border-[#2DC4B6] text-[#CCFBF1]'
                            : 'bg-[#161B22] border-[#262F3B] text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'online' && (
            <div className="pt-2 border-t border-[#222B36] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#CBD5E1]">{copy.disconnectLabel}</span>
              <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#161B22] border border-[#222B36]">
                <button
                  type="button"
                  aria-pressed={disconnectPolicy === DisconnectPolicy.BOT_REPLACE}
                  onClick={() => setDisconnectPolicy(DisconnectPolicy.BOT_REPLACE)}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold ${
                    disconnectPolicy === DisconnectPolicy.BOT_REPLACE
                      ? 'bg-[#262F3B] text-[#F8FAFC]'
                      : 'text-[#94A3B8]'
                  }`}
                >
                  {copy.botTakeover}
                </button>
                <button
                  type="button"
                  aria-pressed={disconnectPolicy === DisconnectPolicy.FORFEIT}
                  onClick={() => setDisconnectPolicy(DisconnectPolicy.FORFEIT)}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold ${
                    disconnectPolicy === DisconnectPolicy.FORFEIT
                      ? 'bg-[#262F3B] text-[#F8FAFC]'
                      : 'text-[#94A3B8]'
                  }`}
                >
                  {copy.forfeitDisconnect}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-4 rounded-xl bg-[#11151B] border border-[#2C3746] text-sm font-semibold text-[#CBD5E1] hover:bg-[#1E2530]"
          >
            {copy.cancel}
          </button>
          <button
            type="submit"
            disabled={mode === 'online' && !isServerOnline}
            className="flex-1 min-h-[48px] rounded-xl bg-[#E5A93B] text-[#11151B] font-bold text-base flex items-center justify-center gap-2 hover:bg-[#EEB651] active:scale-[0.98] transition-all disabled:opacity-45"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{mode === 'bot' ? copy.startBotBtn : copy.createBtn}</span>
          </button>
        </div>
      </form>
    </StandalonePage>
  );
};

interface JoinTableModalProps {
  open: boolean;
  tables: TableSummary[];
  isServerOnline: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onJoinTable: (code: string) => void;
  onSpectateTable: (code: string) => void;
  onSwitchToCreate: () => void;
}

export const JoinTableModal: React.FC<JoinTableModalProps> = ({
  open,
  tables,
  isServerOnline,
  onClose,
  onRefresh,
  onJoinTable,
  onSpectateTable,
  onSwitchToCreate,
}) => {
  const { locale } = useLanguage();
  const copy = COPY[locale];
  const [codeInput, setCodeInput] = useState('');

  React.useEffect(() => {
    if (open && isServerOnline) {
      onRefresh();
    }
  }, [open, isServerOnline, onRefresh]);

  if (!open) return null;

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractCode(codeInput);
    if (code.length < 4 || !isServerOnline) return;
    onJoinTable(code);
    onClose();
  };

  return (
    <StandalonePage
      title={copy.joinTitle}
      subtitle={copy.joinSubtitle}
      icon={<DoorOpen className="w-5 h-5 text-[#2DC4B6]" aria-hidden="true" />}
      onBack={onClose}
      maxWidthClass="max-w-2xl"
      headerAction={
        <button
          type="button"
          onClick={onRefresh}
          disabled={!isServerOnline}
          aria-label={copy.refresh}
          className="min-h-[40px] px-3 rounded-xl bg-[#161B22] border border-[#262F3B] text-xs font-semibold text-[#CBD5E1] hover:text-[#F1F5F9] hover:bg-[#1E2530] flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">{copy.refresh}</span>
        </button>
      }
    >
      <div className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-5 sm:p-6 space-y-5">
        {/* ONLY created tables appear here — no game catalog chips */}
        <div className="space-y-2.5 min-h-[180px]">
          {!isServerOnline ? (
            <div className="rounded-xl bg-[#11151B] border border-[#262F3B] p-6 text-center text-sm text-[#94A3B8]">
              {copy.offlineNotice}
            </div>
          ) : tables.length === 0 ? (
            <div className="rounded-xl bg-[#11151B] border border-dashed border-[#2C3746] p-8 text-center space-y-3">
              <div className="text-sm font-semibold text-[#F1F5F9]">{copy.noOpenTables}</div>
              <p className="text-xs text-[#94A3B8]">{copy.noOpenTablesHint}</p>
              <button
                type="button"
                onClick={onSwitchToCreate}
                className="min-h-[42px] px-4 rounded-xl bg-[#E5A93B] text-[#11151B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#EEB651]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{copy.openCreateBtn}</span>
              </button>
            </div>
          ) : (
            tables.map((tb) => {
              const isJoinable = tb.status === 'waiting' && tb.playerCount < tb.maxPlayers;
              return (
                <div
                  key={tb.code}
                  className="rounded-xl bg-[#11151B] border border-[#262F3B] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GameThumb id={tb.gameType} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-sm text-[#F8FAFC] truncate">
                          {tb.tableName}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            isJoinable
                              ? 'bg-[#2DC4B6]/15 text-[#6CE8DB]'
                              : 'bg-[#1E2530] text-[#94A3B8]'
                          }`}
                        >
                          {isJoinable
                            ? copy.waiting
                            : tb.playerCount >= tb.maxPlayers
                              ? copy.full
                              : copy.inProgress}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#94A3B8] tabular-nums">
                        <span className="text-[#E5A93B] font-medium">
                          {GAME_CATALOG[tb.gameType].name}
                        </span>
                        <span>·</span>
                        <span>{copy.hostedBy(tb.hostName)}</span>
                        <span>·</span>
                        <span>{copy.seatsCount(tb.playerCount, tb.maxPlayers)}</span>
                        {tb.spectatorCount > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-[#6CE8DB] inline-flex items-center gap-1">
                              <Eye className="w-3 h-3" aria-hidden="true" />
                              {copy.spectatorsCount(tb.spectatorCount)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isJoinable && (
                      <button
                        type="button"
                        onClick={() => {
                          onJoinTable(tb.code);
                          onClose();
                        }}
                        className="min-h-[42px] px-4 rounded-xl bg-[#2DC4B6] text-[#081214] font-bold text-sm flex items-center justify-center gap-1.5 hover:bg-[#36D1C2] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                      >
                        <DoorOpen className="w-4 h-4" aria-hidden="true" />
                        <span>{copy.joinBtn}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onSpectateTable(tb.code);
                        onClose();
                      }}
                      className={`min-h-[42px] px-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 ${
                        isJoinable
                          ? 'bg-[#161B22] border border-[#2C3746] text-[#CBD5E1] hover:border-[#E5A93B]/60 hover:text-[#F8FAFC]'
                          : 'bg-[#E5A93B] text-[#11151B] hover:bg-[#EEB651]'
                      }`}
                    >
                      <Eye className="w-4 h-4" aria-hidden="true" />
                      <span>{copy.watchBtn}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Optional private table code input */}
        <form onSubmit={handleCodeSubmit} className="mt-4 pt-4 border-t border-[#222B36] space-y-2">
          <label htmlFor="join-table-code-input" className="block text-xs font-semibold text-[#94A3B8]">
            {copy.codeLabel}
          </label>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              id="join-table-code-input"
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder={copy.codePlaceholder}
              autoCapitalize="characters"
              className="flex-1 min-w-[140px] min-h-[46px] rounded-xl bg-[#11151B] border border-[#262F3B] px-3.5 text-sm font-mono uppercase tracking-wider text-[#F1F5F9] placeholder:normal-case placeholder:font-sans placeholder:tracking-normal placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2DC4B6]/60"
            />
            <button
              type="submit"
              disabled={!isServerOnline || extractCode(codeInput).length < 4}
              className="min-h-[46px] px-4 rounded-xl bg-[#E5A93B] text-[#11151B] font-bold text-sm hover:bg-[#EEB651] disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              {copy.joinCodeBtn}
            </button>
            <button
              type="button"
              disabled={!isServerOnline || extractCode(codeInput).length < 4}
              onClick={() => {
                const code = extractCode(codeInput);
                if (code.length < 4 || !isServerOnline) return;
                onSpectateTable(code);
                onClose();
              }}
              className="min-h-[46px] px-3.5 rounded-xl bg-[#11151B] border border-[#2C3746] text-[#CBD5E1] hover:border-[#2DC4B6]/60 hover:text-[#F8FAFC] font-bold text-sm inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
              <span>{copy.watchCodeBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </StandalonePage>
  );
};
