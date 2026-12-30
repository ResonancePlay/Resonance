import type { AppLocale, LocalizedText } from '../protocol.ts';

export type TruthWheelPhase =
  | 'LOBBY'
  | 'SPINNING'
  | 'PAIR_RESOLVED'
  | 'PROMPT_SELECTION'
  | 'ANSWER_PHASE'
  | 'FORFEIT_PHASE'
  | 'TURN_END';

export type TruthWheelCategory =
  | 'social'
  | 'embarrassing'
  | 'secrets'
  | 'habits'
  | 'hypothetical'
  | 'bold';

export type TruthWheelIntensity = 1 | 2 | 3 | 4 | 5;
export type TruthWheelSeverity = 'light' | 'medium' | 'spicy';

export interface TruthWheelQuestion {
  id: string;
  text: LocalizedText;
  category: TruthWheelCategory;
  awkwardnessLevel: TruthWheelIntensity;
  tags: string[];
  isNSFW: boolean;
}

export interface TruthWheelPenalty {
  id: string;
  text: LocalizedText;
  severity: TruthWheelSeverity;
  durationSec?: number;
  requiresConfirmation: boolean;
}

export interface TruthWheelPromptOption {
  id: string;
  text: string;
  category: TruthWheelCategory;
  awkwardnessLevel: TruthWheelIntensity;
  tags: string[];
  isNSFW: boolean;
  isCustom?: boolean;
}

export interface TruthWheelPenaltyView {
  id: string;
  text: string;
  severity: TruthWheelSeverity;
  durationSec?: number;
  requiresConfirmation: boolean;
}

export interface TruthWheelHistoryItem {
  id: string;
  turn: number;
  askerSeat: number;
  targetSeat: number;
  askerName: string;
  targetName: string;
  promptText: string;
  outcome: 'answered' | 'forfeit';
  penaltyText?: string;
}

export type TruthWheelActionInput =
  | {
      kind: 'truthwheel:configure';
      maxIntensity?: TruthWheelIntensity;
      allowNSFW?: boolean;
      totalTurns?: number;
      answerTimeSec?: number;
    }
  | { kind: 'truthwheel:start' }
  | { kind: 'truthwheel:spin' }
  | { kind: 'truthwheel:openPrompts' }
  | { kind: 'truthwheel:refreshPrompts' }
  | { kind: 'truthwheel:selectPrompt'; questionId: string }
  | { kind: 'truthwheel:customPrompt'; text: string }
  | { kind: 'truthwheel:submitAnswer'; note?: string }
  | { kind: 'truthwheel:decline' }
  | { kind: 'truthwheel:timeout' }
  | { kind: 'truthwheel:completeForfeit' }
  | { kind: 'truthwheel:nextTurn' };

export interface TruthWheelEngineState {
  phase: TruthWheelPhase;
  playerCount: number;
  turnIndex: number;
  totalTurns: number;
  maxIntensity: TruthWheelIntensity;
  allowNSFW: boolean;
  answerTimeSec: number;
  askerSeat: number | null;
  targetSeat: number | null;
  recentPairs: string[];
  usedQuestionIds: string[];
  usedQuestionIdsByTarget: Record<number, string[]>;
  usedCustomPromptsByTarget: Record<number, string[]>;
  usedPenaltyIds: string[];
  wheelAngle: number;
  spinDurationMs: number;
  spinEndsAt: number | null;
  suggestedQuestionIds: string[];
  activePrompt: {
    id: string;
    text: LocalizedText | string;
    category: TruthWheelCategory;
    awkwardnessLevel: TruthWheelIntensity;
    tags: string[];
    isNSFW: boolean;
    isCustom?: boolean;
  } | null;
  answerEndsAt: number | null;
  lastAnswerNote: string | null;
  activePenaltyId: string | null;
  forfeitReason: 'declined' | 'timeout' | null;
  forfeitStartedAt: number | null;
  forfeitsTaken: number[];
  answersGiven: number[];
  history: TruthWheelHistoryItem[];
  winnerSeat: number | null;
  lastAction: string;
}

export interface TruthWheelViewState {
  phase: TruthWheelPhase;
  turnSeat: number;
  playerCount: number;
  turnIndex: number;
  totalTurns: number;
  maxIntensity: TruthWheelIntensity;
  allowNSFW: boolean;
  answerTimeSec: number;
  askerSeat: number | null;
  targetSeat: number | null;
  wheelAngle: number;
  spinDurationMs: number;
  spinEndsAt: number | null;
  suggestedPrompts: TruthWheelPromptOption[];
  activePrompt: TruthWheelPromptOption | null;
  answerEndsAt: number | null;
  lastAnswerNote: string | null;
  activePenalty: TruthWheelPenaltyView | null;
  forfeitReason: 'declined' | 'timeout' | null;
  forfeitStartedAt: number | null;
  forfeitsTaken: number[];
  answersGiven: number[];
  recentPairsCount: number;
  usedQuestionsCount: number;
  availablePromptsForTarget: number;
  totalEligiblePrompts: number;
  targetUsedCustomPrompts: string[];
  history: TruthWheelHistoryItem[];
  winnerSeat: number | null;
  lastAction: string;
}

