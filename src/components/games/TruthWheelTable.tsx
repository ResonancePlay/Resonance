import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  History,
  Lock,
  MessageSquare,
  Play,
  RefreshCw,
  RotateCw,
  Send,
  Shield,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { normalizeTruthPrompt } from '../../shared/games/truthWheel';
import type {
  AppLocale,
  RoomSeat,
  TruthWheelActionInput,
  TruthWheelIntensity,
  TruthWheelViewState,
} from '../../shared/protocol';

interface TruthWheelTableProps {
  view: TruthWheelViewState;
  seats: RoomSeat[];
  yourSeat: number;
  isHost?: boolean;
  isSpectator?: boolean;
  isLocalPassPlay?: boolean;
  onAction: (action: TruthWheelActionInput) => void;
  onSpeak?: (text: string, urgent?: boolean) => void;
}

const WEDGE_COLORS = ['#E5A93B', '#2DC4B6', '#F472B6', '#60A5FA'];
const WEDGE_DARK = ['#92600F', '#146F66', '#9D2863', '#1E4F9A'];

const COPY: Record<
  AppLocale,
  {
    title: string;
    turnLabel: (cur: number, total: number) => string;
    asker: string;
    target: string;
    waiting: string;
    spinBtn: string;
    spinning: string;
    spinNext: string;
    startSpin: string;
    contentFilter: string;
    intensityNames: Record<TruthWheelIntensity, string>;
    nsfwLabel: string;
    nsfwHint: string;
    roundsLabel: string;
    timerLabel: string;
    twoPlayerAlt: string;
    pairResolved: string;
    choosePromptBtn: string;
    pickingPrompt: (name: string) => string;
    suggestedTitle: string;
    shufflePrompts: string;
    customPlaceholder: string;
    askCustom: string;
    categories: Record<string, string>;
    nsfwTag: string;
    answerPromptTitle: string;
    secondsLeft: (s: number) => string;
    answerNotePlaceholder: string;
    submitAnswer: string;
    declineForfeit: string;
    waitingAnswer: (name: string) => string;
    forfeitTitle: string;
    reasonDeclined: string;
    reasonTimeout: string;
    severityLabel: Record<string, string>;
    confirmForfeit: string;
    startPenaltyTimer: (sec: number) => string;
    timerRunning: (sec: number) => string;
    turnEndTitle: string;
    answeredBadge: string;
    forfeitBadge: string;
    winnerTitle: (name: string) => string;
    answersCount: string;
    forfeitsCount: string;
    historyTitle: string;
    noHistory: string;
    spectatorBanner: string;
    readCard: string;
    intensityBadge: (lvl: number) => string;
    freshPoolLabel: (left: number, total: number) => string;
    duplicateCustomError: string;
  }
