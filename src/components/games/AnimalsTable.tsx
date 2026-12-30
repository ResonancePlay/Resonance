import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  HelpCircle,
  History,
  Lock,
  Search,
  Send,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { AppLocale } from '../../i18n/translations';
import {
  ANIMAL_CATALOG,
  ANIMALS_MAX_QUESTIONS,
  isQuestionAlreadyAsked,
  TRAIT_QUESTIONS,
} from '../../shared/games/animals';
import type { AnimalsViewState, RoomSeat } from '../../shared/protocol';

interface AnimalsTableProps {
  view: AnimalsViewState;
  seats: RoomSeat[];
  yourSeat: number;
  isLocalPassPlay?: boolean;
  onSelectAnimal: (animal: string, animalId?: string) => void;
  onAskQuestion: (question: string) => void;
  onAnswer: (answer: 'yes' | 'no') => void;
  onGuess: (guess: string) => void;
  onReadBoard?: (summary: string) => void;
}

const EMERALD_BG = '/src/assets/images/table_animals_emerald_1798367246685.jpg';

const QUICK_STARTER_TRAITS = [
  'mammal',
  'pet',
  'wild',
  'water',
  'fly',
  'legs4',
  'big',
  'carnivore',
] as const;

interface TableStrings {
  playerA: string;
  playerB: string;
  secretKeeper: string;
  guesser: string;
  questionsLabel: (n: number) => string;
  guessesLabel: (n: number) => string;
  read: string;
  pickTitle: string;
  pickSubtitle: string;
  searchPlaceholder: string;
  customPlaceholder: string;
  lockBtn: string;
  waitingSetup: (name: string) => string;
  yourSecret: string;
  showSecret: string;
  hideSecret: string;
  askTitle: string;
  askPlaceholder: string;
  askBtn: string;
  quickQuestions: string;
  guessTitle: string;
  guessPlaceholder: string;
  guessBtn: string;
  waitingQuestion: (name: string) => string;
  answerPrompt: (name: string) => string;
  yes: string;
  no: string;
  waitingAnswer: (name: string) => string;
  historyTitle: string;
  emptyHistory: string;
  wrongTag: string;
  correctTag: string;
  guessedLabel: (name: string, guess: string) => string;
  askedLabel: (name: string, q: string) => string;
  waitingAnswerBadge: string;
  winnerBanner: (winner: string, animal: string, qs: number) => string;
  youWonBanner: (animal: string, qs: number) => string;
  youLostOutOfQuestions: (animal: string) => string;
  guesserLostOutOfQuestions: (guesser: string, keeper: string, animal: string) => string;
  duplicateQuestionError: string;
  askedTag: string;
  finalGuessTitle: string;
  finalGuessHint: string;
  passTitle: (name: string) => string;
  passHint: string;
  readyBtn: string;
  categories: {
    all: string;
    pet: string;
    farm: string;
    wild: string;
    water: string;
    sky: string;
  };
}