export const TRUTH_WHEEL_QUESTIONS: readonly TruthWheelQuestion[] = [
  // Level 1 — Light Social
  {
    id: 'tw-q01',
    text: {
      en: 'What is the most irrational fear you still secretly have?',
      es: '¿Cuál es el miedo más irracional que todavía tienes en secreto?',
      ar: 'ما هو أكثر خوف غير منطقي ما زلت تشعر به سراً؟',
      pl: 'Jaki jest Twój najbardziej irracjonalny lęk, który wciąż skrywasz?',
    },
    category: 'social',
    awkwardnessLevel: 1,
    tags: ['icebreaker', 'personal'],
    isNSFW: false,
  },
  {
    id: 'tw-q02',
    text: {
      en: 'What song do you secretly love that would surprise everyone here?',
      es: '¿Qué canción te encanta en secreto y sorprendería a todos aquí?',
      ar: 'ما هي الأغنية التي تحبها سراً وستفاجئ الجميع هنا؟',
      pl: 'Jaką piosenkę potajemnie uwielbiasz, choć wszystkich by to zaskoczyło?',
    },
    category: 'habits',
    awkwardnessLevel: 1,
    tags: ['music', 'fun'],
    isNSFW: false,
  },
  {
    id: 'tw-q03',
    text: {
      en: 'If everyone here vanished for a week, what is the very first thing you would do?',
      es: 'Si todos aquí desaparecieran una semana, ¿qué es lo primero que harías?',
      ar: 'لو اختفى الجميع هنا لمدة أسبوع، ما أول شيء ستفعله؟',
      pl: 'Gdyby wszyscy stąd zniknęli na tydzień, co zrobiłbyś jako pierwsze?',
    },
    category: 'hypothetical',
    awkwardnessLevel: 1,
    tags: ['imagination', 'light'],
    isNSFW: false,
  },
  {
    id: 'tw-q04',
    text: {
      en: 'What is the weirdest food combination you genuinely enjoy?',
      es: '¿Cuál es la combinación de comida más rara que realmente disfrutas?',
      ar: 'ما أغرب مزيج طعام تستمتع به فعلاً؟',
      pl: 'Jakie jest najdziwniejsze połączenie jedzenia, które naprawdę lubisz?',
    },
    category: 'habits',
    awkwardnessLevel: 1,
    tags: ['food', 'quirky'],
    isNSFW: false,
  },
  // Level 2 — Mildly Awkward
  {
    id: 'tw-q05',
    text: {
      en: 'Who in this room takes the longest to reply to messages?',
      es: '¿Quién de esta sala tarda más en responder mensajes?',
      ar: 'من في هذه الغرفة يتأخر أكثر في الرد على الرسائل؟',
      pl: 'Kto z obecnych najdłużej odpisuje na wiadomości?',
    },
    category: 'social',
    awkwardnessLevel: 2,
    tags: ['friends', 'call-out'],
    isNSFW: false,
  },
  {
    id: 'tw-q06',
    text: {
      en: 'What is the most embarrassing nickname anyone has ever called you?',
      es: '¿Cuál es el apodo más vergonzoso que te han puesto?',
      ar: 'ما هو أكثر لقب محرج أطلقه عليك أي شخص؟',
      pl: 'Jaka jest najbardziej krępująca ksywka, jaką kiedykolwiek miałeś?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 2,
    tags: ['childhood', 'funny'],
    isNSFW: false,
  },
  {
    id: 'tw-q07',
    text: {
      en: 'Have you ever pretended to read a text only hours later so you seemed busy?',
      es: '¿Alguna vez fingiste leer un mensaje horas después para parecer ocupado?',
      ar: 'هل تظاهرت يوماً بأنك لم ترَ رسالة لساعات لتبدو مشغولاً؟',
      pl: 'Czy udawałeś kiedyś, że widzisz wiadomość dopiero po godzinach, by wyjść na zajętego?',
    },
    category: 'habits',
    awkwardnessLevel: 2,
    tags: ['phone', 'relatable'],
    isNSFW: false,
  },
  {
    id: 'tw-q08',
    text: {
      en: 'What is a silly rule or superstition you still follow just in case?',
      es: '¿Qué regla tonta o superstición sigues cumpliendo por si acaso?',
      ar: 'ما هي القاعدة الطريفة أو الخرافة التي ما زلت تتبعها احتياطياً؟',
      pl: 'Jaką zabawną zasadę albo przesąd wciąż stosujesz „na wszelki wypadek”?',
    },
    category: 'habits',
    awkwardnessLevel: 2,
    tags: ['quirky', 'honest'],
    isNSFW: false,
  },
  // Level 3 — Bold & Embarrassing
  {
    id: 'tw-q09',
    text: {
      en: 'What was the last message you typed, deleted, and never sent?',
      es: '¿Cuál fue el último mensaje que escribiste, borraste y nunca enviaste?',
      ar: 'ما آخر رسالة كتبتها ثم مسحتها ولم ترسلها أبداً؟',
      pl: 'Jaka była ostatnia wiadomość, którą napisałeś, skasowałeś i nigdy nie wysłałeś?',
    },
    category: 'secrets',
    awkwardnessLevel: 3,
    tags: ['phone', 'confession'],
    isNSFW: false,
  },
  {
    id: 'tw-q10',
    text: {
      en: 'Who at this table would you trust least to run your social media for a day?',
      es: '¿En quién de esta mesa confiarías menos para llevar tus redes un día?',
      ar: 'من في هذه الطاولة أقل شخص تثق به لإدارة حساباتك ليوم واحد؟',
      pl: 'Komu przy tym stole najmniej zaufałbyś w prowadzeniu Twoich social mediów przez dzień?',
    },
    category: 'social',
    awkwardnessLevel: 3,
    tags: ['friends', 'roast'],
    isNSFW: false,
  },
  {
    id: 'tw-q11',
    text: {
      en: 'Tell us about a time you waved back at someone who was not waving at you.',
      es: 'Cuenta una vez que saludaste a alguien que no te estaba saludando.',
      ar: 'أخبرنا عن موقف لوّحت فيه لشخص لم يكن يلوّح لك.',
      pl: 'Opowiedz o sytuacji, gdy odmachałeś komuś, kto machał do innej osoby.',
    },
    category: 'embarrassing',
    awkwardnessLevel: 3,
    tags: ['cringe', 'story'],
    isNSFW: false,
  },
  {
    id: 'tw-q12',
    text: {
      en: 'What is the worst lie you told to get out of plans you simply did not want to attend?',
      es: '¿Cuál fue la peor mentira que dijiste para cancelar un plan?',
      ar: 'ما أسوأ كذبة قلتها للتملص من موعد لم ترغب في حضوره؟',
      pl: 'Jakie jest najgorsze kłamstwo, jakiego użyłeś, żeby odwołać wyjście?',
    },
    category: 'secrets',
    awkwardnessLevel: 3,
    tags: ['excuses', 'bold'],
    isNSFW: false,
  },
  {
    id: 'tw-q13',
    text: {
      en: 'If you had to delete one app from your phone forever, which one would hurt the most?',
      es: 'Si tuvieras que borrar una app para siempre, ¿cuál te dolería más?',
      ar: 'لو اضطررت لحذف تطبيق واحد للأبد من هاتفك، أيها سيؤلمك أكثر؟',
      pl: 'Gdybyś musiał na zawsze usunąć jedną aplikację, której najbardziej by Ci brakowało?',
    },
    category: 'habits',
    awkwardnessLevel: 3,
    tags: ['hypothetical', 'phone'],
    isNSFW: false,
  },
  // Level 4 — Awkward & Spicy
  {
    id: 'tw-q14',
    text: {
      en: 'What is the most cringe thing in your search history from this week?',
      es: '¿Qué es lo más vergonzoso de tu historial de búsqueda de esta semana?',
      ar: 'ما أكثر شيء محرج في سجل البحث لديك هذا الأسبوع؟',
      pl: 'Jaka jest najbardziej żenująca rzecz w Twojej historii wyszukiwania z tego tygodnia?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 4,
    tags: ['phone', 'spicy'],
    isNSFW: false,
  },
  {
    id: 'tw-q15',
    text: {
      en: 'What is the boldest impression you changed about someone at this table after meeting them?',
      es: '¿Cuál fue la impresión que más cambiaste sobre alguien de esta mesa tras conocerlo?',
      ar: 'ما أكثر انطباع تغيّر لديك عن أحد الجالسين هنا بعد أن عرفته جيداً؟',
      pl: 'Jakie pierwsze wrażenie o kimś przy tym stole najbardziej zmieniło się później?',
    },
    category: 'bold',
    awkwardnessLevel: 4,
    tags: ['honest', 'relationships'],
    isNSFW: false,
  },
  {
    id: 'tw-q16',
    text: {
      en: 'Have you ever snooped on a friend or partner’s phone? What happened?',
      es: '¿Alguna vez miraste el móvil de un amigo o pareja sin permiso? ¿Qué pasó?',
      ar: 'هل تصفحت هاتف صديق أو شريك دون إذن من قبل؟ وماذا حدث؟',
      pl: 'Czy zdarzyło Ci się zajrzeć w telefon znajomego lub partnera? Co się stało?',
    },
    category: 'secrets',
    awkwardnessLevel: 4,
    tags: ['trust', 'confession'],
    isNSFW: false,
  },
  {
    id: 'tw-q17',
    text: {
      en: 'Who was your most embarrassing crush and why would you regret telling them?',
      es: '¿Quién fue tu crush más vergonzoso y por qué te arrepentirías de decírselo?',
      ar: 'من كان أكثر إعجاب محرج لك ولماذا كنت ستندم لو اعترفت؟',
      pl: 'Kto był Twoim najbardziej krępującym crushem i dlaczego bałeś się powiedzieć?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 4,
    tags: ['crush', 'spicy'],
    isNSFW: false,
  },
  // Level 5 — Wild / Extreme Awkward
  {
    id: 'tw-q18',
    text: {
      en: 'Read out loud the last apology you genuinely owed someone but never actually gave.',
      es: 'Di en voz alta la última disculpa sincera que debías a alguien y nunca diste.',
      ar: 'اذكر بصوت عالٍ آخر اعتذار صادق كنت تدين به لشخص ولم تقدّمه أبداً.',
      pl: 'Powiedz na głos o ostatnich szczerych przeprosinach, których komuś nigdy nie przekazałeś.',
    },
    category: 'bold',
    awkwardnessLevel: 5,
    tags: ['deep', 'wild'],
    isNSFW: false,
  },
  {
    id: 'tw-q19',
    text: {
      en: 'What is one secret you genuinely hoped nobody at this table would ever figure out?',
      es: '¿Cuál es un secreto que esperabas que nadie en esta mesa descubriera jamás?',
      ar: 'ما السر الذي كنت تأمل حقاً ألا يكتشفه أحد في هذه الطاولة أبداً؟',
      pl: 'Jaki jest jeden sekret, o którym miałeś nadzieję, że nikt przy tym stole się nie dowie?',
    },
    category: 'secrets',
    awkwardnessLevel: 5,
    tags: ['wild', 'high-stakes'],
    isNSFW: false,
  },
  {
    id: 'tw-q20',
    text: {
      en: 'Rank everyone here from most likely to bail on plans to most loyal — no diplomacy.',
      es: 'Ordena a todos aquí desde el que más cancela planes hasta el más fiel, sin filtros.',
      ar: 'رتّب الجميع هنا من الأكثر إلغاءً للمواعيد إلى الأكثر وفاءً دون دبلوماسية.',
      pl: 'Uszereguj wszystkich od najbardziej odwołującego plany do najwierniejszego — bez dyplomacji.',
    },
    category: 'bold',
    awkwardnessLevel: 5,
    tags: ['ranking', 'chaotic'],
    isNSFW: false,
  },
  // Opt-in Mature / NSFW (only surfaced when allowNSFW === true)
  {
    id: 'tw-q21',
    text: {
      en: 'What is the boldest flirty message you have ever sent to someone?',
      es: '¿Cuál es el mensaje más atrevido o coqueto que has enviado?',
      ar: 'ما أجرأ رسالة غزل أرسلتها لشخص من قبل؟',
      pl: 'Jaka jest najodważniejsza wiadomość z flirtem, jaką kiedykolwiek wysłałeś?',
    },
    category: 'bold',
    awkwardnessLevel: 4,
    tags: ['flirty', 'mature'],
    isNSFW: true,
  },
  {
    id: 'tw-q22',
    text: {
      en: 'What is the most awkward romantic date disaster you ever survived?',
      es: '¿Cuál es el desastre más incómodo que has vivido en una cita romántica?',
      ar: 'ما هو أكثر موقف كارثي ومحرج عشته في موعد رومانسي؟',
      pl: 'Jaka była najbardziej niezręczna katastrofa na randce, jaką przeżyłeś?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 4,
    tags: ['dating', 'mature'],
    isNSFW: true,
  },
  {
    id: 'tw-q23',
    text: {
      en: 'Have you ever sent a risky message to the completely wrong person? Tell the full story.',
      es: '¿Alguna vez enviaste un mensaje comprometedor a la persona equivocada? Cuéntalo todo.',
      ar: 'هل أرسلت رسالة جريئة للشخص الخطأ بالصدفة؟ احكِ القصة كاملة.',
      pl: 'Czy wysłałeś kiedyś ryzykowną wiadomość zupełnie nie tej osobie? Opowiedz wszystko.',
    },
    category: 'secrets',
    awkwardnessLevel: 5,
    tags: ['dating', 'wild', 'mature'],
    isNSFW: true,
  },
  // Additional Level 1 — Mild & Social (8 more -> 12 total)
  {
    id: 'tw-q24',
    text: {
      en: 'What harmless childhood belief did you hold on to way longer than you should have?',
      es: '¿Qué creencia infantil inofensiva mantuviste durante mucho más tiempo del debido?',
      ar: 'ما المعتقد الطفولي البسيط الذي صدّقته لفترة أطول مما ينبغي؟',
      pl: 'W jakie niewinne dziecięce przekonanie wierzyłeś zdecydowanie za długo?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 1,
    tags: ['childhood', 'funny'],
    isNSFW: false,
  },
  {
    id: 'tw-q25',
    text: {
      en: 'What is the most useless talent you are weirdly proud of?',
      es: '¿Cuál es el talento más inútil del que te sientes raramente orgulloso?',
      ar: 'ما أكثر موهبة غير مفيدة تفخر بها بشكل غريب؟',
      pl: 'Jaki jest Twój najbardziej bezużyteczny talent, z którego jesteś dziwnie dumny?',
    },
    category: 'social',
    awkwardnessLevel: 1,
    tags: ['fun', 'quirky'],
    isNSFW: false,
  },
  {
    id: 'tw-q26',
    text: {
      en: 'If you had to eat only one meal for an entire month, what would you pick?',
      es: 'Si tuvieras que comer solo un plato durante todo un mes, ¿cuál elegirías?',
      ar: 'لو اضطررت لتناول وجبة واحدة فقط طوال شهر كامل، ماذا ستختار؟',
      pl: 'Gdybyś musiał jeść tylko jedno danie przez cały miesiąc, co byś wybrał?',
    },
    category: 'hypothetical',
    awkwardnessLevel: 1,
    tags: ['food', 'light'],
    isNSFW: false,
  },
  {
    id: 'tw-q27',
    text: {
      en: 'What movie or TV show can you quote almost line by line?',
      es: '¿Qué película o serie puedes citar casi frase por frase?',
      ar: 'ما الفيلم أو المسلسل الذي تحفظ حواراته عن ظهر قلب تقريباً؟',
      pl: 'Jaki film lub serial potrafisz cytować niemal słowo w słowo?',
    },
    category: 'social',
    awkwardnessLevel: 1,
    tags: ['entertainment', 'icebreaker'],
    isNSFW: false,
  },
  {
    id: 'tw-q28',
    text: {
      en: 'What is the silliest thing you ever cried over as a kid or adult?',
      es: '¿Cuál es la cosa más tonta por la que has llorado?',
      ar: 'ما أتفه شيء بكيت بسببه يوماً ما؟',
      pl: 'Jaka jest najgłupsza rzecz, przez którą kiedykolwiek się rozpłakałeś?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 1,
    tags: ['honest', 'funny'],
    isNSFW: false,
  },
  {
    id: 'tw-q29',
    text: {
      en: 'Are you a morning person, a night owl, or permanently tired?',
      es: '¿Eres persona de mañana, búho nocturno o alguien permanentemente cansado?',
      ar: 'هل أنت شخص صباحي أم ليلي أم متعب دائماً؟',
      pl: 'Jesteś rannym ptaszkiem, nocnym markiem, czy wiecznie zmęczony?',
    },
    category: 'habits',
    awkwardnessLevel: 1,
    tags: ['daily', 'relatable'],
    isNSFW: false,
  },
  {
    id: 'tw-q30',
    text: {
      en: 'If you could instantly master one skill tomorrow morning, which one would it be?',
      es: 'Si pudieras dominar al instante una habilidad mañana mismo, ¿cuál sería?',
      ar: 'لو أمكنك إتقان مهارة واحدة فوراً صباح الغد، فماذا ستختار؟',
      pl: 'Gdybyś mógł jutro rano błyskawicznie opanować jedną umiejętność, co by to było?',
    },
    category: 'hypothetical',
    awkwardnessLevel: 1,
    tags: ['dreams', 'icebreaker'],
    isNSFW: false,
  },
  {
    id: 'tw-q31',
    text: {
      en: 'What is the funniest autocorrect fail you remember sending?',
      es: '¿Cuál es el fallo de autocorrector más gracioso que recuerdas haber enviado?',
      ar: 'ما أطرف خطأ من التصحيح التلقائي تتذكر أنك أرسلته؟',
      pl: 'Jaka jest najzabawniejsza wpadka autokorekty, jaką pamiętasz?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 1,
    tags: ['phone', 'funny'],
    isNSFW: false,
  },
  // Additional Level 2 — Playful & Mildly Awkward (8 more -> 12 total)
  {
    id: 'tw-q32',
    text: {
      en: 'What is the most impulsive purchase you made late at night?',
      es: '¿Cuál fue la compra más impulsiva que hiciste tarde por la noche?',
      ar: 'ما أكثر شيء اشتريته بتهور في وقت متأخر من الليل؟',
      pl: 'Jaki jest najbardziej impulsywny zakup, jakiego dokonałeś późno w nocy?',
    },
    category: 'habits',
    awkwardnessLevel: 2,
    tags: ['money', 'relatable'],
    isNSFW: false,
  },
  {
    id: 'tw-q33',
    text: {
      en: 'Who at this table would survive the longest in a zombie apocalypse?',
      es: '¿Quién de esta mesa sobreviviría más tiempo en un apocalipsis zombi?',
      ar: 'من في هذه الطاولة سيصمد لأطول فترة في غزو زومبي؟',
      pl: 'Kto przy tym stole przetrwałby najdłużej w trakcie apokalipsy zombie?',
    },
    category: 'hypothetical',
    awkwardnessLevel: 2,
    tags: ['friends', 'fun'],
    isNSFW: false,
  },
  {
    id: 'tw-q34',
    text: {
      en: 'Have you ever laughed so hard at the worst possible moment that everyone stared at you?',
      es: '¿Alguna vez te reíste tanto en el peor momento posible que todos te miraron?',
      ar: 'هل ضحكت يوماً في أسوأ لحظة ممكنة حتى التفت إليك الجميع؟',
      pl: 'Czy wybuchnąłeś kiedyś śmiechem w najgorszym możliwym momencie?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 2,
    tags: ['story', 'cringe'],
    isNSFW: false,
  },
  {
    id: 'tw-q35',
    text: {
      en: 'What is one tiny habit of yours that would drive a roommate crazy?',
      es: '¿Cuál es un pequeño hábito tuyo que volvería loco a un compañero de piso?',
      ar: 'ما العادة الصغيرة لديك التي ستجنّن أي شريك سكن؟',
      pl: 'Jaki Twój drobny nawyk doprowadziłby współlokatora do szału?',
    },
    category: 'habits',
    awkwardnessLevel: 2,
    tags: ['daily', 'honest'],
    isNSFW: false,
  },
  {
    id: 'tw-q36',
    text: {
      en: 'What is the worst haircut or fashion trend you ever rocked with total confidence?',
      es: '¿Cuál fue el peor corte de pelo o moda que llevaste con total seguridad?',
      ar: 'ما أسوأ قصة شعر أو موضة اعتمدتها يوماً بثقة كاملة؟',
      pl: 'Jaka była najgorsza fryzura albo moda, którą nosiłeś z pełną pewnością siebie?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 2,
    tags: ['style', 'story'],
    isNSFW: false,
  },
  {
    id: 'tw-q37',
    text: {
      en: 'Who here is most likely to forget why they walked into a room?',
      es: '¿Quién de aquí tiene más probabilidades de olvidar a qué entró en una habitación?',
      ar: 'من هنا الأكثر احتمالاً أن ينسى سبب دخوله إلى الغرفة؟',
      pl: 'Kto tutaj najczęściej zapomina, po co wszedł do pokoju?',
    },
    category: 'social',
    awkwardnessLevel: 2,
    tags: ['friends', 'call-out'],
    isNSFW: false,
  },
  {
    id: 'tw-q38',
    text: {
      en: 'Have you ever pretended to understand a joke you completely missed just to fit in?',
      es: '¿Alguna vez fingiste entender un chiste que no pillaste solo para encajar?',
      ar: 'هل تظاهرت يوماً بفهم نكتة لم تفهمها إطلاقاً فقط لمجاراة الآخرين؟',
      pl: 'Czy udawałeś kiedyś, że rozumiesz żart, którego w ogóle nie załapałeś?',
    },
    category: 'social',
    awkwardnessLevel: 2,
    tags: ['relatable', 'honest'],
    isNSFW: false,
  },
  {
    id: 'tw-q39',
    text: {
      en: 'What is a food everyone loves that you secretly think is wildly overrated?',
      es: '¿Qué comida ama todo el mundo pero en secreto te parece muy sobrevalorada?',
      ar: 'ما الطعام الذي يحبه الجميع وتعتقد سراً أنه مبالغ في تقديره؟',
      pl: 'Jakie jedzenie wszyscy uwielbiają, a Ty po cichu uważasz za przereklamowane?',
    },
    category: 'social',
    awkwardnessLevel: 2,
    tags: ['food', 'opinion'],
    isNSFW: false,
  },
  // Additional Level 3 — Awkward & Confessional (7 more -> 12 total)
  {
    id: 'tw-q40',
    text: {
      en: 'What is the petty reason you once stopped talking to someone or muted them?',
      es: '¿Cuál es el motivo pequeño por el que dejaste de hablar o silenciaste a alguien?',
      ar: 'ما السبب البسيط الذي جعلك تتوقف عن التحدث مع شخص أو تكتم حسابه؟',
      pl: 'Jaki błahy powód sprawił, że kiedyś przestałeś się do kogoś odzywać lub go wyciszyłeś?',
    },
    category: 'secrets',
    awkwardnessLevel: 3,
    tags: ['social', 'confession'],
    isNSFW: false,
  },
  {
    id: 'tw-q41',
    text: {
      en: 'What is the most dramatic thing you did just to avoid an awkward conversation?',
      es: '¿Qué fue lo más dramático que hiciste solo para evitar una conversación incómoda?',
      ar: 'ما أكثر تصرف درامي قمت به فقط لتجنب محادثة محرجة؟',
      pl: 'Co najbardziej dramatycznego zrobiłeś, żeby uniknąć niezręcznej rozmowy?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 3,
    tags: ['avoidance', 'story'],
    isNSFW: false,
  },
  {
    id: 'tw-q42',
    text: {
      en: 'Have you ever blamed a sibling, friend, or pet for something that was 100% your fault?',
      es: '¿Alguna vez culpaste a un hermano, amigo o mascota por algo que fue 100% tu culpa?',
      ar: 'هل ألقيت اللوم يوماً على أخ أو صديق أو حيوان أليف بسبب خطأك الكامل؟',
      pl: 'Czy zrzuciłeś kiedyś winę na rodzeństwo, znajomego lub zwierzaka za swój błąd?',
    },
    category: 'secrets',
    awkwardnessLevel: 3,
    tags: ['confession', 'childhood'],
    isNSFW: false,
  },
  {
    id: 'tw-q43',
    text: {
      en: 'What is the most awkward thing you ever accidentally said to a teacher, boss, or elder?',
      es: '¿Qué es lo más incómodo que le dijiste por accidente a un profesor o jefe?',
      ar: 'ما أكثر شيء محرج قلته بالخطأ لمعلم أو مدير أو شخص كبير؟',
      pl: 'Co najbardziej niezręcznego powiedziałeś przypadkiem nauczycielowi lub szefowi?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 3,
    tags: ['cringe', 'story'],
    isNSFW: false,
  },
  {
    id: 'tw-q44',
    text: {
      en: 'Who at this table gives the worst advice — and do you still listen to it?',
      es: '¿Quién de esta mesa da los peores consejos, y aun así los escuchas?',
      ar: 'من في هذه الطاولة يعطي أسوأ النصائح وهل ما زلت تستمع إليه؟',
      pl: 'Kto przy tym stole daje najgorsze rady — i czy mimo to ich słuchasz?',
    },
    category: 'social',
    awkwardnessLevel: 3,
    tags: ['friends', 'roast'],
    isNSFW: false,
  },
  {
    id: 'tw-q45',
    text: {
      en: 'What is a rumor you heard about yourself that was completely hilarious or absurd?',
      es: '¿Qué rumor escuchaste sobre ti mismo que fue absurdo o divertidísimo?',
      ar: 'ما الإشاعة التي سمعتها عن نفسك وكانت مضحكة أو غير منطقية تماماً؟',
      pl: 'Jaką plotkę o sobie słyszałeś, która była kompletnie absurdalna lub zabawna?',
    },
    category: 'social',
    awkwardnessLevel: 3,
    tags: ['story', 'bold'],
    isNSFW: false,
  },
  {
    id: 'tw-q46',
    text: {
      en: 'What is the longest you have ever left an important message on "read" without replying?',
      es: '¿Cuánto tiempo máximo dejaste un mensaje importante en leído sin responder?',
      ar: 'ما أطول مدة تركت فيها رسالة مهمة "تمت القراءة" دون أن ترد؟',
      pl: 'Jak długo najdłużej zostawiłeś ważną wiadomość jako „wyświetloną” bez odpowiedzi?',
    },
    category: 'habits',
    awkwardnessLevel: 3,
    tags: ['phone', 'honest'],
    isNSFW: false,
  },
  // Additional Level 4 — Bold & Spicy (8 more -> 12 total)
  {
    id: 'tw-q47',
    text: {
      en: 'What is a secret opinion you hold about someone in this group that you usually keep quiet?',
      es: '¿Qué opinión secreta tienes sobre alguien del grupo que normalmente callas?',
      ar: 'ما الرأي الذي تخفيه عادةً عن أحد أفراد هذه المجموعة؟',
      pl: 'Jaką ukrytą opinię masz o kimś z tej grupy, którą zwykle zachowujesz dla siebie?',
    },
    category: 'bold',
    awkwardnessLevel: 4,
    tags: ['honest', 'roast'],
    isNSFW: false,
  },
  {
    id: 'tw-q48',
    text: {
      en: 'Have you ever stalked someone’s old social media posts so far back you almost liked one?',
      es: '¿Alguna vez revisaste publicaciones viejísimas de alguien y casi le das like?',
      ar: 'هل تصفحت منشورات قديمة جداً لأحدهم وكدت تضغط إعجاب بالخطأ؟',
      pl: 'Czy przeglądałeś kiedyś bardzo stare posty kogoś i o mały włos ich nie polubiłeś?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 4,
    tags: ['phone', 'cringe'],
    isNSFW: false,
  },
  {
    id: 'tw-q49',
    text: {
      en: 'What is the biggest white lie you told that snowballed way out of control?',
      es: '¿Cuál es la mayor mentira piadosa que dijiste y se salió de control?',
      ar: 'ما أكبر كذبة بيضاء قلتها ثم كبرت وخرجت عن السيطرة؟',
      pl: 'Jakie jest największe niewinne kłamstwo, które potem wymknęło się spod kontroli?',
    },
    category: 'secrets',
    awkwardnessLevel: 4,
    tags: ['confession', 'spicy'],
    isNSFW: false,
  },
  {
    id: 'tw-q50',
    text: {
      en: 'If everyone here could read one screenshot saved on your phone, which one scares you most?',
      es: 'Si todos pudieran ver una captura de tu móvil, ¿cuál te daría más miedo?',
      ar: 'لو استطاع الجميع رؤية لقطة شاشة واحدة من هاتفك، أيها تخشاها أكثر؟',
      pl: 'Gdyby wszyscy mogli zobaczyć jeden zrzut ekranu z Twojego telefonu, którego bałbyś się najbardziej?',
    },
    category: 'secrets',
    awkwardnessLevel: 4,
    tags: ['phone', 'high-stakes'],
    isNSFW: false,
  },
  {
    id: 'tw-q51',
    text: {
      en: 'What is a toxic or annoying trait of yours that you fully recognize in yourself?',
      es: '¿Cuál es un rasgo molesto o tóxico tuyo que reconoces perfectamente?',
      ar: 'ما الصفة المزعجة أو السلبية لديك التي تعترف بوجودها فعلاً؟',
      pl: 'Jaka jest Twoja irytująca lub trudna cecha, której jesteś w pełni świadomy?',
    },
    category: 'bold',
    awkwardnessLevel: 4,
    tags: ['deep', 'honest'],
    isNSFW: false,
  },
  {
    id: 'tw-q52',
    text: {
      en: 'Who in this room do you think secretly judges everyone else the most?',
      es: '¿Quién de esta sala crees que juzga en secreto a los demás más que nadie?',
      ar: 'من في هذه الغرفة تعتقد أنه يحكم على الآخرين سراً أكثر من الجميع؟',
      pl: 'Kto w tym pokoju Twoim zdaniem po cichu najbardziej ocenia innych?',
    },
    category: 'bold',
    awkwardnessLevel: 4,
    tags: ['call-out', 'spicy'],
    isNSFW: false,
  },
  {
    id: 'tw-q53',
    text: {
      en: 'What is the worst mistake you made because you were too stubborn to admit you were wrong?',
      es: '¿Cuál fue el peor error que cometiste por ser demasiado terco para admitirlo?',
      ar: 'ما أسوأ خطأ ارتكبته بسبب عنادك ورفضك الاعتراف بأنك مخطئ؟',
      pl: 'Jaki największy błąd popełniłeś przez upór i niechęć do przyznania się do racji?',
    },
    category: 'bold',
    awkwardnessLevel: 4,
    tags: ['deep', 'confession'],
    isNSFW: false,
  },
  {
    id: 'tw-q54',
    text: {
      en: 'Have you ever secretly hoped someone else’s plan would get canceled so you could stay home?',
      es: '¿Alguna vez deseaste en secreto que cancelaran un plan para quedarte en casa?',
      ar: 'هل تمنيت سراً أن يُلغى موعد ما حتى تتمكن من البقاء في المنزل؟',
      pl: 'Czy marzyłeś kiedyś po cichu, żeby odwołano plan i żebyś mógł zostać w domu?',
    },
    category: 'secrets',
    awkwardnessLevel: 4,
    tags: ['relatable', 'honest'],
    isNSFW: false,
  },
  // Additional Level 5 — Wild & High-Stakes (5 more -> 8 total)
  {
    id: 'tw-q55',
    text: {
      en: 'What is one promise you broke that you still feel slightly guilty about today?',
      es: '¿Qué promesa rompiste por la que todavía sientes algo de culpa hoy?',
      ar: 'ما الوعد الذي أخلفت به وما زلت تشعر ببعض الذنب تجاهه اليوم؟',
      pl: 'Jakiej obietnicy nie dotrzymałeś i do dziś masz przez to lekkie wyrzuty sumienia?',
    },
    category: 'secrets',
    awkwardnessLevel: 5,
    tags: ['deep', 'wild'],
    isNSFW: false,
  },
  {
    id: 'tw-q56',
    text: {
      en: 'Tell the truth: if you had to swap lives with one player here for a month, who would you pick and why?',
      es: 'Di la verdad: si tuvieras que cambiar de vida un mes con alguien aquí, ¿con quién y por qué?',
      ar: 'بصراحة: لو اضطررت لتبادل حياتك مع أحد اللاعبين هنا لمدة شهر، من تختار ولماذا؟',
      pl: 'Szczerze: gdybyś miał zamienić się życiem na miesiąc z kimś stąd, z kim i dlaczego?',
    },
    category: 'bold',
    awkwardnessLevel: 5,
    tags: ['friends', 'high-stakes'],
    isNSFW: false,
  },
  {
    id: 'tw-q57',
    text: {
      en: 'What is the boldest thing you got away with that your friends or family still do not know about?',
      es: '¿Qué es lo más atrevido de lo que te libraste y tus amigos aún no saben?',
      ar: 'ما أجرأ أمر فعلته وأفلتَّ منه دون أن يعرف أصدقاؤك أو عائلتك حتى الآن؟',
      pl: 'Co najodważniejszego uszło Ci na sucho, a znajomi i rodzina wciąż o tym nie wiedzą?',
    },
    category: 'secrets',
    awkwardnessLevel: 5,
    tags: ['confession', 'wild'],
    isNSFW: false,
  },
  {
    id: 'tw-q58',
    text: {
      en: 'Who at this table do you think hides their real personality the most around strangers?',
      es: '¿Quién de esta mesa crees que oculta más su verdadera personalidad con desconocidos?',
      ar: 'من في هذه الطاولة تعتقد أنه يخفي شخصيته الحقيقية أكثر أمام الغرباء؟',
      pl: 'Kto przy tym stole Twoim zdaniem najbardziej ukrywa prawdziwy charakter przy obcych?',
    },
    category: 'bold',
    awkwardnessLevel: 5,
    tags: ['call-out', 'chaotic'],
    isNSFW: false,
  },
  {
    id: 'tw-q59',
    text: {
      en: 'What is one goal or dream you gave up on too early because you were afraid of failing?',
      es: '¿Qué meta o sueño abandonaste demasiado pronto por miedo a fracasar?',
      ar: 'ما الهدف أو الحلم الذي تخليت عنه مبكراً خوفاً من الفشل؟',
      pl: 'Z jakiego celu lub marzenia zrezygnowałeś za wcześnie ze strachu przed porażką?',
    },
    category: 'bold',
    awkwardnessLevel: 5,
    tags: ['deep', 'honest'],
    isNSFW: false,
  },
  // Additional Opt-in Mature / NSFW (5 more -> 8 total; only surfaced when allowNSFW === true)
  {
    id: 'tw-q60',
    text: {
      en: 'What is the boldest pickup line that actually worked on you — or made you laugh?',
      es: '¿Cuál es el piropo más atrevido que realmente funcionó contigo o te hizo reír?',
      ar: 'ما أجرأ عبارة تعارف أعجبتك فعلاً أو أضحكتك؟',
      pl: 'Jaki był najodważniejszy tekst na podryw, który faktycznie na Ciebie zadziałał?',
    },
    category: 'bold',
    awkwardnessLevel: 4,
    tags: ['flirty', 'mature'],
    isNSFW: true,
  },
  {
    id: 'tw-q61',
    text: {
      en: 'Have you ever had a crush on someone you really knew you should not have liked?',
      es: '¿Alguna vez te gustó alguien que sabías perfectamente que no te convenía?',
      ar: 'هل أُعجبت يوماً بشخص كنت تعلم تماماً أنه لا يناسبك؟',
      pl: 'Czy zauroczyłeś się kiedyś w kimś, o kim wiedziałeś, że nie powinieneś?',
    },
    category: 'secrets',
    awkwardnessLevel: 4,
    tags: ['dating', 'mature'],
    isNSFW: true,
  },
  {
    id: 'tw-q62',
    text: {
      en: 'What is the biggest instant turn-off on a first date for you?',
      es: '¿Qué es lo que más te quita las ganas al instante en una primera cita?',
      ar: 'ما أكثر شيء يُفقدك الاهتمام فوراً في الموعد الأول؟',
      pl: 'Co najbardziej i od razu zniechęca Cię na pierwszej randce?',
    },
    category: 'bold',
    awkwardnessLevel: 4,
    tags: ['dating', 'opinion', 'mature'],
    isNSFW: true,
  },
  {
    id: 'tw-q63',
    text: {
      en: 'What is the most dramatic jealousy moment you have ever experienced or caused?',
      es: '¿Cuál fue el momento de celos más dramático que viviste o provocaste?',
      ar: 'ما أكثر موقف غيرة درامي عشته أو تسببت فيه؟',
      pl: 'Jaka była najbardziej dramatyczna scena zazdrości, jaką przeżyłeś lub wywołałeś?',
    },
    category: 'embarrassing',
    awkwardnessLevel: 5,
    tags: ['relationships', 'wild', 'mature'],
    isNSFW: true,
  },
  {
    id: 'tw-q64',
    text: {
      en: 'Who was the one person you almost confessed your feelings to — and what stopped you?',
      es: '¿Quién fue la persona a la que casi le confesaste tus sentimientos y qué te frenó?',
      ar: 'من هو الشخص الذي كدت تعترف له بمشاعرك وما الذي منعك؟',
      pl: 'Komu o mały włos nie wyznałeś uczuć i co Cię wtedy powstrzymało?',
    },
    category: 'secrets',
    awkwardnessLevel: 5,
    tags: ['dating', 'confession', 'mature'],
    isNSFW: true,
  },
];

export const TRUTH_WHEEL_PENALTIES: readonly TruthWheelPenalty[] = [
  {
    id: 'tw-p01',
    text: {
      en: 'Speak only in dramatic movie-trailer voice until your next turn.',
      es: 'Habla solo con voz dramática de tráiler de película hasta tu próximo turno.',
      ar: 'تحدّث بصوت إعلان فيلم درامي فقط حتى دورك القادم.',
      pl: 'Mów wyłącznie dramatycznym głosem zwiastuna filmowego aż do następnej tury.',
    },
    severity: 'light',
    durationSec: 45,
    requiresConfirmation: true,
  },
  {
    id: 'tw-p02',
    text: {
      en: 'Give every player at this table a genuine 10-second compliment.',
      es: 'Dale a cada jugador de esta mesa un cumplido sincero de 10 segundos.',
      ar: 'وجّه لكل لاعب في هذه الطاولة مجاملة صادقة لمدة 10 ثوانٍ.',
      pl: 'Przekaż każdemu graczowi przy tym stole szczery 10-sekundowy komplement.',
    },
    severity: 'light',
    durationSec: 30,
    requiresConfirmation: true,
  },
  {
    id: 'tw-p03',
    text: {
      en: 'Sing the chorus of the last song you listened to right now.',
      es: 'Canta el estribillo de la última canción que escuchaste ahora mismo.',
      ar: 'غنِّ مقطعاً من آخر أغنية استمعت إليها الآن.',
      pl: 'Zaśpiewaj refren ostatniej piosenki, jakiej słuchałeś.',
    },
    severity: 'medium',
    durationSec: 20,
    requiresConfirmation: true,
  },
  {
    id: 'tw-p04',
    text: {
      en: 'Let the Asker choose a silly phrase you must end every sentence with for 60 seconds.',
      es: 'Deja que el Preguntador elija una frase graciosa para terminar cada oración durante 60 segundos.',
      ar: 'دع السائل يختار عبارة طريفة تنهي بها كل جملة لمدة 60 ثانية.',
      pl: 'Pozwól Pytającemu wybrać zabawną frazę, którą kończysz każde zdanie przez 60 sekund.',
    },
    severity: 'medium',
    durationSec: 60,
    requiresConfirmation: true,
  },
  {
    id: 'tw-p05',
    text: {
      en: 'Do your best sports commentator impression describing what happened this turn.',
      es: 'Imita a un comentarista deportivo narrando lo que pasó en este turno.',
      ar: 'قلّد معلّقاً رياضياً حماسياً يصف ما حدث في هذا الدور.',
      pl: 'Zrób najlepszą parodię komentatora sportowego opisującego tę turę.',
    },
    severity: 'light',
    durationSec: 25,
    requiresConfirmation: true,
  },
  {
    id: 'tw-p06',
    text: {
      en: 'Read aloud the 3rd emoji in your recent list and invent a dramatic backstory for it.',
      es: 'Di el tercer emoji de tus recientes e inventa una historia dramática sobre él.',
      ar: 'اقرأ ثالث رمز تعبيري في قائمتك الأخيرة واخترع له قصة درامية.',
      pl: 'Podaj 3. emoji z listy ostatnich i wymyśl dla niego dramatyczną historię.',
    },
    severity: 'light',
    durationSec: 30,
    requiresConfirmation: true,
  },
  {
    id: 'tw-p07',
    text: {
      en: 'Hold a straight face for 20 seconds while the other players try to make you laugh.',
      es: 'Mantén la cara seria durante 20 segundos mientras los demás intentan hacerte reír.',
      ar: 'حافظ على ملامح جادة لمدة 20 ثانية بينما يحاول الآخرون إضحاكك.',
      pl: 'Utrzymaj kamienną twarz przez 20 sekund, gdy inni próbują Cię rozśmieszyć.',
    },
    severity: 'medium',
    durationSec: 20,
    requiresConfirmation: true,
  },
  {
    id: 'tw-p08',
    text: {
      en: 'Confess one harmless guilty pleasure you usually never admit out loud.',
      es: 'Confiesa un placer culposo inofensivo que normalmente no admites en voz alta.',
      ar: 'اعترف بعادة ممتعة وبسيطة لا تعترف بها عادةً بصوت عالٍ.',
      pl: 'Przyznaj się do jednej niewinnej przyjemności, do której zwykle się nie przyznajesz.',
    },
    severity: 'spicy',
    durationSec: 30,
    requiresConfirmation: true,
  },
  {
    id: 'tw-p09',
    text: {
      en: 'Type or say a 1-sentence acceptance speech for winning "Most Dramatic Player".',
      es: 'Da un discurso de una frase por ganar el premio al "Jugador Más Dramático".',
      ar: 'ألقِ خطاب فوز من جملة واحدة لجائزة "أكثر لاعب درامي".',
      pl: 'Wygłoś jednozdaniowe przemówienie po zdobyciu nagrody „Najbardziej dramatyczny gracz”.',
    },
    severity: 'medium',
    durationSec: 25,
    requiresConfirmation: true,
  },
  {
    id: 'tw-p10',
    text: {
      en: 'Record/say a royal proclamation introducing the Asker as the undisputed champion.',
      es: 'Anuncia en tono real que el Preguntador es el campeón indiscutible.',
      ar: 'أعلن بنبرة ملكية أن السائل هو البطل بلا منازع.',
      pl: 'Ogłoś królewskim tonem, że Pytający jest niekwestionowanym mistrzem.',
    },
    severity: 'spicy',
    durationSec: 20,
    requiresConfirmation: true,
  },
];

export const SPIN_DURATION_MS = 2800;
export const SUGGESTED_PROMPT_COUNT = 5;

export function normalizeTruthPrompt(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ł/g, 'l')
    .replace(/[¿?¡!؟.,؛;:"'«»„”()[\]{}-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getLocalizedField(value: LocalizedText | string, locale: AppLocale): string {
  if (typeof value === 'string') return value;
  return value[locale] || value.en;
}

export function initTruthWheelGame(playerCount: number): TruthWheelEngineState {
  const clamped = Math.max(2, Math.min(4, Math.floor(playerCount) || 2));
  return {
    phase: 'LOBBY',
    playerCount: clamped,
    turnIndex: 0,
    totalTurns: clamped === 2 ? 8 : clamped * 3,
    maxIntensity: 3,
    allowNSFW: false,
    answerTimeSec: 45,
    askerSeat: null,
    targetSeat: null,
    recentPairs: [],
    usedQuestionIds: [],
    usedQuestionIdsByTarget: {},
    usedCustomPromptsByTarget: {},
    usedPenaltyIds: [],
    wheelAngle: 0,
    spinDurationMs: SPIN_DURATION_MS,
    spinEndsAt: null,
    suggestedQuestionIds: [],
    activePrompt: null,
    answerEndsAt: null,
    lastAnswerNote: null,
    activePenaltyId: null,
    forfeitReason: null,
    forfeitStartedAt: null,
    forfeitsTaken: Array(clamped).fill(0),
    answersGiven: Array(clamped).fill(0),
    history: [],
    winnerSeat: null,
    lastAction: 'Ready to spin the Truth & Forfeit Wheel',
  };
}

function syncArrayLength(arr: number[], len: number): number[] {
  const out = [...arr];
  while (out.length < len) out.push(0);
  return out.slice(0, len);
}

function pickPair(state: TruthWheelEngineState): { askerSeat: number; targetSeat: number } {
  const n = Math.max(2, Math.min(4, state.playerCount));

  // 2-player edge case: cleanly alternate roles every turn
  if (n === 2) {
    const askerSeat = state.turnIndex % 2;
    const targetSeat = askerSeat === 0 ? 1 : 0;
    return { askerSeat, targetSeat };
  }

  // 3–4 players: pick ordered pair (asker !== target) avoiding recentPairs
  const allPairs: Array<{ askerSeat: number; targetSeat: number; key: string }> = [];
  for (let a = 0; a < n; a++) {
    for (let t = 0; t < n; t++) {
      if (a === t) continue;
      allPairs.push({ askerSeat: a, targetSeat: t, key: `${a}->${t}` });
    }
  }

  const recentSet = new Set(state.recentPairs);
  let pool = allPairs.filter((p) => !recentSet.has(p.key));
  if (pool.length === 0) {
    // Allow older pairs except the exact last pair
    const lastKey = state.recentPairs[state.recentPairs.length - 1];
    pool = allPairs.filter((p) => p.key !== lastKey);
  }
  const chosen = pool[Math.floor(Math.random() * pool.length)] || allPairs[0];
  return { askerSeat: chosen.askerSeat, targetSeat: chosen.targetSeat };
}

function getEligibleQuestions(state: TruthWheelEngineState): TruthWheelQuestion[] {
  const eligible = TRUTH_WHEEL_QUESTIONS.filter((q) => {
    if (q.awkwardnessLevel > state.maxIntensity) return false;
    if (q.isNSFW && !state.allowNSFW) return false;
    return true;
  });
  return eligible.length > 0 ? eligible : TRUTH_WHEEL_QUESTIONS.filter((q) => !q.isNSFW);
}

function getTargetUsedQuestionIds(state: TruthWheelEngineState, targetSeat: number): string[] {
  return state.usedQuestionIdsByTarget?.[targetSeat] || [];
}

function getTargetUsedCustomPrompts(state: TruthWheelEngineState, targetSeat: number): string[] {
  return state.usedCustomPromptsByTarget?.[targetSeat] || [];
}

function shuffleArray<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function pickSuggestedQuestionIds(
  state: TruthWheelEngineState,
  count = SUGGESTED_PROMPT_COUNT,
  options?: { avoidIds?: string[] }
): string[] {
  const poolSource = getEligibleQuestions(state);
  const desiredCount = Math.max(3, Math.min(5, count));
  const targetSeat = state.targetSeat;
  const targetUsedSet = new Set(
    targetSeat !== null ? getTargetUsedQuestionIds(state, targetSeat) : []
  );
  const globalUsedSet = new Set(state.usedQuestionIds);
  const avoidSet = new Set(options?.avoidIds || []);

  // Hard rule: exclude every question already asked to the current target player in this round.
  const unusedByTarget = poolSource.filter((q) => !targetUsedSet.has(q.id));

  // If the target has genuinely exhausted the entire deck, only then allow fallback excluding avoidIds.
  const basePool = unusedByTarget.length > 0 ? unusedByTarget : poolSource;

  // Prefer: (1) globally unused & not just shown, (2) globally unused,
  // (3) used by other players only & not just shown, (4) used by other players only.
  const tier1 = shuffleArray(basePool.filter((q) => !globalUsedSet.has(q.id) && !avoidSet.has(q.id)));
  const tier2 = shuffleArray(basePool.filter((q) => !globalUsedSet.has(q.id) && avoidSet.has(q.id)));
  const tier3 = shuffleArray(basePool.filter((q) => globalUsedSet.has(q.id) && !avoidSet.has(q.id)));
  const tier4 = shuffleArray(basePool.filter((q) => globalUsedSet.has(q.id) && avoidSet.has(q.id)));

  const tierOrder =
    avoidSet.size > 0
      ? [tier1, tier3, tier2, tier4]
      : [tier1, tier2, tier3, tier4];

  const ordered: TruthWheelQuestion[] = [];
  const seen = new Set<string>();
  for (const tier of tierOrder) {
    for (const q of tier) {
      if (seen.has(q.id)) continue;
      seen.add(q.id);
      ordered.push(q);
      if (ordered.length >= desiredCount) {
        return ordered.map((item) => item.id);
      }
    }
  }
  return ordered.map((item) => item.id);
}

function rollPenalty(state: TruthWheelEngineState): TruthWheelPenalty {
  const targetSeverity: TruthWheelSeverity[] =
    state.maxIntensity <= 2
      ? ['light']
      : state.maxIntensity === 3
        ? ['light', 'medium']
        : ['light', 'medium', 'spicy'];

  const eligible = TRUTH_WHEEL_PENALTIES.filter((p) => targetSeverity.includes(p.severity));
  const poolBase = eligible.length > 0 ? eligible : [...TRUTH_WHEEL_PENALTIES];
  const usedSet = new Set(state.usedPenaltyIds);
  let fresh = poolBase.filter((p) => !usedSet.has(p.id));
  if (fresh.length === 0) {
    state.usedPenaltyIds = [];
    fresh = poolBase;
  }
  const chosen = fresh[Math.floor(Math.random() * fresh.length)];
  state.usedPenaltyIds.push(chosen.id);
  return chosen;
}

function computeTargetWheelAngle(
  currentAngle: number,
  targetSeat: number,
  playerCount: number
): number {
  const n = Math.max(2, Math.min(4, playerCount));
  const sliceDeg = 360 / n;
  // Wedge center for seat i is at (i + 0.5) * sliceDeg clockwise from top pointer
  const desiredMod = ((360 - ((targetSeat + 0.5) * sliceDeg)) % 360 + 360) % 360;
  const currentMod = ((currentAngle % 360) + 360) % 360;
  let delta = desiredMod - currentMod;
  if (delta <= 0) delta += 360;
  // Add small safe jitter within 28% of wedge width so it still lands squarely inside the target segment
  const jitter = (Math.random() - 0.5) * (sliceDeg * 0.28);
  return currentAngle + 360 * 5 + delta + jitter;
}

function triggerForfeit(
  state: TruthWheelEngineState,
  reason: 'declined' | 'timeout',
  names: string[],
  now: number
): void {
  const penalty = rollPenalty(state);
  state.phase = 'FORFEIT_PHASE';
  state.activePenaltyId = penalty.id;
  state.forfeitReason = reason;
  state.forfeitStartedAt = now;
  state.answerEndsAt = null;
  const targetSeat = state.targetSeat ?? 0;
  state.forfeitsTaken = syncArrayLength(state.forfeitsTaken, state.playerCount);
  state.forfeitsTaken[targetSeat] = (state.forfeitsTaken[targetSeat] || 0) + 1;
  const targetName = names[targetSeat] || `P${targetSeat + 1}`;
  state.lastAction =
    reason === 'timeout'
      ? `${targetName} timed out — Forfeit assigned!`
      : `${targetName} declined — Forfeit assigned!`;
}

function finalizeTurnHistory(
  state: TruthWheelEngineState,
  outcome: 'answered' | 'forfeit',
  names: string[]
): void {
  const askerSeat = state.askerSeat ?? 0;
  const targetSeat = state.targetSeat ?? 1;
  const promptText = state.activePrompt
    ? getLocalizedField(state.activePrompt.text, 'en')
    : 'Truth prompt';
  const penalty = state.activePenaltyId
    ? TRUTH_WHEEL_PENALTIES.find((p) => p.id === state.activePenaltyId)
    : undefined;
  state.history.unshift({
    id: `tw-h-${state.turnIndex}-${Date.now()}`,
    turn: state.turnIndex + 1,
    askerSeat,
    targetSeat,
    askerName: names[askerSeat] || `P${askerSeat + 1}`,
    targetName: names[targetSeat] || `P${targetSeat + 1}`,
    promptText,
    outcome,
    penaltyText: outcome === 'forfeit' && penalty ? penalty.text.en : undefined,
  });
  if (state.history.length > 20) state.history.pop();
}

export function applyTruthWheelAction(
  state: TruthWheelEngineState,
  seat: number,
  action: TruthWheelActionInput,
  names: string[],
  now: number,
  options?: { isHost?: boolean; isLocalPassPlay?: boolean }
): boolean {
  const n = Math.max(2, Math.min(4, names.length || state.playerCount));
  state.playerCount = n;
  state.forfeitsTaken = syncArrayLength(state.forfeitsTaken, n);
  state.answersGiven = syncArrayLength(state.answersGiven, n);

  const canActAsSeat = (requiredSeat: number | null) =>
    Boolean(options?.isLocalPassPlay) || seat === requiredSeat;

  if (action.kind === 'truthwheel:configure') {
    if (state.phase !== 'LOBBY' && !options?.isHost && !options?.isLocalPassPlay) return false;
    if (action.maxIntensity && action.maxIntensity >= 1 && action.maxIntensity <= 5) {
      state.maxIntensity = action.maxIntensity;
    }
    if (typeof action.allowNSFW === 'boolean') {
      state.allowNSFW = action.allowNSFW;
    }
    if (typeof action.totalTurns === 'number' && Number.isFinite(action.totalTurns)) {
      state.totalTurns = Math.max(2, Math.min(20, Math.round(action.totalTurns)));
    }
    if (typeof action.answerTimeSec === 'number' && Number.isFinite(action.answerTimeSec)) {
      state.answerTimeSec = Math.max(15, Math.min(120, Math.round(action.answerTimeSec)));
    }
    state.lastAction = `Intensity set to level ${state.maxIntensity}${state.allowNSFW ? ' (Mature on)' : ''}`;
    return true;
  }

  if (action.kind === 'truthwheel:start' || action.kind === 'truthwheel:spin') {
    if (state.phase !== 'LOBBY' && state.phase !== 'TURN_END') return false;
    if (state.winnerSeat !== null) return false;
    if (state.turnIndex >= state.totalTurns) {
      // Determine winner (most truths answered, fewest forfeits)
      let bestSeat = 0;
      let bestScore = -Infinity;
      for (let s = 0; s < n; s++) {
        const score = (state.answersGiven[s] || 0) * 2 - (state.forfeitsTaken[s] || 0);
        if (score > bestScore) {
          bestScore = score;
          bestSeat = s;
        }
      }
      state.winnerSeat = bestSeat;
      state.lastAction = `Session complete! ${names[bestSeat] || `P${bestSeat + 1}`} wins!`;
      return true;
    }

    const { askerSeat, targetSeat } = pickPair(state);
    state.askerSeat = askerSeat;
    state.targetSeat = targetSeat;
    state.recentPairs.push(`${askerSeat}->${targetSeat}`);
    const maxRecent = Math.max(1, n * (n - 1) - 1);
    if (state.recentPairs.length > maxRecent) state.recentPairs.shift();

    state.wheelAngle = computeTargetWheelAngle(state.wheelAngle, targetSeat, n);
    state.phase = 'SPINNING';
    state.spinEndsAt = now + state.spinDurationMs;
    state.suggestedQuestionIds = [];
    state.activePrompt = null;
    state.answerEndsAt = null;
    state.lastAnswerNote = null;
    state.activePenaltyId = null;
    state.forfeitReason = null;
    state.forfeitStartedAt = null;
    state.lastAction = 'Spinning the Truth & Forfeit Wheel...';
    return true;
  }

  if (action.kind === 'truthwheel:openPrompts') {
    if (state.phase !== 'PAIR_RESOLVED') return false;
    if (!canActAsSeat(state.askerSeat) && !options?.isHost) return false;
    state.suggestedQuestionIds = pickSuggestedQuestionIds(state, SUGGESTED_PROMPT_COUNT);
    state.phase = 'PROMPT_SELECTION';
    state.lastAction = `${names[state.askerSeat ?? 0] || 'Asker'} is picking a question`;
    return true;
  }

  if (action.kind === 'truthwheel:refreshPrompts') {
    if (state.phase !== 'PROMPT_SELECTION') return false;
    if (!canActAsSeat(state.askerSeat)) return false;
    state.suggestedQuestionIds = pickSuggestedQuestionIds(state, SUGGESTED_PROMPT_COUNT, {
      avoidIds: state.suggestedQuestionIds,
    });
    state.lastAction = 'Fresh prompt suggestions dealt';
    return true;
  }

  if (action.kind === 'truthwheel:selectPrompt') {
    if (state.phase !== 'PROMPT_SELECTION') return false;
    if (!canActAsSeat(state.askerSeat)) return false;
    const q = TRUTH_WHEEL_QUESTIONS.find((item) => item.id === action.questionId);
    if (!q) return false;
    if (!state.allowNSFW && q.isNSFW) return false;
    if (q.awkwardnessLevel > state.maxIntensity) return false;
    const targetSeat = state.targetSeat ?? 1;
    if (!state.usedQuestionIdsByTarget) state.usedQuestionIdsByTarget = {};
    const targetUsed = state.usedQuestionIdsByTarget[targetSeat] || [];
    // Never allow repeating a curated question to the same player within a round
    const eligibleCount = getEligibleQuestions(state).length;
    if (targetUsed.includes(q.id) && targetUsed.length < eligibleCount) {
      return false;
    }
    if (!state.usedQuestionIds.includes(q.id)) state.usedQuestionIds.push(q.id);
    if (!targetUsed.includes(q.id)) {
      state.usedQuestionIdsByTarget[targetSeat] = [...targetUsed, q.id];
    }
    state.activePrompt = {
      id: q.id,
      text: q.text,
      category: q.category,
      awkwardnessLevel: q.awkwardnessLevel,
      tags: [...q.tags],
      isNSFW: q.isNSFW,
    };
    state.phase = 'ANSWER_PHASE';
    state.answerEndsAt = now + state.answerTimeSec * 1000;
    state.lastAction = `${names[targetSeat] || 'Target'} must answer or forfeit!`;
    return true;
  }

  if (action.kind === 'truthwheel:customPrompt') {
    if (state.phase !== 'PROMPT_SELECTION') return false;
    if (!canActAsSeat(state.askerSeat)) return false;
    const text = String(action.text || '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180);
    if (text.length < 4) return false;
    const targetSeat = state.targetSeat ?? 1;
    const norm = normalizeTruthPrompt(text);
    if (!norm) return false;
    if (!state.usedCustomPromptsByTarget) state.usedCustomPromptsByTarget = {};
    const targetCustomUsed = state.usedCustomPromptsByTarget[targetSeat] || [];
    // Reject duplicate custom question already asked to this same player in this round
    if (targetCustomUsed.includes(norm)) return false;
    // Also reject if the typed text exactly matches a curated question already asked to this target
    const targetUsedIds = new Set(getTargetUsedQuestionIds(state, targetSeat));
    const matchesUsedCurated = TRUTH_WHEEL_QUESTIONS.some(
      (q) =>
        targetUsedIds.has(q.id) &&
        (normalizeTruthPrompt(q.text.en) === norm ||
          normalizeTruthPrompt(q.text.es) === norm ||
          normalizeTruthPrompt(q.text.ar) === norm ||
          normalizeTruthPrompt(q.text.pl) === norm)
    );
    if (matchesUsedCurated) return false;
    state.usedCustomPromptsByTarget[targetSeat] = [...targetCustomUsed, norm];
    state.activePrompt = {
      id: `custom-${now}`,
      text,
      category: 'social',
      awkwardnessLevel: state.maxIntensity,
      tags: ['custom'],
      isNSFW: false,
      isCustom: true,
    };
    state.phase = 'ANSWER_PHASE';
    state.answerEndsAt = now + state.answerTimeSec * 1000;
    state.lastAction = `${names[state.askerSeat ?? 0] || 'Asker'} asked a custom question!`;
    return true;
  }

  if (action.kind === 'truthwheel:submitAnswer') {
    if (state.phase !== 'ANSWER_PHASE') return false;
    if (!canActAsSeat(state.targetSeat)) return false;
    const targetSeat = state.targetSeat ?? 1;
    const note = String(action.note || '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .trim()
      .slice(0, 220);
    state.lastAnswerNote = note || null;
    state.answersGiven[targetSeat] = (state.answersGiven[targetSeat] || 0) + 1;
    state.answerEndsAt = null;
    finalizeTurnHistory(state, 'answered', names);
    state.turnIndex += 1;
    state.phase = 'TURN_END';
    state.lastAction = `${names[targetSeat] || `P${targetSeat + 1}`} answered the truth!`;
    if (state.turnIndex >= state.totalTurns) {
      let bestSeat = 0;
      let bestScore = -Infinity;
      for (let s = 0; s < n; s++) {
        const sc = (state.answersGiven[s] || 0) * 2 - (state.forfeitsTaken[s] || 0);
        if (sc > bestScore) {
          bestScore = sc;
          bestSeat = s;
        }
      }
      state.winnerSeat = bestSeat;
      state.lastAction = `Session finished! ${names[bestSeat] || `P${bestSeat + 1}`} wins!`;
    }
    return true;
  }

  if (action.kind === 'truthwheel:decline') {
    if (state.phase !== 'ANSWER_PHASE') return false;
    if (!canActAsSeat(state.targetSeat)) return false;
    triggerForfeit(state, 'declined', names, now);
    return true;
  }

  if (action.kind === 'truthwheel:timeout') {
    if (state.phase !== 'ANSWER_PHASE') return false;
    if (state.answerEndsAt !== null && now < state.answerEndsAt) return false;
    triggerForfeit(state, 'timeout', names, now);
    return true;
  }

  if (action.kind === 'truthwheel:completeForfeit') {
    if (state.phase !== 'FORFEIT_PHASE') return false;
    if (!canActAsSeat(state.targetSeat) && !canActAsSeat(state.askerSeat) && !options?.isHost) {
      return false;
    }
    const targetSeat = state.targetSeat ?? 1;
    finalizeTurnHistory(state, 'forfeit', names);
    state.turnIndex += 1;
    state.phase = 'TURN_END';
    state.lastAction = `${names[targetSeat] || `P${targetSeat + 1}`} completed the forfeit!`;
    if (state.turnIndex >= state.totalTurns) {
      let bestSeat = 0;
      let bestScore = -Infinity;
      for (let s = 0; s < n; s++) {
        const sc = (state.answersGiven[s] || 0) * 2 - (state.forfeitsTaken[s] || 0);
        if (sc > bestScore) {
          bestScore = sc;
          bestSeat = s;
        }
      }
      state.winnerSeat = bestSeat;
      state.lastAction = `Session finished! ${names[bestSeat] || `P${bestSeat + 1}`} wins!`;
    }
    return true;
  }

  if (action.kind === 'truthwheel:nextTurn') {
    if (state.phase !== 'TURN_END') return false;
    if (state.winnerSeat !== null) return false;
    return applyTruthWheelAction(state, seat, { kind: 'truthwheel:spin' }, names, now, options);
  }

  return false;
}

export function stepTruthWheelState(
  state: TruthWheelEngineState,
  now: number,
  names: string[]
): boolean {
  let changed = false;
  if (state.phase === 'SPINNING' && state.spinEndsAt !== null && now >= state.spinEndsAt) {
    state.phase = 'PAIR_RESOLVED';
    state.spinEndsAt = null;
    const asker = names[state.askerSeat ?? 0] || `P${(state.askerSeat ?? 0) + 1}`;
    const target = names[state.targetSeat ?? 1] || `P${(state.targetSeat ?? 1) + 1}`;
    state.lastAction = `${asker} asks ${target}!`;
    changed = true;
  }
  if (state.phase === 'ANSWER_PHASE' && state.answerEndsAt !== null && now >= state.answerEndsAt) {
    triggerForfeit(state, 'timeout', names, now);
    changed = true;
  }
  return changed;
}

export function toTruthWheelView(
  state: TruthWheelEngineState,
  locale: AppLocale = 'en'
): TruthWheelViewState {
  const suggestedPrompts: TruthWheelPromptOption[] = state.suggestedQuestionIds
    .map((id) => TRUTH_WHEEL_QUESTIONS.find((q) => q.id === id))
    .filter((q): q is TruthWheelQuestion => Boolean(q))
    .map((q) => ({
      id: q.id,
      text: getLocalizedField(q.text, locale),
      category: q.category,
      awkwardnessLevel: q.awkwardnessLevel,
      tags: [...q.tags],
      isNSFW: q.isNSFW,
    }));

  const activePrompt: TruthWheelPromptOption | null = state.activePrompt
    ? {
        id: state.activePrompt.id,
        text: getLocalizedField(state.activePrompt.text, locale),
        category: state.activePrompt.category,
        awkwardnessLevel: state.activePrompt.awkwardnessLevel,
        tags: [...state.activePrompt.tags],
        isNSFW: state.activePrompt.isNSFW,
        isCustom: state.activePrompt.isCustom,
      }
    : null;

  const pen = state.activePenaltyId
    ? TRUTH_WHEEL_PENALTIES.find((p) => p.id === state.activePenaltyId)
    : null;

  const activePenalty: TruthWheelPenaltyView | null = pen
    ? {
        id: pen.id,
        text: getLocalizedField(pen.text, locale),
        severity: pen.severity,
        durationSec: pen.durationSec,
        requiresConfirmation: pen.requiresConfirmation,
      }
    : null;

  const turnSeat =
    state.phase === 'PROMPT_SELECTION' || state.phase === 'PAIR_RESOLVED'
      ? (state.askerSeat ?? 0)
      : state.phase === 'ANSWER_PHASE' || state.phase === 'FORFEIT_PHASE'
        ? (state.targetSeat ?? 1)
        : 0;

  const eligibleQuestions = getEligibleQuestions(state);
  const targetUsedIds = new Set(
    state.targetSeat !== null ? getTargetUsedQuestionIds(state, state.targetSeat) : []
  );
  const availablePromptsForTarget = eligibleQuestions.filter((q) => !targetUsedIds.has(q.id)).length;
  const targetUsedCustomPrompts =
    state.targetSeat !== null ? [...getTargetUsedCustomPrompts(state, state.targetSeat)] : [];

  return {
    phase: state.phase,
    turnSeat,
    playerCount: state.playerCount,
    turnIndex: state.turnIndex,
    totalTurns: state.totalTurns,
    maxIntensity: state.maxIntensity,
    allowNSFW: state.allowNSFW,
    answerTimeSec: state.answerTimeSec,
    askerSeat: state.askerSeat,
    targetSeat: state.targetSeat,
    wheelAngle: state.wheelAngle,
    spinDurationMs: state.spinDurationMs,
    spinEndsAt: state.spinEndsAt,
    suggestedPrompts,
    activePrompt,
    answerEndsAt: state.answerEndsAt,
    lastAnswerNote: state.lastAnswerNote,
    activePenalty,
    forfeitReason: state.forfeitReason,
    forfeitStartedAt: state.forfeitStartedAt,
    forfeitsTaken: [...state.forfeitsTaken],
    answersGiven: [...state.answersGiven],
    recentPairsCount: state.recentPairs.length,
    usedQuestionsCount: state.usedQuestionIds.length,
    availablePromptsForTarget,
    totalEligiblePrompts: eligibleQuestions.length,
    targetUsedCustomPrompts,
    history: [...state.history],
    winnerSeat: state.winnerSeat,
    lastAction: state.lastAction,
  };
}

export function chooseTruthWheelBotAction(
  state: TruthWheelEngineState,
  botSeat: number
): TruthWheelActionInput | null {
  if (state.winnerSeat !== null) return null;
  if (state.phase === 'PAIR_RESOLVED' && state.askerSeat === botSeat) {
    return { kind: 'truthwheel:openPrompts' };
  }
  if (state.phase === 'PROMPT_SELECTION' && state.askerSeat === botSeat) {
    const targetUsed = new Set(
      state.targetSeat !== null ? getTargetUsedQuestionIds(state, state.targetSeat) : []
    );
    const freshIds = state.suggestedQuestionIds.filter((id) => !targetUsed.has(id));
    const poolIds = freshIds.length > 0 ? freshIds : state.suggestedQuestionIds;
    if (poolIds.length > 0) {
      const picked = poolIds[Math.floor(Math.random() * poolIds.length)];
      return { kind: 'truthwheel:selectPrompt', questionId: picked };
    }
    return { kind: 'truthwheel:refreshPrompts' };
  }
  if (state.phase === 'ANSWER_PHASE' && state.targetSeat === botSeat) {
    // 25% chance bot declines to showcase the fun forfeit wheel!
    if (Math.random() < 0.25) {
      return { kind: 'truthwheel:decline' };
    }
    return { kind: 'truthwheel:submitAnswer', note: 'Fair enough — guilty as charged!' };
  }
  if (state.phase === 'FORFEIT_PHASE' && state.targetSeat === botSeat) {
    return { kind: 'truthwheel:completeForfeit' };
  }
  return null;
}