> = {
  en: {
    title: 'Truth & Forfeit Wheel',
    turnLabel: (cur, total) => `Turn ${Math.min(cur + 1, total)} / ${total}`,
    asker: 'Asker',
    target: 'Target',
    waiting: 'Waiting',
    spinBtn: 'SPIN',
    spinning: 'Spinning the wheel...',
    spinNext: 'Spin Next Turn',
    startSpin: 'Start & Spin Wheel',
    contentFilter: 'Intensity / Awkwardness Tier',
    intensityNames: { 1: 'Mild', 2: 'Playful', 3: 'Awkward', 4: 'Bold', 5: 'Wild' },
    nsfwLabel: 'Allow Mature / 18+ prompts',
    nsfwHint: 'Off by default. Turn on only if everyone agrees.',
    roundsLabel: 'Total Turns',
    timerLabel: 'Answer Timer',
    twoPlayerAlt: '2-player mode alternates Asker & Target every turn',
    pairResolved: 'Pair Locked In!',
    choosePromptBtn: 'Pick a Question',
    pickingPrompt: (name) => `${name} is choosing a question...`,
    suggestedTitle: 'Suggested Questions',
    shufflePrompts: 'Shuffle',
    customPlaceholder: 'Or write your own question...',
    askCustom: 'Ask',
    categories: {
      social: 'Social',
      embarrassing: 'Awkward',
      secrets: 'Secrets',
      habits: 'Habits',
      hypothetical: 'What If',
      bold: 'Bold',
    },
    nsfwTag: '18+',
    answerPromptTitle: 'Your Truth Question',
    secondsLeft: (s) => `${s}s left`,
    answerNotePlaceholder: 'Optional short summary (or speak out loud)...',
    submitAnswer: 'I Answered!',
    declineForfeit: 'Decline / Forfeit',
    waitingAnswer: (name) => `Waiting for ${name} to answer or accept a forfeit...`,
    forfeitTitle: 'Forfeit Verdict',
    reasonDeclined: 'Declined to answer',
    reasonTimeout: 'Ran out of time',
    severityLabel: { light: 'Light', medium: 'Medium', spicy: 'Spicy' },
    confirmForfeit: 'Penalty Completed',
    startPenaltyTimer: (sec) => `Start ${sec}s timer`,
    timerRunning: (sec) => `${sec}s remaining`,
    turnEndTitle: 'Turn Complete',
    answeredBadge: 'Answered',
    forfeitBadge: 'Forfeit',
    winnerTitle: (name) => `${name} Wins the Session!`,
    answersCount: 'Truths',
    forfeitsCount: 'Forfeits',
    historyTitle: 'Session History',
    noHistory: 'No turns completed yet.',
    spectatorBanner: 'Spectator view — watching live without affecting the wheel.',
    readCard: 'Read aloud',
    intensityBadge: (lvl) => `Level ${lvl}`,
    freshPoolLabel: (left, total) => `${left} fresh / ${total}`,
    duplicateCustomError: 'This player already got that question this round.',
  },
  es: {
    title: 'Ruleta de Verdad y Reto',
    turnLabel: (cur, total) => `Turno ${Math.min(cur + 1, total)} / ${total}`,
    asker: 'Pregunta',
    target: 'Objetivo',
    waiting: 'Esperando',
    spinBtn: 'GIRAR',
    spinning: 'Girando la ruleta...',
    spinNext: 'Girar siguiente turno',
    startSpin: 'Empezar y girar',
    contentFilter: 'Nivel de intensidad / incomodidad',
    intensityNames: { 1: 'Suave', 2: 'Ligero', 3: 'Incómodo', 4: 'Atrevido', 5: 'Intenso' },
    nsfwLabel: 'Permitir preguntas +18',
    nsfwHint: 'Desactivado por defecto. Actívalo solo con acuerdo de todos.',
    roundsLabel: 'Turnos totales',
    timerLabel: 'Tiempo de respuesta',
    twoPlayerAlt: 'En 2 jugadores los roles se alternan cada turno',
    pairResolved: '¡Pareja seleccionada!',
    choosePromptBtn: 'Elegir pregunta',
    pickingPrompt: (name) => `${name} está eligiendo una pregunta...`,
    suggestedTitle: 'Preguntas sugeridas',
    shufflePrompts: 'Mezclar',
    customPlaceholder: 'O escribe tu propia pregunta...',
    askCustom: 'Preguntar',
    categories: {
      social: 'Social',
      embarrassing: 'Incómodo',
      secrets: 'Secretos',
      habits: 'Hábitos',
      hypothetical: '¿Qué pasaría?',
      bold: 'Atrevido',
    },
    nsfwTag: '18+',
    answerPromptTitle: 'Tu pregunta de verdad',
    secondsLeft: (s) => `${s}s restantes`,
    answerNotePlaceholder: 'Resumen opcional (o responde en voz alta)...',
    submitAnswer: '¡Respondido!',
    declineForfeit: 'Rechazar / Castigo',
    waitingAnswer: (name) => `Esperando a que ${name} responda o acepte castigo...`,
    forfeitTitle: 'Veredicto de castigo',
    reasonDeclined: 'Se negó a responder',
    reasonTimeout: 'Se acabó el tiempo',
    severityLabel: { light: 'Suave', medium: 'Medio', spicy: 'Picante' },
    confirmForfeit: 'Castigo completado',
    startPenaltyTimer: (sec) => `Iniciar cronómetro (${sec}s)`,
    timerRunning: (sec) => `${sec}s restantes`,
    turnEndTitle: 'Turno completado',
    answeredBadge: 'Respondida',
    forfeitBadge: 'Castigo',
    winnerTitle: (name) => `¡${name} gana la sesión!`,
    answersCount: 'Verdades',
    forfeitsCount: 'Castigos',
    historyTitle: 'Historial',
    noHistory: 'Aún no hay turnos completados.',
    spectatorBanner: 'Vista de espectador — observando en vivo.',
    readCard: 'Leer en voz alta',
    intensityBadge: (lvl) => `Nivel ${lvl}`,
    freshPoolLabel: (left, total) => `${left} nuevas / ${total}`,
    duplicateCustomError: 'Este jugador ya recibió esa pregunta en esta ronda.',
  },
  ar: {
    title: 'عجلة الصراحة والعقاب',
    turnLabel: (cur, total) => `الدور ${Math.min(cur + 1, total)} / ${total}`,
    asker: 'السائل',
    target: 'الهدف',
    waiting: 'ينتظر',
    spinBtn: 'تدوير',
    spinning: 'جارٍ تدوير العجلة...',
    spinNext: 'تدوير للدور التالي',
    startSpin: 'بدء وتدوير العجلة',
    contentFilter: 'مستوى الجرأة والإحراج',
    intensityNames: { 1: 'خفيف', 2: 'مرح', 3: 'محرج', 4: 'جريء', 5: 'قوي جداً' },
    nsfwLabel: 'السماح بأسئلة جريئة (+18)',
    nsfwHint: 'مغلق افتراضياً. لا تفعّله إلا بموافقة الجميع.',
    roundsLabel: 'عدد الأدوار',
    timerLabel: 'وقت الإجابة',
    twoPlayerAlt: 'في وضع لاعبين يتبادل السائل والهدف تلقائياً كل دور',
    pairResolved: 'تم اختيار الثنائي!',
    choosePromptBtn: 'اختر سؤالاً',
    pickingPrompt: (name) => `${name} يختار سؤالاً...`,
    suggestedTitle: 'أسئلة مقترحة',
    shufflePrompts: 'تبديل',
    customPlaceholder: 'أو اكتب سؤالك الخاص...',
    askCustom: 'اسأل',
    categories: {
      social: 'اجتماعي',
      embarrassing: 'محرج',
      secrets: 'أسرار',
      habits: 'عادات',
      hypothetical: 'لو حدث',
      bold: 'جريء',
    },
    nsfwTag: '18+',
    answerPromptTitle: 'سؤال الصراحة',
    secondsLeft: (s) => `${s} ث`,
    answerNotePlaceholder: 'ملخص اختياري (أو أجب بصوتك)...',
    submitAnswer: 'أجبت!',
    declineForfeit: 'رفض / قبول العقاب',
    waitingAnswer: (name) => `بانتظار إجابة ${name} أو قبول العقاب...`,
    forfeitTitle: 'حكم العقاب',
    reasonDeclined: 'رفض الإجابة',
    reasonTimeout: 'انتهى الوقت',
    severityLabel: { light: 'خفيف', medium: 'متوسط', spicy: 'صعب' },
    confirmForfeit: 'تم تنفيذ العقاب',
    startPenaltyTimer: (sec) => `تشغيل مؤقت ${sec}ث`,
    timerRunning: (sec) => `متبقي ${sec}ث`,
    turnEndTitle: 'اكتمل الدور',
    answeredBadge: 'أجاب',
    forfeitBadge: 'عقاب',
    winnerTitle: (name) => `${name} فاز بالجولة!`,
    answersCount: 'صراحة',
    forfeitsCount: 'عقوبات',
    historyTitle: 'سجل الأدوار',
    noHistory: 'لا توجد أدوار مكتملة بعد.',
    spectatorBanner: 'وضع المشاهد — تتابع البث المباشر دون التأثير على اللعبة.',
    readCard: 'قراءة بصوت عالٍ',
    intensityBadge: (lvl) => `مستوى ${lvl}`,
    freshPoolLabel: (left, total) => `${left} جديدة / ${total}`,
    duplicateCustomError: 'سبق طرح هذا السؤال على هذا اللاعب في هذه الجولة.',
  },
  pl: {
    title: 'Koło Prawdy i Kary',
    turnLabel: (cur, total) => `Tura ${Math.min(cur + 1, total)} / ${total}`,
    asker: 'Pytający',
    target: 'Cel',
    waiting: 'Czeka',
    spinBtn: 'KRĘĆ',
    spinning: 'Koło się kręci...',
    spinNext: 'Zakręć na następną turę',
    startSpin: 'Start i zakręć',
    contentFilter: 'Poziom intensywności / krępacji',
    intensityNames: { 1: 'Łagodny', 2: 'Lekki', 3: 'Krępujący', 4: 'Odważny', 5: 'Ostry' },
    nsfwLabel: 'Zezwól na pytania 18+',
    nsfwHint: 'Domyślnie wyłączone. Włącz tylko za zgodą wszystkich.',
    roundsLabel: 'Liczba tur',
    timerLabel: 'Czas na odpowiedź',
    twoPlayerAlt: 'Dla 2 graczy role zmieniają się co turę',
    pairResolved: 'Para wylosowana!',
    choosePromptBtn: 'Wybierz pytanie',
    pickingPrompt: (name) => `${name} wybiera pytanie...`,
    suggestedTitle: 'Proponowane pytania',
    shufflePrompts: 'Losuj inne',
    customPlaceholder: 'Lub wpisz własne pytanie...',
    askCustom: 'Zadaj',
    categories: {
      social: 'Towarzyskie',
      embarrassing: 'Krępujące',
      secrets: 'Sekrety',
      habits: 'Nawyki',
      hypothetical: 'Co by było',
      bold: 'Odważne',
    },
    nsfwTag: '18+',
    answerPromptTitle: 'Twoje pytanie prawdy',
    secondsLeft: (s) => `${s}s`,
    answerNotePlaceholder: 'Krótka notatka (lub odpowiedz na głos)...',
    submitAnswer: 'Odpowiedziane!',
    declineForfeit: 'Odmów / Kara',
    waitingAnswer: (name) => `Oczekiwanie na odpowiedź gracza ${name}...`,
    forfeitTitle: 'Werdykt kary',
    reasonDeclined: 'Odmowa odpowiedzi',
    reasonTimeout: 'Koniec czasu',
    severityLabel: { light: 'Lekka', medium: 'Średnia', spicy: 'Ostra' },
    confirmForfeit: 'Kara wykonana',
    startPenaltyTimer: (sec) => `Start timera (${sec}s)`,
    timerRunning: (sec) => `Pozostało ${sec}s`,
    turnEndTitle: 'Tura zakończona',
    answeredBadge: 'Odpowiedź',
    forfeitBadge: 'Kara',
    winnerTitle: (name) => `${name} wygrywa sesję!`,
    answersCount: 'Prawdy',
    forfeitsCount: 'Kary',
    historyTitle: 'Historia sesji',
    noHistory: 'Brak zakończonych tur.',
    spectatorBanner: 'Tryb widza — oglądasz na żywo.',
    readCard: 'Czytaj na głos',
    intensityBadge: (lvl) => `Poziom ${lvl}`,
    freshPoolLabel: (left, total) => `${left} nowych / ${total}`,
    duplicateCustomError: 'Ten gracz już dostał to pytanie w tej rundzie.',
  },
};

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const startRad = ((startAngleDeg - 90) * Math.PI) / 180;
  const endRad = ((endAngleDeg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  const largeArc = endAngleDeg - startAngleDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

export const TruthWheelTable: React.FC<TruthWheelTableProps> = ({
  view,
  seats,
  yourSeat,
  isHost = false,
  isSpectator = false,
  isLocalPassPlay = false,
  onAction,
  onSpeak,
}) => {
  const { locale } = useLanguage();
  const copy = COPY[locale];

  const [customPrompt, setCustomPrompt] = useState('');
  const [customPromptError, setCustomPromptError] = useState<string | null>(null);
  const [answerNote, setAnswerNote] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [penaltyTimerEnd, setPenaltyTimerEnd] = useState<number | null>(null);

  const playerCount = Math.max(2, Math.min(4, seats.length || view.playerCount));
  const displaySeats = useMemo(() => seats.slice(0, playerCount), [seats, playerCount]);

  // Countdown tick for ANSWER_PHASE or active penalty timer
  useEffect(() => {
    const needsTick =
      (view.phase === 'ANSWER_PHASE' && view.answerEndsAt !== null) ||
      penaltyTimerEnd !== null;
    if (!needsTick) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [view.phase, view.answerEndsAt, penaltyTimerEnd]);

  // Reset local inputs on phase changes
  useEffect(() => {
    if (view.phase !== 'PROMPT_SELECTION') {
      setCustomPrompt('');
      setCustomPromptError(null);
    }
    if (view.phase !== 'ANSWER_PHASE') setAnswerNote('');
    if (view.phase !== 'FORFEIT_PHASE') setPenaltyTimerEnd(null);
  }, [view.phase]);

  const answerSecsLeft =
    view.phase === 'ANSWER_PHASE' && view.answerEndsAt !== null
      ? Math.max(0, Math.ceil((view.answerEndsAt - nowTick) / 1000))
      : null;

  const penaltySecsLeft =
    penaltyTimerEnd !== null ? Math.max(0, Math.ceil((penaltyTimerEnd - nowTick) / 1000)) : null;

  const canAskerAct =
    !isSpectator && (isLocalPassPlay || yourSeat === view.askerSeat);
  const canTargetAct =
    !isSpectator && (isLocalPassPlay || yourSeat === view.targetSeat);
  const canConfigure =
    !isSpectator && (isLocalPassPlay || isHost || yourSeat === 0);
  const canSpin =
    !isSpectator && (view.phase === 'LOBBY' || view.phase === 'TURN_END') && view.winnerSeat === null;

  const askerSeat = view.askerSeat !== null ? displaySeats[view.askerSeat] : null;
  const targetSeat = view.targetSeat !== null ? displaySeats[view.targetSeat] : null;
  const winnerSeat = view.winnerSeat !== null ? displaySeats[view.winnerSeat] : null;

  const wedgeAngle = 360 / playerCount;

  return (
    <div className="relative h-full min-h-0 flex flex-col gap-2 overflow-hidden">
      {/* Compact Top Status & Intensity Strip */}
      <div className="shrink-0 rounded-2xl bg-[#161B22] border border-[#262F3B] px-3 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-display font-extrabold text-sm text-[#F8FAFC] flex items-center gap-1.5 truncate">
            <Sparkles className="w-4 h-4 text-[#F472B6] shrink-0" aria-hidden="true" />
            <span className="truncate">{copy.title}</span>
          </div>
          <p className="text-[11px] text-[#94A3B8] tabular-nums truncate">
            {copy.turnLabel(view.turnIndex, view.totalTurns)} · {copy.intensityBadge(view.maxIntensity)}
            {view.allowNSFW ? ` · ${copy.nsfwTag}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          aria-expanded={showHistory}
          className="shrink-0 min-h-[34px] px-2.5 rounded-xl bg-[#11151B] border border-[#2C3746] text-[11px] font-semibold text-[#CBD5E1] hover:bg-[#1C2430] flex items-center gap-1.5"
        >
          <History className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
          <span className="tabular-nums">{view.history.length}</span>
        </button>
      </div>

      {/* Main Split: Wheel & Active Phase Card */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-2 overflow-hidden">
        {/* Wheel Column */}
        <div className="shrink-0 lg:col-span-5 rounded-2xl bg-[#161B22] border border-[#262F3B] p-2.5 sm:p-4 flex flex-row lg:flex-col items-center justify-between lg:justify-center gap-3">
          <div className="relative w-[132px] sm:w-[190px] lg:w-full lg:max-w-[260px] aspect-square shrink-0 flex items-center justify-center">
            {/* Fixed Top Pointer Needle */}
            <div
              className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 drop-shadow-lg"
              aria-hidden="true"
            >
              <svg width="32" height="30" viewBox="0 0 32 30">
                <path
                  d="M16 28 L4 5 Q16 0 28 5 Z"
                  fill="#F8FAFC"
                  stroke="#11151B"
                  strokeWidth="2.5"
                />
                <circle cx="16" cy="9" r="3.5" fill="#F472B6" />
              </svg>
            </div>

            {/* Rotating Wheel SVG */}
            <div
              className="w-full h-full rounded-full p-2 bg-[#11151B] border-2 border-[#334155] shadow-[0_14px_38px_rgba(0,0,0,0.55)]"
              aria-live="polite"
            >
              <svg
                viewBox="0 0 240 240"
                className="w-full h-full"
                style={{
                  transform: `rotate(${view.wheelAngle}deg)`,
                  transition:
                    view.phase === 'SPINNING'
                      ? `transform ${view.spinDurationMs}ms cubic-bezier(0.16, 1, 0.3, 1)`
                      : 'transform 350ms ease-out',
                }}
              >
                {displaySeats.map((s, idx) => {
                  const start = idx * wedgeAngle;
                  const end = (idx + 1) * wedgeAngle;
                  const mid = start + wedgeAngle / 2;
                  const rad = ((mid - 90) * Math.PI) / 180;
                  const tx = 120 + 70 * Math.cos(rad);
                  const ty = 120 + 70 * Math.sin(rad);
                  const isAsker = view.askerSeat === idx && view.phase !== 'LOBBY';
                  const isTarget = view.targetSeat === idx && view.phase !== 'LOBBY';
                  const fill = isTarget
                    ? '#2DC4B6'
                    : isAsker
                      ? '#E5A93B'
                      : WEDGE_COLORS[idx % WEDGE_COLORS.length];
                  const stroke = WEDGE_DARK[idx % WEDGE_DARK.length];
                  return (
                    <g key={s.id}>
                      <path
                        d={describeArc(120, 120, 114, start, end)}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth="2.5"
                      />
                      <text
                        x={tx}
                        y={ty}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#0E1217"
                        fontSize={playerCount === 2 ? '16' : '13'}
                        fontWeight="800"
                        transform={`rotate(${mid}, ${tx}, ${ty})`}
                      >
                        {s.name.length > 10 ? `${s.name.slice(0, 9)}…` : s.name}
                      </text>
                    </g>
                  );
                })}
                <circle cx="120" cy="120" r="114" fill="none" stroke="#1E293B" strokeWidth="4" />
              </svg>
            </div>

            {/* Central Spin Button */}
            <button
              type="button"
              disabled={!canSpin}
              onClick={() =>
                onAction({
                  kind: view.phase === 'LOBBY' ? 'truthwheel:start' : 'truthwheel:spin',
                })
              }
              aria-label={view.phase === 'LOBBY' ? copy.startSpin : copy.spinNext}
              className={`absolute z-10 w-20 h-20 rounded-full border-4 border-[#11151B] font-display font-extrabold text-xs tracking-wider shadow-xl flex flex-col items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E5A93B] ${
                canSpin
                  ? 'bg-gradient-to-br from-[#F472B6] to-[#E5A93B] text-[#11151B] hover:scale-105 active:scale-95 cursor-pointer'
                  : 'bg-[#1F2733] text-[#64748B] cursor-default'
              }`}
            >
              <RotateCw
                className={`w-5 h-5 mb-0.5 ${view.phase === 'SPINNING' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{copy.spinBtn}</span>
            </button>
          </div>

          <div className="flex-1 min-w-0 lg:w-full space-y-2">
            {/* Role Distinction Cards */}
            <div className="w-full grid grid-cols-2 gap-1.5">
              <div
                className={`rounded-xl border px-2.5 py-1.5 transition-colors ${
                  askerSeat && view.phase !== 'LOBBY'
                    ? 'bg-[#E5A93B]/15 border-[#E5A93B]'
                    : 'bg-[#11151B] border-[#262F3B]'
                }`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wide text-[#F4C462]">
                  {copy.asker}
                </div>
                <div className="text-xs font-bold text-[#F8FAFC] truncate">
                  {askerSeat && view.phase !== 'LOBBY' ? askerSeat.name : '—'}
                </div>
              </div>

              <div
                className={`rounded-xl border px-2.5 py-1.5 transition-colors ${
                  targetSeat && view.phase !== 'LOBBY'
                    ? 'bg-[#2DC4B6]/15 border-[#2DC4B6]'
                    : 'bg-[#11151B] border-[#262F3B]'
                }`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wide text-[#6CE8DB]">
                  {copy.target}
                </div>
                <div className="text-xs font-bold text-[#F8FAFC] truncate">
                  {targetSeat && view.phase !== 'LOBBY' ? targetSeat.name : '—'}
                </div>
              </div>
            </div>

            {/* Compact Scoreboard */}
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-1">
              {displaySeats.map((s, idx) => (
                <div
                  key={s.id}
                  className="rounded-lg bg-[#11151B] border border-[#222B36] px-2 py-1 flex items-center justify-between text-[11px] gap-1"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: WEDGE_COLORS[idx % WEDGE_COLORS.length] }}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-[#F1F5F9] truncate">{s.name}</span>
                    {view.winnerSeat === idx && (
                      <Crown className="w-3 h-3 text-[#E5A93B] shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  <span className="tabular-nums text-[10px] text-[#6CE8DB] shrink-0">
                    {view.answersGiven[idx] ?? 0}/{view.forfeitsTaken[idx] ?? 0}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Phase Interaction Column */}
        <div className="flex-1 min-h-0 lg:col-span-7 rounded-2xl bg-[#161B22] border border-[#262F3B] p-3 sm:p-4 flex flex-col justify-between overflow-y-auto">
          {/* WINNER BANNER */}
          {view.winnerSeat !== null && winnerSeat && (
            <div className="rounded-2xl bg-gradient-to-br from-[#E5A93B]/20 to-[#F472B6]/15 border border-[#E5A93B]/60 p-6 text-center space-y-3 my-auto">
              <Crown className="w-12 h-12 text-[#E5A93B] mx-auto" aria-hidden="true" />
              <h3 className="font-display font-extrabold text-2xl text-[#F8FAFC]">
                {copy.winnerTitle(winnerSeat.name)}
              </h3>
              <p className="text-sm text-[#CBD5E1]">
                {copy.answersCount}: {view.answersGiven[view.winnerSeat] ?? 0} ·{' '}
                {copy.forfeitsCount}: {view.forfeitsTaken[view.winnerSeat] ?? 0}
              </p>
            </div>
          )}

          {/* PHASE: LOBBY */}
          {view.winnerSeat === null && view.phase === 'LOBBY' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2 mb-2.5">
                  <Flame className="w-4 h-4 text-[#F472B6]" aria-hidden="true" />
                  <span>{copy.contentFilter}</span>
                </h3>
                <div className="grid grid-cols-5 gap-1.5">
                  {([1, 2, 3, 4, 5] as TruthWheelIntensity[]).map((lvl) => {
                    const active = view.maxIntensity === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        disabled={!canConfigure}
                        aria-pressed={active}
                        onClick={() =>
                          onAction({ kind: 'truthwheel:configure', maxIntensity: lvl })
                        }
                        className={`min-h-[52px] rounded-xl border p-1.5 flex flex-col items-center justify-center transition-colors ${
                          active
                            ? 'bg-[#F472B6]/20 border-[#F472B6] text-[#F8FAFC]'
                            : 'bg-[#11151B] border-[#262F3B] text-[#94A3B8] hover:border-[#475569]'
                        }`}
                      >
                        <span className="font-display font-extrabold text-sm tabular-nums">{lvl}</span>
                        <span className="text-[10px] truncate max-w-full">
                          {copy.intensityNames[lvl]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Opt-in Mature / NSFW toggle */}
              <div className="rounded-xl bg-[#11151B] border border-[#262F3B] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#F1F5F9] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                    <span>{copy.nsfwLabel}</span>
                  </div>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">{copy.nsfwHint}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  disabled={!canConfigure}
                  aria-checked={view.allowNSFW}
                  onClick={() =>
                    onAction({ kind: 'truthwheel:configure', allowNSFW: !view.allowNSFW })
                  }
                  className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
                    view.allowNSFW ? 'bg-[#F472B6]' : 'bg-[#334155]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      view.allowNSFW ? 'translate-x-5 rtl:-translate-x-5' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Turns & Timer Config */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#CBD5E1] mb-1.5">{copy.roundsLabel}</div>
                  <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#11151B] border border-[#222B36]">
                    {[4, 6, 8, 12].map((t) => (
                      <button
                        key={t}
                        type="button"
                        disabled={!canConfigure}
                        aria-pressed={view.totalTurns === t}
                        onClick={() => onAction({ kind: 'truthwheel:configure', totalTurns: t })}
                        className={`min-h-[36px] rounded-lg text-xs font-bold tabular-nums ${
                          view.totalTurns === t
                            ? 'bg-[#262F3B] text-[#F8FAFC]'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#CBD5E1] mb-1.5">{copy.timerLabel}</div>
                  <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#11151B] border border-[#222B36]">
                    {[20, 35, 50, 75].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        disabled={!canConfigure}
                        aria-pressed={view.answerTimeSec === sec}
                        onClick={() => onAction({ kind: 'truthwheel:configure', answerTimeSec: sec })}
                        className={`min-h-[36px] rounded-lg text-xs font-bold tabular-nums ${
                          view.answerTimeSec === sec
                            ? 'bg-[#262F3B] text-[#F8FAFC]'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {!isSpectator && (
                <button
                  type="button"
                  onClick={() => onAction({ kind: 'truthwheel:start' })}
                  className="w-full min-h-[50px] rounded-xl bg-gradient-to-r from-[#F472B6] to-[#E5A93B] text-[#11151B] font-display font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition-all"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>{copy.startSpin}</span>
                </button>
              )}
            </div>
          )}

          {/* PHASE: SPINNING */}
          {view.winnerSeat === null && view.phase === 'SPINNING' && (
            <div className="my-auto text-center space-y-3 py-10" role="status">
              <RotateCw className="w-12 h-12 text-[#F472B6] mx-auto animate-spin" aria-hidden="true" />
              <p className="font-display font-extrabold text-xl text-[#F8FAFC]">{copy.spinning}</p>
            </div>
          )}

          {/* PHASE: PAIR_RESOLVED */}
          {view.winnerSeat === null && view.phase === 'PAIR_RESOLVED' && askerSeat && targetSeat && (
            <div className="my-auto space-y-5 text-center py-4">
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F472B6]/15 border border-[#F472B6]/40 px-3 py-1 text-xs font-bold text-[#FBCFE8]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.pairResolved}</span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="rounded-xl bg-[#E5A93B]/20 border border-[#E5A93B] px-5 py-3 min-w-[120px]">
                  <div className="text-[11px] font-bold uppercase text-[#F4C462]">{copy.asker}</div>
                  <div className="text-lg font-display font-extrabold text-[#F8FAFC]">{askerSeat.name}</div>
                </div>
                <ArrowRight className="w-6 h-6 text-[#94A3B8] rtl:rotate-180" aria-hidden="true" />
                <div className="rounded-xl bg-[#2DC4B6]/20 border border-[#2DC4B6] px-5 py-3 min-w-[120px]">
                  <div className="text-[11px] font-bold uppercase text-[#6CE8DB]">{copy.target}</div>
                  <div className="text-lg font-display font-extrabold text-[#F8FAFC]">{targetSeat.name}</div>
                </div>
              </div>

              {(canAskerAct || (!isSpectator && isHost)) && (
                <button
                  type="button"
                  onClick={() => onAction({ kind: 'truthwheel:openPrompts' })}
                  className="w-full sm:w-auto min-h-[48px] px-8 rounded-xl bg-[#E5A93B] text-[#11151B] font-display font-extrabold text-sm hover:brightness-110 transition-all"
                >
                  {copy.choosePromptBtn}
                </button>
              )}
            </div>
          )}

          {/* PHASE: PROMPT_SELECTION */}
          {view.winnerSeat === null && view.phase === 'PROMPT_SELECTION' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#F4C462] flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <MessageSquare className="w-4 h-4" aria-hidden="true" />
                      <span>{copy.suggestedTitle}</span>
                    </span>
                    <span className="text-[11px] font-semibold text-[#94A3B8] tabular-nums">
                      {copy.freshPoolLabel(view.availablePromptsForTarget, view.totalEligiblePrompts)}
                    </span>
                  </h3>
                  {!canAskerAct && askerSeat && (
                    <p className="text-xs text-[#94A3B8] mt-0.5">{copy.pickingPrompt(askerSeat.name)}</p>
                  )}
                </div>
                {canAskerAct && (
                  <button
                    type="button"
                    onClick={() => onAction({ kind: 'truthwheel:refreshPrompts' })}
                    className="min-h-[36px] px-3 rounded-lg bg-[#11151B] border border-[#2C3746] text-xs font-semibold text-[#6CE8DB] hover:bg-[#1C2430] flex items-center gap-1.5 shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copy.shufflePrompts}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2">
                {view.suggestedPrompts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!canAskerAct}
                    onClick={() => onAction({ kind: 'truthwheel:selectPrompt', questionId: p.id })}
                    className={`w-full text-start rounded-xl border p-3.5 transition-all ${
                      canAskerAct
                        ? 'bg-[#11151B] border-[#2C3746] hover:border-[#E5A93B] hover:bg-[#1B222D] cursor-pointer'
                        : 'bg-[#11151B]/70 border-[#222B36] opacity-85 cursor-default'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 text-[11px] font-bold">
                        <span className="text-[#F4C462]">
                          {copy.categories[p.category] || p.category}
                        </span>
                        {p.isNSFW && (
                          <span className="px-1.5 py-0.5 rounded bg-[#DC2626]/25 text-[#FCA5A5] border border-[#DC2626]/40">
                            {copy.nsfwTag}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5" aria-label={copy.intensityBadge(p.awkwardnessLevel)}>
                        {[1, 2, 3, 4, 5].map((dot) => (
                          <span
                            key={dot}
                            className={`w-1.5 h-1.5 rounded-full ${
                              dot <= p.awkwardnessLevel ? 'bg-[#F472B6]' : 'bg-[#334155]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#F8FAFC] leading-relaxed">{p.text}</p>
                  </button>
                ))}
              </div>

              {canAskerAct && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = customPrompt.trim();
                    if (trimmed.length < 4) return;
                    const norm = normalizeTruthPrompt(trimmed);
                    const duplicateCustom = (view.targetUsedCustomPrompts || []).includes(norm);
                    const duplicateHistory = view.history.some(
                      (item) =>
                        item.targetSeat === view.targetSeat &&
                        normalizeTruthPrompt(item.promptText) === norm
                    );
                    if (duplicateCustom || duplicateHistory) {
                      setCustomPromptError(copy.duplicateCustomError);
                      return;
                    }
                    setCustomPromptError(null);
                    onAction({ kind: 'truthwheel:customPrompt', text: trimmed });
                    setCustomPrompt('');
                  }}
                  className="space-y-1.5 pt-1"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={180}
                      value={customPrompt}
                      onChange={(e) => {
                        setCustomPrompt(e.target.value);
                        if (customPromptError) setCustomPromptError(null);
                      }}
                      placeholder={copy.customPlaceholder}
                      aria-invalid={Boolean(customPromptError)}
                      className="flex-1 min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60"
                    />
                    <button
                      type="submit"
                      disabled={customPrompt.trim().length < 4}
                      className="min-h-[44px] px-4 rounded-xl bg-[#E5A93B] text-[#11151B] font-bold text-xs flex items-center gap-1.5 disabled:opacity-45"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.askCustom}</span>
                    </button>
                  </div>
                  {customPromptError && (
                    <p role="alert" className="text-xs font-semibold text-[#FCA5A5] px-1">
                      {customPromptError}
                    </p>
                  )}
                </form>
              )}
            </div>
          )}

          {/* PHASE: ANSWER_PHASE */}
          {view.winnerSeat === null && view.phase === 'ANSWER_PHASE' && view.activePrompt && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-[#6CE8DB]">
                  {copy.answerPromptTitle}
                </span>
                <div className="flex items-center gap-2">
                  {onSpeak && (
                    <button
                      type="button"
                      onClick={() => onSpeak(view.activePrompt!.text, true)}
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#11151B] border border-[#2C3746] text-xs font-semibold text-[#6CE8DB] flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.readCard}</span>
                    </button>
                  )}
                  {answerSecsLeft !== null && (
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold tabular-nums flex items-center gap-1 ${
                        answerSecsLeft <= 8
                          ? 'bg-[#DC2626]/25 text-[#FCA5A5] border border-[#DC2626]/50'
                          : 'bg-[#11151B] text-[#F1F5F9] border border-[#2C3746]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.secondsLeft(answerSecsLeft)}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-[#11151B] border-2 border-[#2DC4B6]/60 p-5">
                <p className="text-lg sm:text-xl font-display font-bold text-[#F8FAFC] leading-relaxed">
                  {view.activePrompt.text}
                </p>
              </div>

              {canTargetAct ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    maxLength={220}
                    value={answerNote}
                    onChange={(e) => setAnswerNote(e.target.value)}
                    placeholder={copy.answerNotePlaceholder}
                    className="w-full min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2DC4B6]/60"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        onAction({
                          kind: 'truthwheel:submitAnswer',
                          note: answerNote.trim() || undefined,
                        })
                      }
                      className="min-h-[48px] rounded-xl bg-[#2DC4B6] text-[#0E1217] font-display font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>{copy.submitAnswer}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAction({ kind: 'truthwheel:decline' })}
                      className="min-h-[48px] rounded-xl bg-[#DC2626]/20 border border-[#DC2626]/60 text-[#FCA5A5] font-display font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-[#DC2626]/30"
                    >
                      <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                      <span>{copy.declineForfeit}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#94A3B8] text-center py-2">
                  {targetSeat ? copy.waitingAnswer(targetSeat.name) : ''}
                </p>
              )}
            </div>
          )}

          {/* PHASE: FORFEIT_PHASE */}
          {view.winnerSeat === null && view.phase === 'FORFEIT_PHASE' && view.activePenalty && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wide text-[#FCA5A5] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  <span>{copy.forfeitTitle}</span>
                </span>
                <span className="text-xs font-bold text-[#FDBA74]">
                  {view.forfeitReason === 'timeout' ? copy.reasonTimeout : copy.reasonDeclined}
                </span>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-[#7F1D1D]/45 to-[#1F1215] border-2 border-[#DC2626]/65 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#DC2626]/30 text-[#FEE2E2] text-[11px] font-bold uppercase">
                    {copy.severityLabel[view.activePenalty.severity] || view.activePenalty.severity}
                  </span>
                  {onSpeak && (
                    <button
                      type="button"
                      onClick={() => onSpeak(view.activePenalty!.text, true)}
                      className="text-xs font-semibold text-[#FECACA] hover:underline flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.readCard}</span>
                    </button>
                  )}
                </div>
                <p className="text-lg sm:text-xl font-display font-bold text-[#FFF1F2] leading-relaxed">
                  {view.activePenalty.text}
                </p>
                {view.activePenalty.durationSec && (
                  <button
                    type="button"
                    onClick={() =>
                      setPenaltyTimerEnd(Date.now() + view.activePenalty!.durationSec! * 1000)
                    }
                    className="min-h-[38px] px-3.5 rounded-lg bg-black/35 border border-white/20 text-xs font-bold text-[#FECACA] flex items-center gap-1.5 tabular-nums"
                  >
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {penaltySecsLeft !== null && penaltySecsLeft > 0
                        ? copy.timerRunning(penaltySecsLeft)
                        : copy.startPenaltyTimer(view.activePenalty.durationSec)}
                    </span>
                  </button>
                )}
              </div>

              {!isSpectator && (canTargetAct || canAskerAct || isHost) && (
                <button
                  type="button"
                  onClick={() => onAction({ kind: 'truthwheel:completeForfeit' })}
                  className="w-full min-h-[48px] rounded-xl bg-[#E5A93B] text-[#11151B] font-display font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{copy.confirmForfeit}</span>
                </button>
              )}
            </div>
          )}

          {/* PHASE: TURN_END */}
          {view.winnerSeat === null && view.phase === 'TURN_END' && (
            <div className="my-auto text-center space-y-4 py-6">
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#262F3B] px-3.5 py-1.5 text-xs font-bold text-[#F1F5F9]">
                <CheckCircle2 className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
                <span>{copy.turnEndTitle}</span>
              </div>
              {view.lastAnswerNote && (
                <p className="text-sm italic text-[#CBD5E1] max-w-md mx-auto">
                  “{view.lastAnswerNote}”
                </p>
              )}
              {!isSpectator && (
                <div>
                  <button
                    type="button"
                    onClick={() => onAction({ kind: 'truthwheel:nextTurn' })}
                    className="min-h-[48px] px-8 rounded-xl bg-gradient-to-r from-[#F472B6] to-[#E5A93B] text-[#11151B] font-display font-extrabold text-sm hover:brightness-110 transition-all inline-flex items-center gap-2"
                  >
                    <RotateCw className="w-4 h-4" aria-hidden="true" />
                    <span>{copy.spinNext}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-[#222B36] text-xs text-[#94A3B8]" role="status">
            {view.lastAction}
          </div>
        </div>
      </div>

      {/* Collapsible History Overlay */}
      {showHistory && (
        <div className="absolute inset-2 z-20 flex flex-col rounded-2xl bg-[#10161E]/96 backdrop-blur border border-[#2C3746] p-3.5 shadow-2xl">
          <div className="shrink-0 flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-[#F1F5F9]">{copy.historyTitle}</h3>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-xs font-semibold text-[#94A3B8] hover:text-white px-2 py-1"
            >
              ✕
            </button>
          </div>
          {view.history.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4 text-center">{copy.noHistory}</p>
          ) : (
            <ul className="flex-1 min-h-0 space-y-2 overflow-y-auto pr-1">
              {view.history.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl bg-[#161B22] border border-[#222B36] p-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#F1F5F9]">
                      #{item.turn} · {item.askerName} → {item.targetName}
                    </span>
                    <span
                      className={`font-bold ${
                        item.outcome === 'answered' ? 'text-[#6CE8DB]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      {item.outcome === 'answered' ? copy.answeredBadge : copy.forfeitBadge}
                    </span>
                  </div>
                  <p className="text-[#CBD5E1]">{item.promptText}</p>
                  {item.penaltyText && (
                    <p className="text-[#FCA5A5] text-[11px]">{item.penaltyText}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