const STRINGS: Record<AppLocale, TableStrings> = {
  en: {
    playerA: 'Player A',
    playerB: 'Player B',
    secretKeeper: 'Secret Keeper',
    guesser: 'Guesser',
    questionsLabel: (n) => `Questions: ${n} / ${ANIMALS_MAX_QUESTIONS}`,
    guessesLabel: (n) => `Wrong guesses: ${n}`,
    read: 'Read',
    pickTitle: 'Secretly choose one animal',
    pickSubtitle: 'Pick from the list or type any animal name. Only you can see it.',
    searchPlaceholder: 'Filter animals...',
    customPlaceholder: 'Or type any animal (e.g., Cat)',
    lockBtn: 'Lock Secret',
    waitingSetup: (n) => `Waiting for ${n} to secretly select an animal...`,
    yourSecret: 'Your secret animal',
    showSecret: 'Show',
    hideSecret: 'Hide',
    askTitle: 'Ask a yes-or-no question',
    askPlaceholder: 'e.g., Does it have 4 legs?',
    askBtn: 'Ask',
    quickQuestions: 'Quick questions',
    guessTitle: 'Ready to guess the animal?',
    guessPlaceholder: 'Enter animal name (e.g., cat)',
    guessBtn: 'Guess',
    waitingQuestion: (n) => `Waiting for ${n} to ask a question or guess...`,
    answerPrompt: (n) => `${n} asks:`,
    yes: 'Yes',
    no: 'No',
    waitingAnswer: (n) => `Waiting for ${n} to answer Yes or No...`,
    historyTitle: 'Questions & Guesses',
    emptyHistory: 'No questions asked yet. Player B asks the first yes-or-no question!',
    wrongTag: 'Not it',
    correctTag: 'Correct!',
    guessedLabel: (n, g) => `${n} guessed "${g}"`,
    askedLabel: (n, q) => `${n}: ${q}`,
    waitingAnswerBadge: 'Pending',
    winnerBanner: (w, a, qs) => `${w} wins! The animal was ${a} (${qs} questions).`,
    youWonBanner: (a, qs) => `You win! You guessed ${a} in ${qs} questions.`,
    youLostOutOfQuestions: (a) => `You lose! Out of ${ANIMALS_MAX_QUESTIONS} questions. The animal was ${a}.`,
    guesserLostOutOfQuestions: (g, k, a) => `${g} ran out of ${ANIMALS_MAX_QUESTIONS} questions and lost! ${k} wins — the animal was ${a}.`,
    duplicateQuestionError: 'You already asked that question in this round.',
    askedTag: 'Asked',
    finalGuessTitle: 'No questions left!',
    finalGuessHint: `You used all ${ANIMALS_MAX_QUESTIONS} questions. Make your final guess — a wrong guess loses the round.`,
    passTitle: (n) => `Pass the device to ${n}`,
    passHint: 'Keep the secret animal hidden while handing over the screen.',
    readyBtn: 'I am ready',
    categories: { all: 'All', pet: 'Pets', farm: 'Farm', wild: 'Wild', water: 'Water', sky: 'Sky' },
  },
  ar: {
    playerA: 'اللاعب أ',
    playerB: 'اللاعب ب',
    secretKeeper: 'صاحب السر',
    guesser: 'المخمّن',
    questionsLabel: (n) => `الأسئلة: ${n} / ${ANIMALS_MAX_QUESTIONS}`,
    guessesLabel: (n) => `محاولات خاطئة: ${n}`,
    read: 'اقرأ',
    pickTitle: 'اختر حيواناً سرياً',
    pickSubtitle: 'اختر من القائمة أو اكتب أي حيوان. لن يراه خصمك.',
    searchPlaceholder: 'ابحث عن حيوان...',
    customPlaceholder: 'أو اكتب اسم أي حيوان (مثل: قطة)',
    lockBtn: 'حفظ السر',
    waitingSetup: (n) => `بانتظار ${n} لاختيار حيوان سري...`,
    yourSecret: 'الحيوان السري الخاص بك',
    showSecret: 'إظهار',
    hideSecret: 'إخفاء',
    askTitle: 'اطرح سؤالاً إجابته نعم أو لا',
    askPlaceholder: 'مثال: هل لديه 4 أرجل؟',
    askBtn: 'اسأل',
    quickQuestions: 'أسئلة سريعة',
    guessTitle: 'هل تعرف الحيوان؟ خمّنه الآن',
    guessPlaceholder: 'اكتب اسم الحيوان (مثل: قطة)',
    guessBtn: 'تخمين',
    waitingQuestion: (n) => `بانتظار ${n} لطرح سؤال أو التخمين...`,
    answerPrompt: (n) => `سؤال ${n}:`,
    yes: 'نعم',
    no: 'لا',
    waitingAnswer: (n) => `بانتظار إجابة ${n} بنعم أو لا...`,
    historyTitle: 'الأسئلة والتخمينات',
    emptyHistory: 'لا توجد أسئلة بعد. يطرح اللاعب ب أول سؤال بنعم أو لا!',
    wrongTag: 'خطأ',
    correctTag: 'صحيح!',
    guessedLabel: (n, g) => `خمّن ${n}: "${g}"`,
    askedLabel: (n, q) => `${n}: ${q}`,
    waitingAnswerBadge: 'بالانتظار',
    winnerBanner: (w, a, qs) => `فاز ${w}! الحيوان هو ${a} (${qs} أسئلة).`,
    youWonBanner: (a, qs) => `فزت! لقد عرفت الحيوان ${a} في ${qs} أسئلة.`,
    youLostOutOfQuestions: (a) => `خسرت! انتهت الـ ${ANIMALS_MAX_QUESTIONS} سؤالاً. الحيوان كان ${a}.`,
    guesserLostOutOfQuestions: (g, k, a) => `انتهت أسئلة ${g} الـ ${ANIMALS_MAX_QUESTIONS} وخسر! فاز ${k} — الحيوان كان ${a}.`,
    duplicateQuestionError: 'لقد طرحت هذا السؤال بالفعل في هذه الجولة.',
    askedTag: 'مطروح',
    finalGuessTitle: 'انتهت الأسئلة!',
    finalGuessHint: `لقد استخدمت جميع الـ ${ANIMALS_MAX_QUESTIONS} سؤالاً. قدّم تخمينك الأخير — التخمين الخاطئ يعني الخسارة.`,
    passTitle: (n) => `مرر الجهاز إلى ${n}`,
    passHint: 'حافظ على سرية الحيوان أثناء تمرير الشاشة.',
    readyBtn: 'أنا جاهز',
    categories: { all: 'الكل', pet: 'أليفة', farm: 'مزرعة', wild: 'برية', water: 'مائية', sky: 'طيور' },
  },
  pl: {
    playerA: 'Gracz A',
    playerB: 'Gracz B',
    secretKeeper: 'Strażnik sekretu',
    guesser: 'Zgadujący',
    questionsLabel: (n) => `Pytania: ${n} / ${ANIMALS_MAX_QUESTIONS}`,
    guessesLabel: (n) => `Błędne strzały: ${n}`,
    read: 'Czytaj',
    pickTitle: 'Potajemnie wybierz zwierzę',
    pickSubtitle: 'Wybierz z listy lub wpisz dowolną nazwę. Zobaczysz ją tylko Ty.',
    searchPlaceholder: 'Szukaj zwierząt...',
    customPlaceholder: 'Lub wpisz zwierzę (np. kot)',
    lockBtn: 'Zapisz sekret',
    waitingSetup: (n) => `Oczekiwanie, aż ${n} wybierze sekretne zwierzę...`,
    yourSecret: 'Twoje sekretne zwierzę',
    showSecret: 'Pokaż',
    hideSecret: 'Ukryj',
    askTitle: 'Zadaj pytanie tak/nie',
    askPlaceholder: 'np. Czy ma 4 nogi?',
    askBtn: 'Zapytaj',
    quickQuestions: 'Szybkie pytania',
    guessTitle: 'Gotowy, by zgadnąć zwierzę?',
    guessPlaceholder: 'Wpisz nazwę zwierzęcia (np. kot)',
    guessBtn: 'Zgaduję',
    waitingQuestion: (n) => `Oczekiwanie, aż ${n} zada pytanie lub zgadnie...`,
    answerPrompt: (n) => `${n} pyta:`,
    yes: 'Tak',
    no: 'Nie',
    waitingAnswer: (n) => `Oczekiwanie na odpowiedź Tak/Nie od ${n}...`,
    historyTitle: 'Pytania i próby',
    emptyHistory: 'Brak pytań. Gracz B zadaje pierwsze pytanie tak lub nie!',
    wrongTag: 'Nie to',
    correctTag: 'Trafione!',
    guessedLabel: (n, g) => `${n} zgaduje: „${g}”`,
    askedLabel: (n, q) => `${n}: ${q}`,
    waitingAnswerBadge: 'Oczekuje',
    winnerBanner: (w, a, qs) => `Wygrywa ${w}! Zwierzę to ${a} (${qs} pytań).`,
    youWonBanner: (a, qs) => `Wygrywasz! Odgadłeś ${a} po ${qs} pytaniach.`,
    youLostOutOfQuestions: (a) => `Przegrywasz! Limit ${ANIMALS_MAX_QUESTIONS} pytań wyczerpany. Zwierzę to ${a}.`,
    guesserLostOutOfQuestions: (g, k, a) => `${g} wykorzystał ${ANIMALS_MAX_QUESTIONS} pytań i przegrał! Wygrywa ${k} — zwierzę to ${a}.`,
    duplicateQuestionError: 'To pytanie zostało już zadane w tej rundzie.',
    askedTag: 'Zadane',
    finalGuessTitle: 'Brak pytań!',
    finalGuessHint: `Wykorzystałeś wszystkie ${ANIMALS_MAX_QUESTIONS} pytań. Zgadnij teraz — błędna odpowiedź kończy rundę przegraną.`,
    passTitle: (n) => `Przekaż urządzenie: ${n}`,
    passHint: 'Ukryj sekretne zwierzę przed przekazaniem ekranu.',
    readyBtn: 'Jestem gotowy',
    categories: { all: 'Wszystkie', pet: 'Domowe', farm: 'Farma', wild: 'Dzikie', water: 'Wodne', sky: 'Ptaki' },
  },
  es: {
    playerA: 'Jugador A',
    playerB: 'Jugador B',
    secretKeeper: 'Guardián del secreto',
    guesser: 'Adivinador',
    questionsLabel: (n) => `Preguntas: ${n} / ${ANIMALS_MAX_QUESTIONS}`,
    guessesLabel: (n) => `Fallos: ${n}`,
    read: 'Leer',
    pickTitle: 'Elige un animal en secreto',
    pickSubtitle: 'Escoge de la lista o escribe cualquier animal. Solo tú podrás verlo.',
    searchPlaceholder: 'Filtrar animales...',
    customPlaceholder: 'O escribe cualquier animal (ej. Gato)',
    lockBtn: 'Guardar secreto',
    waitingSetup: (n) => `Esperando a que ${n} elija un animal secreto...`,
    yourSecret: 'Tu animal secreto',
    showSecret: 'Mostrar',
    hideSecret: 'Ocultar',
    askTitle: 'Haz una pregunta de sí o no',
    askPlaceholder: 'ej. ¿Tiene 4 patas?',
    askBtn: 'Preguntar',
    quickQuestions: 'Preguntas rápidas',
    guessTitle: '¿Listo para adivinar el animal?',
    guessPlaceholder: 'Escribe el animal (ej. gato)',
    guessBtn: 'Adivinar',
    waitingQuestion: (n) => `Esperando a que ${n} pregunte o adivine...`,
    answerPrompt: (n) => `${n} pregunta:`,
    yes: 'Sí',
    no: 'No',
    waitingAnswer: (n) => `Esperando a que ${n} responda Sí o No...`,
    historyTitle: 'Preguntas e intentos',
    emptyHistory: 'Aún no hay preguntas. ¡El Jugador B hace la primera pregunta de sí o no!',
    wrongTag: 'No es',
    correctTag: '¡Correcto!',
    guessedLabel: (n, g) => `${n} adivinó «${g}»`,
    askedLabel: (n, q) => `${n}: ${q}`,
    waitingAnswerBadge: 'Pendiente',
    winnerBanner: (w, a, qs) => `¡Gana ${w}! El animal era ${a} (${qs} preguntas).`,
    youWonBanner: (a, qs) => `¡Ganaste! Adivinaste ${a} en ${qs} preguntas.`,
    youLostOutOfQuestions: (a) => `¡Perdiste! Se acabaron las ${ANIMALS_MAX_QUESTIONS} preguntas. El animal era ${a}.`,
    guesserLostOutOfQuestions: (g, k, a) => `¡${g} agotó las ${ANIMALS_MAX_QUESTIONS} preguntas y perdió! Gana ${k} — el animal era ${a}.`,
    duplicateQuestionError: 'Ya hiciste esa pregunta en esta ronda.',
    askedTag: 'Hecha',
    finalGuessTitle: '¡Sin preguntas!',
    finalGuessHint: `Usaste las ${ANIMALS_MAX_QUESTIONS} preguntas. Haz tu intento final: si fallas, pierdes la ronda.`,
    passTitle: (n) => `Pasa el dispositivo a ${n}`,
    passHint: 'Mantén oculto el animal secreto mientras pasas la pantalla.',
    readyBtn: 'Estoy listo',
    categories: { all: 'Todos', pet: 'Mascotas', farm: 'Granja', wild: 'Salvajes', water: 'Agua', sky: 'Aves' },
  },
};

export const AnimalsTable: React.FC<AnimalsTableProps> = ({
  view,
  seats,
  yourSeat,
  isLocalPassPlay = false,
  onSelectAnimal,
  onAskQuestion,
  onAnswer,
  onGuess,
  onReadBoard,
}) => {
  const { locale } = useLanguage();
  const s = STRINGS[locale];

  const [filter, setFilter] = useState('');
  const [category, setCategory] = useState<'all' | 'pet' | 'farm' | 'wild' | 'water' | 'sky'>('all');
  const [customAnimal, setCustomAnimal] = useState('');
  const [questionDraft, setQuestionDraft] = useState('');
  const [guessDraft, setGuessDraft] = useState('');
  const [secretVisible, setSecretVisible] = useState(!isLocalPassPlay);
  const [confirmedTurnKey, setConfirmedTurnKey] = useState<string>('');
  const [showHistory, setShowHistory] = useState(false);
  const [duplicateError, setDuplicateError] = useState(false);
  const outOfQuestions = view.questionsAsked >= ANIMALS_MAX_QUESTIONS;
  const remainingQuestions = Math.max(0, ANIMALS_MAX_QUESTIONS - view.questionsAsked);

  // In local pass-and-play, the active device user controls whoever's turn it is
  const actingSeat = isLocalPassPlay ? view.turnSeat : yourSeat;
  const isSelector = actingSeat === view.selectorSeat;
  const isGuesser = actingSeat === view.guesserSeat;
  const selectorName = seats[view.selectorSeat]?.name || s.playerA;
  const guesserName = seats[view.guesserSeat]?.name || s.playerB;

  const turnKey = `${view.phase}:${view.turnSeat}:${view.questionsAsked}`;
  const showPassCurtain =
    isLocalPassPlay &&
    view.phase !== 'finished' &&
    !(view.phase === 'setup' && view.questionsAsked === 0) &&
    confirmedTurnKey !== turnKey;

  const filteredAnimals = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return ANIMAL_CATALOG.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (!q) return true;
      return (
        a.names.en.toLowerCase().includes(q) ||
        a.names.ar.toLowerCase().includes(q) ||
        a.names.pl.toLowerCase().includes(q) ||
        a.names.es.toLowerCase().includes(q)
      );
    });
  }, [category, filter]);

  const starterQuestions = useMemo(() => {
    return QUICK_STARTER_TRAITS.map((trait) =>
      TRAIT_QUESTIONS.find((tq) => tq.trait === trait)
    ).filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, []);

  const handleLockCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customAnimal.trim();
    if (!cleaned) return;
    onSelectAnimal(cleaned);
    setCustomAnimal('');
    if (isLocalPassPlay) setSecretVisible(false);
  };

  const handlePickPreset = (id: string, name: string) => {
    onSelectAnimal(name, id);
    if (isLocalPassPlay) setSecretVisible(false);
  };

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = questionDraft.trim();
    if (!cleaned || outOfQuestions) return;
    if (isQuestionAlreadyAsked(view.history, cleaned)) {
      setDuplicateError(true);
      return;
    }
    setDuplicateError(false);
    onAskQuestion(cleaned);
    setQuestionDraft('');
  };

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guessDraft.trim();
    if (!cleaned) return;
    onGuess(cleaned);
    setGuessDraft('');
  };

  const buildSummary = () => {
    if (view.phase === 'finished') {
      if (view.winnerSeat === view.selectorSeat) {
        return !isLocalPassPlay && yourSeat === view.guesserSeat
          ? s.youLostOutOfQuestions(view.secretAnimal || '')
          : s.guesserLostOutOfQuestions(guesserName, selectorName, view.secretAnimal || '');
      }
      const winnerName = view.winnerSeat !== null ? seats[view.winnerSeat]?.name || s.playerB : s.playerB;
      return s.winnerBanner(winnerName, view.secretAnimal || '', view.questionsAsked);
    }
    const parts: string[] = [];
    if (view.phase === 'setup') {
      parts.push(isSelector ? s.pickTitle : s.waitingSetup(selectorName));
    } else if (view.phase === 'ask') {
      parts.push(isGuesser ? s.askTitle : s.waitingQuestion(guesserName));
    } else if (view.phase === 'answer') {
      parts.push(`${s.answerPrompt(guesserName)} ${view.pendingQuestion || ''}`);
    }
    if (view.secretAnimal && isSelector && (!isLocalPassPlay || secretVisible)) {
      parts.push(`${s.yourSecret}: ${view.secretAnimal}.`);
    }
    const last = view.history[view.history.length - 1];
    if (last) {
      if (last.kind === 'question') {
        parts.push(
          `${last.question} ${last.answer ? (last.answer === 'yes' ? s.yes : s.no) : s.waitingAnswerBadge}`
        );
      } else {
        parts.push(`${s.guessedLabel(guesserName, last.guess)} — ${last.correct ? s.correctTag : s.wrongTag}`);
      }
    }
    return parts.join(' ');
  };

  return (
    <div className="relative h-full min-h-0 flex flex-col gap-2 overflow-hidden">
      {/* Compact Player Role Cards */}
      <div className="shrink-0 grid grid-cols-2 gap-2">
        {[view.selectorSeat, view.guesserSeat].map((seatIdx) => {
          const seat = seats[seatIdx];
          const isRoleA = seatIdx === view.selectorSeat;
          const isActive = view.phase !== 'finished' && view.turnSeat === seatIdx;
          const isWinner = view.winnerSeat === seatIdx;
          return (
            <div
              key={seatIdx}
              className={`rounded-xl bg-[#161B22] border px-2.5 py-1.5 flex items-center justify-between gap-2 ${
                isWinner
                  ? 'border-[#E5A93B]'
                  : isActive
                    ? 'border-[#34D399]'
                    : 'border-[#262F3B]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#34D399] truncate">
                  {isRoleA ? `${s.playerA} · ${s.secretKeeper}` : `${s.playerB} · ${s.guesser}`}
                </div>
                <div className="text-xs font-semibold text-[#F8FAFC] truncate">
                  {seat?.name || (isRoleA ? s.playerA : s.playerB)}
                </div>
              </div>
              <div className="text-base font-bold font-display text-[#E5A93B] tabular-nums shrink-0">
                {seat?.score ?? 0}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Emerald Felt & Brass Table */}
      <div
        className="table-surface relative flex-1 min-h-0 flex flex-col rounded-3xl border-2 border-[#5D4B2F] p-3 sm:p-4 bg-[#103025] overflow-hidden"
        style={{ backgroundImage: `url(${EMERALD_BG})` }}
      >
        <div className="pointer-events-none absolute inset-0 bg-black/32 rounded-3xl" />

        <div className="relative flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
          {/* Status bar */}
          <div className="shrink-0 flex items-center justify-between gap-2 text-xs text-[#F1F5F9]">
            <div className="flex items-center gap-1.5 tabular-nums min-w-0">
              <span
                className={`px-2 py-0.5 rounded-md font-semibold text-[11px] whitespace-nowrap ${
                  remainingQuestions === 0
                    ? 'bg-[#7F1D1D]/70 text-[#FCA5A5]'
                    : remainingQuestions <= 3
                      ? 'bg-[#78350F]/70 text-[#FDE68A]'
                      : 'bg-black/45'
                }`}
              >
                {s.questionsLabel(view.questionsAsked)}
              </span>
              {view.wrongGuesses > 0 && (
                <span className="bg-black/45 px-2 py-0.5 rounded-md text-[#FCA5A5] text-[11px] whitespace-nowrap">
                  {s.guessesLabel(view.wrongGuesses)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                aria-expanded={showHistory}
                className="min-h-[30px] px-2.5 rounded-lg bg-black/45 border border-white/20 text-[11px] font-semibold text-[#FDE68A] flex items-center gap-1 hover:bg-black/65"
              >
                <History className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="tabular-nums">{view.history.length}</span>
              </button>
              {onReadBoard && (
                <button
                  type="button"
                  onClick={() => onReadBoard(buildSummary())}
                  aria-label={s.read}
                  className="min-h-[30px] px-2 rounded-lg bg-black/45 border border-white/20 text-[11px] font-semibold text-white flex items-center gap-1 hover:bg-black/65"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{s.read}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pe-0.5">

          {/* Winner / Out-of-Questions Banner */}
          {view.phase === 'finished' && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-2xl p-5 text-center space-y-2 border-2 ${
                view.winnerSeat === view.selectorSeat
                  ? 'bg-[#2B1717]/90 border-[#EF4444]'
                  : 'bg-[#1A2A20]/90 border-[#E5A93B]'
              }`}
            >
              <Sparkles
                className={`w-7 h-7 mx-auto ${
                  view.winnerSeat === view.selectorSeat ? 'text-[#FCA5A5]' : 'text-[#E5A93B]'
                }`}
                aria-hidden="true"
              />
              <div className="text-lg sm:text-xl font-bold font-display text-[#F8FAFC]">
                {view.winnerSeat === view.selectorSeat
                  ? !isLocalPassPlay && yourSeat === view.guesserSeat
                    ? s.youLostOutOfQuestions(view.secretAnimal || '')
                    : s.guesserLostOutOfQuestions(guesserName, selectorName, view.secretAnimal || '')
                  : !isLocalPassPlay && view.winnerSeat === yourSeat
                    ? s.youWonBanner(view.secretAnimal || '', view.questionsAsked)
                    : s.winnerBanner(
                        seats[view.winnerSeat ?? view.guesserSeat]?.name || s.playerB,
                        view.secretAnimal || '',
                        view.questionsAsked
                      )}
              </div>
            </div>
          )}

          {/* Pass-and-Play Privacy Curtain */}
          {showPassCurtain ? (
            <div className="rounded-2xl bg-[#0D1A15]/92 border border-[#34D399]/40 p-6 text-center space-y-3">
              <Lock className="w-8 h-8 text-[#34D399] mx-auto" aria-hidden="true" />
              <h3 className="text-lg font-bold font-display text-[#F8FAFC]">
                {s.passTitle(seats[view.turnSeat]?.name || (view.turnSeat === view.selectorSeat ? s.playerA : s.playerB))}
              </h3>
              <p className="text-xs text-[#CBD5E1]">{s.passHint}</p>
              <button
                type="button"
                onClick={() => {
                  setConfirmedTurnKey(turnKey);
                  setSecretVisible(view.turnSeat === view.selectorSeat && !isLocalPassPlay);
                }}
                className="min-h-[46px] px-6 rounded-xl bg-[#34D399] text-[#052319] font-bold text-sm hover:bg-[#4ADE80]"
              >
                {s.readyBtn}
              </button>
            </div>
          ) : (
            <>
              {/* Secret Animal Pill for Player A */}
              {view.phase !== 'setup' && view.phase !== 'finished' && isSelector && view.secretAnimal && (
                <div className="rounded-xl bg-black/50 border border-[#E5A93B]/45 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Lock className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
                    <span className="text-xs text-[#CBD5E1] shrink-0">{s.yourSecret}:</span>
                    <span className="text-sm font-bold text-[#F4C462] truncate">
                      {secretVisible
                        ? view.secretAnimalTranslations?.[locale] || view.secretAnimal
                        : '••••••'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSecretVisible((v) => !v)}
                    className="min-h-[32px] px-2.5 rounded-lg bg-white/10 text-xs font-semibold text-white flex items-center gap-1 shrink-0"
                  >
                    {secretVisible ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        {s.hideSecret}
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        {s.showSecret}
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* PHASE 1: SETUP (Player A picks secret animal) */}
              {view.phase === 'setup' && (
                isSelector ? (
                  <div className="rounded-2xl bg-[#0C1713]/88 border border-[#34D399]/40 p-4 space-y-3.5">
                    <div>
                      <h3 className="text-base font-bold font-display text-[#F8FAFC]">
                        {s.pickTitle}
                      </h3>
                      <p className="text-xs text-[#CBD5E1] mt-0.5">{s.pickSubtitle}</p>
                    </div>

                    <form onSubmit={handleLockCustom} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={customAnimal}
                        onChange={(e) => setCustomAnimal(e.target.value)}
                        placeholder={s.customPlaceholder}
                        maxLength={36}
                        className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#34D399]"
                      />
                      <button
                        type="submit"
                        disabled={!customAnimal.trim()}
                        className="min-h-[44px] px-4 rounded-xl bg-[#E5A93B] text-[#11151B] text-xs font-bold whitespace-nowrap disabled:opacity-45"
                      >
                        {s.lockBtn}
                      </button>
                    </form>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['all', 'pet', 'farm', 'wild', 'water', 'sky'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          aria-pressed={category === cat}
                          onClick={() => setCategory(cat)}
                          className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
                            category === cat
                              ? 'bg-[#34D399] text-[#052319]'
                              : 'bg-black/40 border border-white/15 text-[#CBD5E1] hover:text-white'
                          }`}
                        >
                          {s.categories[cat]}
                        </button>
                      ))}
                      <div className="relative ms-auto flex-1 min-w-[140px]">
                        <Search className="w-3.5 h-3.5 text-[#64748B] absolute start-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                        <input
                          type="search"
                          value={filter}
                          onChange={(e) => setFilter(e.target.value)}
                          placeholder={s.searchPlaceholder}
                          className="w-full min-h-[32px] rounded-lg bg-[#11151B] border border-white/15 ps-8 pe-2.5 text-xs text-white placeholder-[#64748B]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-60 overflow-y-auto pe-1">
                      {filteredAnimals.map((animal) => (
                        <button
                          key={animal.id}
                          type="button"
                          onClick={() => handlePickPreset(animal.id, animal.names[locale])}
                          className="min-h-[44px] rounded-xl bg-[#161B22] border border-[#2C3746] hover:border-[#E5A93B] hover:bg-[#1E2631] px-3 py-2 text-start text-xs font-bold text-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B]"
                        >
                          <div className="truncate">{animal.names[locale]}</div>
                          <div className="text-[10px] font-normal text-[#94A3B8]">
                            {s.categories[animal.category]}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-black/45 border border-white/15 p-8 text-center">
                    <Lock className="w-7 h-7 text-[#E5A93B] mx-auto mb-2" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#F1F5F9]">
                      {s.waitingSetup(selectorName)}
                    </p>
                  </div>
                )
              )}

              {/* PHASE 2: ASK (Player B asks a yes/no question or guesses) */}
              {view.phase === 'ask' && (
                isGuesser ? (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    {outOfQuestions ? (
                      <div className="md:col-span-7 rounded-2xl bg-[#2B1717]/88 border border-[#EF4444]/60 p-4 flex flex-col justify-center gap-1.5">
                        <h3 className="text-sm font-bold text-[#FCA5A5] flex items-center gap-1.5">
                          <Lock className="w-4 h-4" aria-hidden="true" />
                          {s.finalGuessTitle}
                        </h3>
                        <p className="text-xs text-[#FECACA]">{s.finalGuessHint}</p>
                      </div>
                    ) : (
                      <div className="md:col-span-7 rounded-2xl bg-[#0C1713]/88 border border-[#34D399]/40 p-4 space-y-3">
                        <h3 className="text-sm font-bold text-[#6CE8DB] flex items-center gap-1.5">
                          <HelpCircle className="w-4 h-4" aria-hidden="true" />
                          {s.askTitle}
                        </h3>
                        <form onSubmit={handleAskSubmit} className="space-y-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={questionDraft}
                              onChange={(e) => {
                                setQuestionDraft(e.target.value);
                                if (duplicateError) setDuplicateError(false);
                              }}
                              placeholder={s.askPlaceholder}
                              maxLength={140}
                              aria-invalid={duplicateError}
                              className="flex-1 min-w-0 min-h-[46px] rounded-xl bg-[#11151B] border border-[#2C3746] px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#34D399]"
                            />
                            <button
                              type="submit"
                              disabled={!questionDraft.trim()}
                              className="min-h-[46px] px-4 rounded-xl bg-[#34D399] text-[#052319] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40"
                            >
                              <Send className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                              {s.askBtn}
                            </button>
                          </div>
                          {duplicateError && (
                            <p role="alert" className="text-xs font-semibold text-[#FCA5A5]">
                              {s.duplicateQuestionError}
                            </p>
                          )}
                        </form>
                        <div>
                          <div className="text-[11px] text-[#94A3B8] mb-1.5">{s.quickQuestions}</div>
                          <div className="flex flex-wrap gap-1.5">
                            {starterQuestions.map((tq) => {
                              const alreadyAsked = isQuestionAlreadyAsked(
                                view.history,
                                tq.question[locale],
                                tq.question
                              );
                              return (
                                <button
                                  key={tq.trait}
                                  type="button"
                                  disabled={alreadyAsked}
                                  onClick={() => {
                                    setDuplicateError(false);
                                    onAskQuestion(tq.question[locale]);
                                  }}
                                  className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-medium flex items-center gap-1 transition-colors ${
                                    alreadyAsked
                                      ? 'bg-[#11151B]/60 border-[#262F3B] text-[#64748B] line-through cursor-not-allowed'
                                      : 'bg-[#161B22] border-[#2C3746] hover:border-[#34D399]/70 text-[#E2E8F0]'
                                  }`}
                                >
                                  {alreadyAsked && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
                                  <span>{tq.question[locale]}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className={`md:col-span-5 rounded-2xl bg-[#0C1713]/88 border p-4 flex flex-col justify-between gap-3 ${outOfQuestions ? 'border-[#EF4444]/70' : 'border-[#E5A93B]/45'}`}>
                      <div>
                        <h3 className="text-sm font-bold text-[#F4C462] flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4" aria-hidden="true" />
                          {s.guessTitle}
                        </h3>
                      </div>
                      <form onSubmit={handleGuessSubmit} className="space-y-2.5">
                        <input
                          type="text"
                          value={guessDraft}
                          onChange={(e) => setGuessDraft(e.target.value)}
                          placeholder={s.guessPlaceholder}
                          maxLength={40}
                          className="w-full min-h-[46px] rounded-xl bg-[#11151B] border border-[#E5A93B]/40 px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]"
                        />
                        <button
                          type="submit"
                          disabled={!guessDraft.trim()}
                          className="w-full min-h-[46px] rounded-xl bg-[#E5A93B] text-[#11151B] font-bold text-sm hover:bg-[#EEB651] disabled:opacity-40"
                        >
                          {s.guessBtn}
                        </button>
                      </form>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-black/45 border border-white/15 p-6 text-center">
                    <p className="text-sm font-semibold text-[#F1F5F9]">
                      {s.waitingQuestion(guesserName)}
                    </p>
                  </div>
                )
              )}

              {/* PHASE 3: ANSWER (Player A replies Yes or No) */}
              {view.phase === 'answer' && (
                isSelector ? (
                  <div className="rounded-2xl bg-[#0C1713]/92 border-2 border-[#E5A93B] p-5 text-center space-y-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#34D399]">
                      {s.answerPrompt(guesserName)}
                    </div>
                    <p className="text-lg sm:text-xl font-bold font-display text-[#F8FAFC]">
                      {view.pendingQuestionTranslations?.[locale] || view.pendingQuestion}
                    </p>
                    <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                      <button
                        type="button"
                        onClick={() => onAnswer('yes')}
                        className="min-h-[52px] rounded-xl bg-[#10B981] hover:bg-[#34D399] text-[#052319] font-extrabold text-base flex items-center justify-center gap-2 transition-colors"
                      >
                        <Check className="w-5 h-5" aria-hidden="true" />
                        {s.yes}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAnswer('no')}
                        className="min-h-[52px] rounded-xl bg-[#EF4444] hover:bg-[#F87171] text-white font-extrabold text-base flex items-center justify-center gap-2 transition-colors"
                      >
                        <X className="w-5 h-5" aria-hidden="true" />
                        {s.no}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-black/45 border border-white/15 p-6 text-center space-y-2">
                    <div className="text-sm font-bold text-[#F8FAFC]">
                      {view.pendingQuestionTranslations?.[locale] || view.pendingQuestion}
                    </div>
                    <p className="text-xs text-[#CBD5E1]">{s.waitingAnswer(selectorName)}</p>
                  </div>
                )
              )}
            </>
          )}
          </div>
        </div>

        {/* Collapsed Q&A History Overlay */}
        {showHistory && (
          <div className="absolute inset-2 z-20 flex flex-col rounded-2xl bg-[#10161E]/96 backdrop-blur border border-[#2C3746] p-3 shadow-2xl">
            <div className="shrink-0 flex items-center justify-between gap-2 mb-2">
              <h3 className="text-xs font-bold text-[#F1F5F9]">{s.historyTitle}</h3>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                aria-label="Close"
                className="min-w-[30px] min-h-[30px] rounded-lg bg-[#161B22] text-[#CBD5E1] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div role="log" aria-live="polite" className="flex-1 min-h-0 space-y-1.5 overflow-y-auto pe-1">
              {view.history.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-6 text-center">{s.emptyHistory}</p>
              ) : (
                view.history.map((entry) => {
                  if (entry.kind === 'question') {
                    const asker = seats[entry.askedBySeat]?.name || s.playerB;
                    const localizedQuestion = entry.translations?.[locale] || entry.question;
                    return (
                      <div
                        key={entry.id}
                        className="rounded-xl bg-[#161B22] border border-[#222B36] px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs text-[#E2E8F0]">
                          {s.askedLabel(asker, localizedQuestion)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold shrink-0 ${
                            entry.answer === 'yes'
                              ? 'bg-[#10B981]/20 text-[#34D399]'
                              : entry.answer === 'no'
                                ? 'bg-[#EF4444]/20 text-[#FCA5A5]'
                                : 'bg-[#262F3B] text-[#94A3B8]'
                          }`}
                        >
                          {entry.answer === 'yes'
                            ? s.yes
                            : entry.answer === 'no'
                              ? s.no
                              : s.waitingAnswerBadge}
                        </span>
                      </div>
                    );
                  }
                  const guesser = seats[entry.guessedBySeat]?.name || s.playerB;
                  const localizedGuess = entry.translations?.[locale] || entry.guess;
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                        entry.correct
                          ? 'bg-[#1A2A20] border-[#E5A93B]'
                          : 'bg-[#2B1717]/60 border-[#EF4444]/35'
                      }`}
                    >
                      <span className="text-xs font-semibold text-[#F8FAFC]">
                        {s.guessedLabel(guesser, localizedGuess)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold shrink-0 ${
                          entry.correct
                            ? 'bg-[#E5A93B] text-[#11151B]'
                            : 'bg-[#EF4444]/20 text-[#FCA5A5]'
                        }`}
                      >
                        {entry.correct ? s.correctTag : s.wrongTag}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
