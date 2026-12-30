import type { GameType } from '../shared/protocol';
import type { AppLocale } from './translations';

export interface HowToPlaySpecialItem {
  badge: string;
  title: string;
  description: string;
  tone: 'gold' | 'teal' | 'red' | 'slate';
}

export interface GameGuide {
  title: string;
  subtitle: string;
  goal: string;
  steps: string[];
  specialsTitle?: string;
  specials?: HowToPlaySpecialItem[];
  tips: string[];
  voiceCommands: string[];
}

export interface HowToPlayLabels {
  button: string;
  modalTitle: string;
  goalHeading: string;
  rulesHeading: string;
  tipsHeading: string;
  voiceHeading: string;
  readAloud: string;
  stopReading: string;
  gotIt: string;
  close: string;
  openForGame: (gameName: string) => string;
}

export const HOW_TO_PLAY_LABELS: Record<AppLocale, HowToPlayLabels> = {
  en: {
    button: 'How to Play',
    modalTitle: 'How to Play',
    goalHeading: 'Goal',
    rulesHeading: 'How a turn works',
    tipsHeading: 'Quick tips',
    voiceHeading: 'Voice commands',
    readAloud: 'Read Aloud',
    stopReading: 'Stop Reading',
    gotIt: 'Got It',
    close: 'Close',
    openForGame: (g) => `How to play ${g}`,
  },
  ar: {
    button: 'كيف تلعب',
    modalTitle: 'طريقة اللعب',
    goalHeading: 'الهدف',
    rulesHeading: 'كيف يسير الدور',
    tipsHeading: 'نصائح سريعة',
    voiceHeading: 'الأوامر الصوتية',
    readAloud: 'اقرأ بصوت عالٍ',
    stopReading: 'إيقاف القراءة',
    gotIt: 'فهمت',
    close: 'إغلاق',
    openForGame: (g) => `كيف تلعب ${g}`,
  },
  pl: {
    button: 'Jak grać',
    modalTitle: 'Jak grać',
    goalHeading: 'Cel gry',
    rulesHeading: 'Jak wygląda tura',
    tipsHeading: 'Szybkie wskazówki',
    voiceHeading: 'Komendy głosowe',
    readAloud: 'Czytaj na głos',
    stopReading: 'Zatrzymaj czytanie',
    gotIt: 'Rozumiem',
    close: 'Zamknij',
    openForGame: (g) => `Jak grać w ${g}`,
  },
  es: {
    button: 'Cómo jugar',
    modalTitle: 'Cómo jugar',
    goalHeading: 'Objetivo',
    rulesHeading: 'Cómo funciona un turno',
    tipsHeading: 'Consejos rápidos',
    voiceHeading: 'Comandos de voz',
    readAloud: 'Leer en voz alta',
    stopReading: 'Detener lectura',
    gotIt: 'Entendido',
    close: 'Cerrar',
    openForGame: (g) => `Cómo jugar a ${g}`,
  },
};

export const GAME_GUIDES: Record<AppLocale, Record<GameType, GameGuide>> = {
  en: {
    xo: {
      title: 'XO (Tic-Tac-Toe)',
      subtitle: 'Classic 3×3 strategy for 2 players',
      goal: 'Be the first player to line up 3 of your marks (X or O) horizontally, vertically, or diagonally.',
      steps: [
        'Player 1 uses gold X and moves first. Player 2 (or the bot) uses teal O.',
        'Tap any empty square on the 3×3 slate board to place your mark.',
        'Players take turns placing one mark per turn until someone wins or all 9 squares are filled.',
        'If all 9 squares are full with no three-in-a-row, the round ends in a draw.',
      ],
      tips: [
        'Grab the center square early — it belongs to 4 winning lines.',
        'Always watch for two opponent marks in a row and block the third square.',
        'Use arrow keys and Enter on keyboard to navigate cells easily.',
      ],
      voiceCommands: [
        '"center" or "five" to take the middle square',
        '"top left", "top right", "bottom left", "bottom right" (or numbers 1–9)',
        '"read board" to hear every square on the grid',
      ],
    },
    uno: {
      title: 'UNO',
      subtitle: 'Fast color & action card game for 2–4 players',
      goal: 'Be the first player to play all cards from your hand.',
      steps: [
        'Each player starts with 7 cards. One card is turned face up to start the discard pile.',
        'On your turn, play a card that matches the top card by color, number, or symbol — or play a Wild card.',
        'If you cannot play a matching card, tap the Draw pile to take one card. If it matches, you can play it; otherwise pass your turn.',
        'When you are down to your last card, tap UNO (or say "UNO") so everyone knows!',
      ],
      specialsTitle: 'Action & Wild Cards',
      specials: [
        {
          badge: '+2',
          title: 'Draw Two',
          description: 'The next player draws 2 cards and loses their turn.',
          tone: 'red',
        },
        {
          badge: '⊘',
          title: 'Skip',
          description: 'Skips the next player’s turn immediately.',
          tone: 'gold',
        },
        {
          badge: '⇄',
          title: 'Reverse',
          description: 'Reverses the play direction (acts like Skip in 2-player games).',
          tone: 'teal',
        },
        {
          badge: 'W',
          title: 'Wild / Wild +4',
          description: 'Play anytime to pick the active color. Wild +4 also makes the next player draw 4 cards.',
          tone: 'slate',
        },
      ],
      tips: [
        'Save Wild cards for moments when you have no matching color left.',
        'Watch opponents with 1 or 2 cards left and disrupt them with Skip or +2.',
      ],
      voiceCommands: [
        '"UNO" when you have one card left',
        '"draw" to pull a card from the deck',
        '"pass" to end your turn after drawing',
        '"read table" to hear the top card and your hand',
      ],
    },
    domino: {
      title: 'Double-Six Domino',
      subtitle: 'Classic ivory tile matching for 2–4 players',
      goal: 'Empty your hand of all domino tiles first — or hold the lowest pip total if the board becomes blocked.',
      steps: [
        'Each player starts with a hand of double-six tiles (each half shows 0 to 6 pips).',
        'The opening tile starts the chain on the mahogany table.',
        'On your turn, tap a highlighted tile whose pip number matches either the Left end or Right end of the chain.',
        'If a tile matches both ends, pick whether to place it on the Left or Right end.',
        'If no tile matches, draw from the boneyard until you can play. If the boneyard is empty, pass your turn.',
      ],
      specialsTitle: 'Winning a Round',
      specials: [
        {
          badge: '0',
          title: 'Empty Hand',
          description: 'Playing your final tile wins the round immediately.',
          tone: 'gold',
        },
        {
          badge: '≡',
          title: 'Blocked Board',
          description: 'If nobody can play or draw, all hands are counted and the lowest pip total wins.',
          tone: 'teal',
        },
      ],
      tips: [
        'Play high-pip tiles like 6–6 and 6–5 early so you don’t get stuck holding them if the game blocks.',
        'Doubles keep the same open number and help control the pace of the table.',
      ],
      voiceCommands: [
        '"draw" to pick a tile from the boneyard',
        '"pass" or "knock" when you cannot play',
        '"read table" to hear both open ends and your tiles',
      ],
    },
    lkarta: {
      title: 'Moroccan Cards (Lkarta · Hez 2)',
      subtitle: 'Traditional Moroccan card game for 2–4 players',
      goal: 'Be the first player to empty your hand of Moroccan cards.',
      steps: [
        'The deck uses the 4 classic Moroccan suits: Coins (Flous), Cups (Kass), Swords (Sayf), and Clubs (Zrawet).',
        'On your turn, play a card that matches the active suit or the rank (number) on top of the pile.',
        'Rank 7 can be played anytime as a Wild card to change the active suit to any suit you want.',
        'If you have no matching card, draw from the deck (or pass if you already drew and still cannot play).',
      ],
      specialsTitle: 'Special Moroccan Cards',
      specials: [
        {
          badge: '2',
          title: 'Hez 2 (Draw Two)',
          description: 'Makes the next player draw 2 cards and lose their turn.',
          tone: 'red',
        },
        {
          badge: '1',
          title: 'Ace (Skip)',
          description: 'Skips the next player’s turn so play jumps over them.',
          tone: 'gold',
        },
        {
          badge: '7',
          title: 'Seven (Wild Suit)',
          description: 'Play on top of any card and pick the new active suit (Flous, Kass, Sayf, or Zrawet).',
          tone: 'teal',
        },
      ],
      tips: [
        'Keep a 7 in reserve to escape bad suits or rescue yourself late in the round.',
        'Drop your 2 (Hez 2) right before an opponent who only has 1 or 2 cards left.',
      ],
      voiceCommands: [
        '"draw" or "hez" to draw a card from the pile',
        '"pass" to skip after drawing',
        '"read table" to hear the active suit and every card in your hand',
      ],
    },
    animals: {
      title: 'Animal Guessing Game (2 Players)',
      subtitle: 'Secret animal yes-or-no deduction game',
      goal: 'Player B wins by identifying Player A’s secretly selected animal using yes-or-no questions.',
      steps: [
        'Setup: Player A secretly selects one animal from the list or types any custom animal name (e.g., Cat).',
        'Player B submits a yes-or-no question (for example: "Does it have 4 legs?" or "Can it fly?").',
        'Player A responds honestly with "Yes" or "No".',
        'Repeat asking questions and narrowing down possibilities until Player B submits a guess with the animal name.',
        'Player B wins immediately upon correctly guessing Player A’s secret animal! Roles swap on rematch.',
      ],
      specialsTitle: 'Roles & Modes',
      specials: [
        {
          badge: 'A',
          title: 'Player A (Secret Keeper)',
          description: 'Chooses the secret animal and answers every question with Yes or No.',
          tone: 'gold',
        },
        {
          badge: 'B',
          title: 'Player B (Guesser)',
          description: 'Asks yes-or-no questions and submits guesses until finding the exact animal.',
          tone: 'teal',
        },
      ],
      tips: [
        'Start with broad yes-or-no questions (mammal, water, legs, pet) to cut possibilities in half fast.',
        'In Pass & Play mode on one device, use the Hide/Show toggle and pass curtain so Player B cannot peek.',
      ],
      voiceCommands: [
        '"yes" or "no" when answering as Player A',
        '"read table" to hear the latest question, answer, or your secret animal',
      ],
    },
    goalball: {
      title: 'Goalball (Audio Sports)',
      subtitle: 'Accessible stereo bell-ball duel — first to 5 goals',
      goal: 'Use your ears and timing to block the incoming bell ball and score 5 goals before your opponent.',
      steps: [
        'Listen closely with headphones or stereo speakers: left/right panning tells you the ball lane, and rising brightness tells you when the ball is approaching.',
        'Windows controls: W (Up/Forward), S (Down/Back), A (Left), D (Right), Space (Check current score), P (Pause), R (Restart), H (Audio guide).',
        'Smartphone controls: swipe with 1 finger up, down, left, or right anywhere on the court — or tap the large accessible directional buttons.',
        'Time your block as the ball approaches your crease. Moving wildly too early triggers a missed-block cue.',
        'Every successful block accelerates the ball! After any goal, the score is announced immediately and speed resets to normal. First to 5 goals wins immediately.',
      ],
      specialsTitle: 'Controls & Audio Cues',
      specials: [
        {
          badge: 'WASD',
          title: 'Windows Keyboard',
          description: 'W/S move forward/back, A/D switch lanes, Space announces the current score.',
          tone: 'teal',
        },
        {
          badge: '1-FINGER',
          title: 'Smartphone Swipes',
          description: 'Swipe up, down, left, or right with one finger for instant audio-confirmed moves.',
          tone: 'gold',
        },
      ],
      tips: [
        'Press "Test Audio Pan" before starting to confirm left, center, and right channels.',
        'Use Space anytime during play to hear the exact score and ball speed.',
      ],
      voiceCommands: [
        'Enable "Spoken cues on" for optional verbal approach callouts alongside spatial bell audio.',
      ],
    },
    tennis: {
      title: 'Grand Slam Tennis',
      subtitle: 'Accessible Center Court tennis — first to 3 games',
      goal: 'Use stereo audio and timing to rally across the net, outplay your opponent, and win 3 games first.',
      steps: [
        'Put on headphones or stereo speakers: left/right panning tracks the ball across the court, hard-court bounces pop cleanly, and racket hits tell you rally pace.',
        'Windows controls: A / D (or Left / Right arrows) slide along the baseline, W / Up / Space swings or serves, S / Down announces the score, P pauses, R restarts, H plays the umpire briefing.',
        'Smartphone controls: swipe left or right with 1 finger to move, and tap the court or swipe up with 1 finger to swing or serve — or use the large accessible buttons below the court.',
        'Classic tennis scoring applies: Love, 15, 30, 40, Deuce, Advantage, and Game. First player to win 3 games wins the match.',
        'A live chair umpire announces every point, game, and match winner directly to the stadium crowd.',
      ],
      specialsTitle: 'Controls & Audio Cues',
      specials: [
        {
          badge: 'A / D / SPACE',
          title: 'Windows Keyboard',
          description: 'A/D slide left and right, W/Space swings or serves, S calls the current score.',
          tone: 'teal',
        },
        {
          badge: '1-FINGER',
          title: 'Smartphone Touch',
          description: 'Swipe left/right with one finger to move; tap or swipe up to swing and serve.',
          tone: 'gold',
        },
      ],
      tips: [
        'Press "Stereo Check" before serving to verify left, center, and right stadium audio.',
        'Listen for the hard-court bounce pop and swing right as the ball reaches your baseline.',
      ],
      voiceCommands: [
        'Toggle "Umpire Voices On" to hear live chair umpire calls and crowd reactions.',
      ],
    },
    truthwheel: {
      title: 'Truth & Forfeit Wheel',
      subtitle: 'Social party game for 2 to 4 players',
      goal: 'Spin the wheel to pair an Asker and a Target. Answer honestly before the timer runs out, or accept a system-assigned forfeit.',
      steps: [
        'In the session lobby, pick an intensity / awkwardness level (1–5), turn count, and answer timer. Mature (18+) prompts stay off unless everyone agrees to toggle them on.',
        'Press Spin to rotate the circular wheel and lock in an Asker (amber) and a Target (teal). In 2-player mode, roles alternate cleanly every turn.',
        'The Asker chooses one of 4 curated prompts, shuffles for fresh suggestions, or writes a custom question.',
        'The Target answers before the countdown expires and presses "I Answered!" — or taps "Decline / Forfeit" to roll a penalty card.',
        'If a player declines or times out, a forfeit verdict appears with severity and an optional timer. Confirm once complete to advance to the next turn.',
      ],
      specialsTitle: 'Safety & Roles',
      specials: [
        {
          badge: 'ASKER',
          title: 'Asker (Amber)',
          description: 'Picks a curated prompt or writes a custom question for the Target.',
          tone: 'gold',
        },
        {
          badge: 'TARGET',
          title: 'Target (Teal)',
          description: 'Must answer honestly before time runs out or accept the forfeit verdict.',
          tone: 'teal',
        },
        {
          badge: 'SAFE',
          title: 'Content Filter',
          description: 'Keep intensity within agreed boundaries. 18+ prompts are off by default.',
          tone: 'red',
        },
      ],
      tips: [
        'Use the "Read aloud" button on any question or forfeit card to hear it spoken clearly.',
        'Anti-repeat tracking keeps pairs and suggested questions fresh throughout the session.',
      ],
      voiceCommands: [
        'Play online with friends or use Pass & Play for 2–4 players on one device.',
      ],
    },
  },
  ar: {
    xo: {
      title: 'إكس أو (XO)',
      subtitle: 'لعبة ذكاء كلاسيكية 3×3 للاعبين',
      goal: 'كن أول من يضع 3 من رموزه (X أو O) في صف واحد أفقياً أو عمودياً أو قطرياً.',
      steps: [
        'اللاعب الأول يلعب برمز X الذهبي ويبدأ أولاً. اللاعب الثاني (أو البوت) يلعب برمز O الفيروزي.',
        'اضغط على أي مربع فارغ في اللوحة لوضع رمزك.',
        'يتناوب اللاعبان الأدوار بوضع رمز واحد كل دور حتى يفوز أحدكما أو تمتلئ المربعات التسعة.',
        'إذا امتلأت جميع المربعات دون وجود 3 رموز متتالية، تنتهي الجولة بالتعادل.',
      ],
      tips: [
        'احجز مربع الوسط مبكراً لأنه يشارك في 4 خطوط فوز.',
        'راقب دائماً محاولات خصمك وقم بإغلاق المربع الثالث قبل أن يكمل صفه.',
        'يمكنك التنقل بالأسهم والضغط على Enter بلوحة المفاتيح.',
      ],
      voiceCommands: [
        'قل "الوسط" أو "خمسة" لاختيار المربع الأوسط',
        'قل "أعلى يسار"، "أعلى يمين"، "أسفل يسار" أو رقماً من 1 إلى 9',
        'قل "اقرأ الطاولة" لسماع حالة جميع المربعات',
      ],
    },
    uno: {
      title: 'أونو (UNO)',
      subtitle: 'لعبة بطاقات الألوان والأكشن لـ 2 إلى 4 لاعبين',
      goal: 'تخلّص من جميع البطاقات في يدك أولاً لتفوز بالجولة.',
      steps: [
        'يبدأ كل لاعب بـ 7 بطاقات، وتُكشف بطاقة واحدة في منتصف الطاولة.',
        'في دورك، العب بطاقة تطابق اللون أو الرقم أو الرمز للبطاقة العلوية — أو العب بطاقة الجوكر.',
        'إذا لم تجد بطاقة مطابقة، اسحب بطاقة من الكومة. إن كانت مطابقة يمكنك لعبها، وإلا مرر دورك.',
        'عندما تبقى معك بطاقة واحدة فقط، اضغط زر أونو أو قل "أونو".',
      ],
      specialsTitle: 'البطاقات الخاصة',
      specials: [
        {
          badge: '+2',
          title: 'سحب بطاقتين',
          description: 'تجعل اللاعب التالي يسحب بطاقتين ويفقد دوره.',
          tone: 'red',
        },
        {
          badge: '⊘',
          title: 'تخطي',
          description: 'تتجاوز دور اللاعب التالي مباشرة.',
          tone: 'gold',
        },
        {
          badge: '⇄',
          title: 'عكس الاتجاه',
          description: 'تعكس اتجاه اللعب بين اللاعبين (وتعمل كتخطي في لعبة لاعبين).',
          tone: 'teal',
        },
        {
          badge: 'W',
          title: 'تغيير اللون / +4',
          description: 'تُلعب في أي وقت لاختيار اللون الجديد، وبطاقة +4 تُجبر التالي على سحب 4 بطاقات.',
          tone: 'slate',
        },
      ],
      tips: [
        'احتفظ ببطاقات تغيير اللون لوقت الحاجة عندما لا يتوفر لديك اللون المطلوب.',
        'استخدم بطاقات التخطي و+2 ضد اللاعب الذي بقيت معه بطاقة واحدة.',
      ],
      voiceCommands: [
        'قل "أونو" عند بقاء بطاقة واحدة',
        'قل "اسحب" لأخذ بطاقة من الكومة',
        'قل "مرر" لإنهاء دورك بعد السحب',
        'قل "اقرأ الطاولة" لسماع البطاقة العلوية وأوراقك',
      ],
    },
    domino: {
      title: 'الدومينو (دبل ستة)',
      subtitle: 'مطابقة قطع العاج الكلاسيكية لـ 2 إلى 4 لاعبين',
      goal: 'تخلّص من جميع قطع الدومينو أولاً — أو امتلك أقل عدد من النقاط عند انغلاق اللعب.',
      steps: [
        'يبدأ كل لاعب بمجموعة من قطع الدومينو (كل نصف يحمل من 0 إلى 6 نقاط).',
        'تُوضع القطعة الأولى لبدء السلسلة على طاولة الخشب.',
        'في دورك، اضغط على قطعة متاحة تطابق الرقم المفتوح في الطرف الأيسر أو الطرف الأيمن.',
        'إذا كانت القطعة تطابق الطرفين معاً، اختر الطرف الذي تريد وضعها فيه.',
        'إن لم توجد قطعة مطابقة، اسحب من المخزون حتى تتمكن من اللعب، أو مرر دورك إن نفد المخزون.',
      ],
      specialsTitle: 'طرق الفوز بالجولة',
      specials: [
        {
          badge: '0',
          title: 'إنهاء اليد',
          description: 'وضع آخر قطعة لديك يمنحك الفوز فوراً.',
          tone: 'gold',
        },
        {
          badge: '≡',
          title: 'انغلاق الطاولة',
          description: 'إذا لم يستطع أحد اللعب أو السحب، يفوز صاحب أقل مجموع نقاط.',
          tone: 'teal',
        },
      ],
      tips: [
        'تخلص من القطع الثقيلة مثل 6–6 و6–5 مبكراً حتى لا ترفع مجموع نقاطك عند الانغلاق.',
        'القطع المزدوجة تساعدك على إبقاء الرقم المفتوح كما هو.',
      ],
      voiceCommands: [
        'قل "اسحب" لأخذ قطعة من المخزون',
        'قل "مرر" أو "دق" عندما لا تستطيع اللعب',
        'قل "اقرأ الطاولة" لسماع الطرفين المفتوحين وقطعك',
      ],
    },
    lkarta: {
      title: 'الكارطة المغربية (هز 2)',
      subtitle: 'اللعبة المغربية التقليدية لـ 2 إلى 4 لاعبين',
      goal: 'كن أول من ينهي جميع أوراق الكارطة في يده.',
      steps: [
        'تعتمد الكارطة المغربية على 4 رموز: الفلوس (الذهب)، الكأس، السيف، والزراوط.',
        'في دورك، العب ورقة تطابق الرمز الفعّال أو الرقم الموجود فوق الطاولة.',
        'الورقة رقم 7 تُلعب في أي وقت وتسمح لك بتغيير الرمز الفعّال إلى ما تريد.',
        'إذا لم تملك ورقة مطابقة، اسحب من الكومة أو مرر دورك بعد السحب.',
      ],
      specialsTitle: 'الأوراق الخاصة في الكارطة',
      specials: [
        {
          badge: '2',
          title: 'هز 2',
          description: 'تُجبر اللاعب التالي على سحب ورقتين وتفويت دوره.',
          tone: 'red',
        },
        {
          badge: '1',
          title: 'الآس (تخطي)',
          description: 'تتخطى دور اللاعب التالي مباشرة.',
          tone: 'gold',
        },
        {
          badge: '7',
          title: 'السبعة (تغيير الرمز)',
          description: 'تُلعب فوق أي ورقة لتغيير الرمز إلى الفلوس أو الكأس أو السيف أو الزراوط.',
          tone: 'teal',
        },
      ],
      tips: [
        'احتفظ بورقة 7 لتغيير الرمز في اللحظة الحاسمة.',
        'العب ورقة 2 (هز 2) قبل اللاعب الذي أوشك على إنهاء أوراقه.',
      ],
      voiceCommands: [
        'قل "اسحب" أو "هز" لسحب ورقة',
        'قل "مرر" لتخطي الدور بعد السحب',
        'قل "اقرأ الطاولة" لسماع الرمز الفعّال وأوراقك',
      ],
    },
    animals: {
      title: 'لعبة تخمين الحيوان (لاعبان)',
      subtitle: 'أسئلة نعم أو لا لاكتشاف الحيوان السري',
      goal: 'يفوز اللاعب ب عندما يخمّن الحيوان السري الذي اختاره اللاعب أ باستخدام أسئلة إجابتها نعم أو لا.',
      steps: [
        'التجهيز: يختار اللاعب أ حيواناً واحداً سرياً من القائمة أو يكتب أي حيوان (مثل: قطة).',
        'يطرح اللاعب ب سؤالاً إجابته نعم أو لا (مثال: "هل لديه 4 أرجل؟" أو "هل يستطيع الطيران؟").',
        'يجيب اللاعب أ بـ "نعم" أو "لا".',
        'تتكرر الأسئلة والإجابات حتى يكتب اللاعب ب تخمينه لاسم الحيوان.',
        'يفوز اللاعب ب فوراً عند تخمين الحيوان الصحيح! وتتبادل الأدوار في الجولة التالية.',
      ],
      specialsTitle: 'الأدوار',
      specials: [
        {
          badge: 'أ',
          title: 'اللاعب أ (صاحب السر)',
          description: 'يختار الحيوان السري ويجيب على كل سؤال بـ نعم أو لا.',
          tone: 'gold',
        },
        {
          badge: 'ب',
          title: 'اللاعب ب (المخمّن)',
          description: 'يطرح أسئلة نعم أو لا ويخمّن حتى يعثر على الحيوان الصحيح.',
          tone: 'teal',
        },
      ],
      tips: [
        'ابدأ بأسئلة عامة (هل هو من الثدييات؟ هل يعيش في الماء؟) لتقليص الاحتمالات بسرعة.',
        'في وضع اللعب على نفس الجهاز، استخدم زر الإخفاء وشاشة التمرير للحفاظ على سرية الحيوان.',
      ],
      voiceCommands: [
        'قل "نعم" أو "لا" عند الإجابة كاللاعب أ',
        'قل "اقرأ الطاولة" لسماع آخر سؤال أو إجابة',
      ],
    },
    goalball: {
      title: 'Goalball (كرة الهدف الصوتية)',
      subtitle: 'رياضة صوتية مجسمة للمكفوفين — أول من يسجل 5 أهداف',
      goal: 'اعتمد على السمع والتوقيت الدقيق لصد كرة الجرس وتسجيل 5 أهداف قبل خصمك.',
      steps: [
        'استخدم سماعات الأذن لسماع اتجاه الكرة (يسار، وسط، يمين) وتمييز اقترابها من ابتعادها عبر الصوت.',
        'تحكم ويندوز: W للأعلى، S للأسفل، A لليسار، D لليمين، Space لمعرفة النتيجة، P إيقاف مؤقت، R إعادة، H دليل الصوت.',
        'تحكم الهواتف: اسحب بإصبع واحد للأعلى أو الأسفل أو اليسار أو اليمين في أي مكان بالملعب، أو استخدم الأزرار الكبيرة المتاحة لقارئ الشاشة.',
        'يجب توقيت الصد عند اقتراب الكرة من منطقتك؛ التحرك المبكر جداً يصدر صوت خطأ.',
        'كل تصدٍ ناجح يسرّع الكرة! وعند تسجيل هدف تُعلن النتيجة فوراً وتُعاد السرعة للوضع الطبيعي. أول لاعب يصل إلى 5 أهداف يفوز فوراً.',
      ],
      specialsTitle: 'التحكم والصوت',
      specials: [
        {
          badge: 'WASD',
          title: 'لوحة مفاتيح ويندوز',
          description: 'W/S للتقدم والرجوع، A/D لليسار واليمين، Space لسماع النتيجة.',
          tone: 'teal',
        },
        {
          badge: 'إصبع واحد',
          title: 'إيماءات الهاتف',
          description: 'اسحب بإصبع واحد في الاتجاهات الأربعة مع تأكيد صوتي فوري.',
          tone: 'gold',
        },
      ],
      tips: [
        'اضغط "اختبار الصوت المجسم" قبل اللعب للتأكد من توزيع اليسار والوسط واليمين.',
        'اضغط Space في أي وقت لسماع النتيجة والسرعة الحالية.',
      ],
      voiceCommands: [
        'فعّل "الإرشاد الصوتي" لسماع تنبيهات لفظية مع صوت الجرس المجسم.',
      ],
    },
    tennis: {
      title: 'تنس البطولة الكبرى',
      subtitle: 'مباراة تنس صوتية وبصرية واقعية — أول من يفوز بـ 3 أشواط',
      goal: 'اعتمد على الصوت المجسم والتوقيت لصد الكرة وإرسالها فوق الشبكة والفوز بثلاثة أشواط قبل خصمك.',
      steps: [
        'استخدم سماعات الأذن لسماع حركة الكرة من اليسار إلى اليمين وصوت ارتدادها على الأرض الصلبة وضربات المضرب.',
        'تحكم ويندوز: A / D (أو الأسهم يسار/يمين) للتحرك، W / سهم للأعلى / Space للضرب والإرسال، S أو سهم للأسفل لمعرفة النتيجة، P إيقاف مؤقت، R إعادة، H تعليمات الحكم.',
        'تحكم الهواتف: اسحب بإصبع واحد لليسار أو اليمين للتحرك، واضغط أو اسحب للأعلى بإصبع واحد للضرب والإرسال، أو استخدم الأزرار الكبيرة أسفل الملعب.',
        'تُحتسب النقاط بنظام التنس الكلاسيكي: صفر، 15، 30، 40، تعادل (Deuce)، أفضلية (Advantage)، ثم شوط. أول لاعب يفوز بـ 3 أشواط يفوز بالمباراة.',
        'يعلن حكم الكرسي كل نقطة وشوط وفائز بالمباراة مباشرة أمام الجمهور.',
      ],
      specialsTitle: 'التحكم والصوت',
      specials: [
        {
          badge: 'A / D / SPACE',
          title: 'لوحة مفاتيح ويندوز',
          description: 'A/D للتحرك يميناً ويساراً، W/Space للضرب والإرسال، S لسماع النتيجة.',
          tone: 'teal',
        },
        {
          badge: 'إصبع واحد',
          title: 'إيماءات الهاتف',
          description: 'اسحب بإصبع واحد لليسار أو اليمين للتحرك، واضغط أو اسحب للأعلى للضرب والإرسال.',
          tone: 'gold',
        },
      ],
      tips: [
        'اضغط "فحص الصوت المجسم" قبل الإرسال للتأكد من توزيع اليسار والوسط واليمين.',
        'استمع لصوت ارتداد الكرة واضرب عند وصولها إلى خطك الخلفي.',
      ],
      voiceCommands: [
        'فعّل "صوت الحكم" لسماع نداءات حكم الكرسي وتفاعل الجمهور المباشر.',
      ],
    },
    truthwheel: {
      title: 'عجلة الصراحة والعقاب',
      subtitle: 'لعبة جماعية من 2 إلى 4 لاعبين',
      goal: 'دوّر العجلة لاختيار سائل وهدف. أجب بصراحة قبل انتهاء الوقت أو تقبّل بطاقة العقاب.',
      steps: [
        'في بداية الجلسة اختر مستوى الجرأة (1 إلى 5) وعدد الأدوار ووقت الإجابة. الأسئلة الجريئة (+18) مغلقة افتراضياً.',
        'اضغط تدوير لاختيار السائل (باللون الذهبي) والهدف (باللون الفيروزي). في وضع لاعبين تتبدل الأدوار تلقائياً كل دور.',
        'يختار السائل سؤالاً من 4 اقتراحات، أو يبدّل الاقتراحات، أو يكتب سؤالاً خاصاً.',
        'يجيب الهدف قبل انتهاء العد التنازلي ثم يضغط "أجبت!" أو يضغط "رفض / قبول العقاب".',
        'عند الرفض أو انتهاء الوقت تظهر بطاقة عقاب مع مؤقت اختياري، وبعد تنفيذها ينتقل اللعب للدور التالي.',
      ],
      specialsTitle: 'الأدوار والأمان',
      specials: [
        {
          badge: 'السائل',
          title: 'السائل (ذهبي)',
          description: 'يختار سؤالاً مقترحاً أو يكتب سؤالاً مخصصاً للهدف.',
          tone: 'gold',
        },
        {
          badge: 'الهدف',
          title: 'الهدف (فيروزي)',
          description: 'يجيب قبل انتهاء الوقت أو ينفذ العقاب المخصص.',
          tone: 'teal',
        },
        {
          badge: 'أمان',
          title: 'فلتر المحتوى',
          description: 'اضبط مستوى الإحراج كما يناسب الجميع. محتوى +18 معطّل افتراضياً.',
          tone: 'red',
        },
      ],
      tips: [
        'اضغط "قراءة بصوت عالٍ" لسماع أي سؤال أو عقاب بوضوح بلغتك.',
        'يمنع النظام تكرار نفس الأسئلة والثنائيات خلال الجلسة.',
      ],
      voiceCommands: [
        'العب أونلاين مع الأصدقاء أو على جهاز واحد من 2 إلى 4 لاعبين.',
      ],
    },
  },
  pl: {
    xo: {
      title: 'XO (Kółko i Krzyżyk)',
      subtitle: 'Klasyczna gra 3×3 dla 2 graczy',
      goal: 'Jako pierwszy ułóż 3 swoje symbole (X lub O) w jednej linii — poziomo, pionowo lub po skosie.',
      steps: [
        'Gracz 1 gra złotym X i zaczyna pierwszy. Gracz 2 (lub bot) gra turkusowym O.',
        'Dotknij dowolnego pustego pola na planszy 3×3, aby postawić swój symbol.',
        'Gracze wykonują ruchy na zmianę, aż ktoś ułoży linię lub wszystkie 9 pól będzie zajętych.',
        'Jeśli nikt nie ułoży 3 symboli w linii, runda kończy się remisem.',
      ],
      tips: [
        'Zajmij środek jak najwcześniej — należy do 4 linii zwycięstwa.',
        'Zawsze blokuj przeciwnika, gdy ma dwa symbole w jednym rzędzie.',
        'Możesz używać klawiszy strzałek i Enter na klawiaturze.',
      ],
      voiceCommands: [
        '„środek” lub „pięć”, aby zająć środkowe pole',
        '„góra lewo”, „góra prawo”, „dół lewo” lub numery 1–9',
        '„przeczytaj stół”, aby usłyszeć stan planszy',
      ],
    },
    uno: {
      title: 'UNO',
      subtitle: 'Szybka gra karciana dla 2–4 graczy',
      goal: 'Jako pierwszy pozbądź się wszystkich kart z ręki.',
      steps: [
        'Każdy gracz dostaje na start 7 kart, a jedna karta rozpoczyna stos odrzuconych.',
        'W swojej turze zagraj kartę pasującą kolorem, liczbą lub symbolem — albo zagraj kartę Wild.',
        'Jeśli nie masz pasującej karty, dobierz jedną z talii. Jeśli pasuje, możesz ją zagrać, albo spasować.',
        'Gdy zostanie Ci ostatnia karta, kliknij UNO (lub powiedz „UNO”).',
      ],
      specialsTitle: 'Karty specjalne',
      specials: [
        {
          badge: '+2',
          title: 'Weź dwie',
          description: 'Następny gracz dobiera 2 karty i traci kolejkę.',
          tone: 'red',
        },
        {
          badge: '⊘',
          title: 'Postój (Skip)',
          description: 'Pomija turę następnego gracza.',
          tone: 'gold',
        },
        {
          badge: '⇄',
          title: 'Zmiana kierunku',
          description: 'Odwraca kolejność gry (przy 2 graczach działa jak Postój).',
          tone: 'teal',
        },
        {
          badge: 'W',
          title: 'Wybierz kolor / +4',
          description: 'Pozwala zmienić kolor w dowolnym momencie; +4 zmusza kolejnego gracza do dobrania 4 kart.',
          tone: 'slate',
        },
      ],
      tips: [
        'Zachowaj karty Wild na moment, gdy zabraknie Ci odpowiedniego koloru.',
        'Zatrzymuj graczy z 1–2 kartami przy pomocy kart +2 lub Postój.',
      ],
      voiceCommands: [
        '„UNO”, gdy masz jedną kartę',
        '„dobierz”, aby pociągnąć kartę',
        '„pasuj”, aby oddać turę po dobraniu',
        '„przeczytaj stół”, aby usłyszeć górną kartę i swoją rękę',
      ],
    },
    domino: {
      title: 'Domino (Podwójna Szóstka)',
      subtitle: 'Klasyczne kostki z kości słoniowej dla 2–4 graczy',
      goal: 'Pozbądź się wszystkich kostek jako pierwszy — albo miej najmniej oczek, gdy stół się zablokuje.',
      steps: [
        'Każdy gracz otrzymuje kostki o wartościach od 0 do 6 oczek na każdej połówce.',
        'Pierwsza kostka zaczyna łańcuch na mahoniowym stole.',
        'W swojej turze wybierz podświetloną kostkę, która pasuje do lewego lub prawego końca łańcucha.',
        'Jeśli kostka pasuje do obu końców, wybierz stronę: Lewy lub Prawy.',
        'Gdy nic nie pasuje, dobieraj z puli rezerwowej. Jeśli pula jest pusta, spasuj.',
      ],
      specialsTitle: 'Jak wygrać rundę',
      specials: [
        {
          badge: '0',
          title: 'Pusta ręka',
          description: 'Wyłożenie ostatniej kostki od razu daje wygraną.',
          tone: 'gold',
        },
        {
          badge: '≡',
          title: 'Blokada stołu',
          description: 'Gdy nikt nie może zagrać ani dobrać, wygrywa najmniejsza suma oczek.',
          tone: 'teal',
        },
      ],
      tips: [
        'Pozbywaj się ciężkich kostek jak 6–6 i 6–5 na początku gry.',
        'Dublet utrzymuje tę samą otwartą wartość i pozwala kontrolować tempo.',
      ],
      voiceCommands: [
        '„dobierz”, aby wziąć kostkę z puli',
        '„pasuj”, gdy nie masz ruchu',
        '„przeczytaj stół”, aby usłyszeć końce łańcucha i swoje kostki',
      ],
    },
    lkarta: {
      title: 'Marokańskie Karty (Lkarta · Hez 2)',
      subtitle: 'Tradycyjna marokańska gra karciana dla 2–4 graczy',
      goal: 'Jako pierwszy wyłóż wszystkie swoje karty.',
      steps: [
        'Talia ma 4 tradycyjne marokańskie kolory: Monety (Flous), Puchary (Kass), Miecze (Sayf) i Maczugi (Zrawet).',
        'W swojej turze zagraj kartę pasującą kolorem lub figurą (numerem) do wierzchniej karty.',
        'Siódemkę (7) można zagrać w dowolnym momencie, aby zmienić aktywny kolor.',
        'Jeśli nie masz pasującej karty, dobierz z talii lub spasuj po dobraniu.',
      ],
      specialsTitle: 'Specjalne karty marokańskie',
      specials: [
        {
          badge: '2',
          title: 'Hez 2 (Weź dwie)',
          description: 'Następny gracz dobiera 2 karty i traci kolejkę.',
          tone: 'red',
        },
        {
          badge: '1',
          title: 'As (Postój)',
          description: 'Pomija turę następnego gracza.',
          tone: 'gold',
        },
        {
          badge: '7',
          title: 'Siódemka (Zmiana koloru)',
          description: 'Można zagrać na dowolną kartę i wybrać nowy kolor.',
          tone: 'teal',
        },
      ],
      tips: [
        'Trzymaj siódemkę w zapasie na trudną sytuację pod koniec rundy.',
        'Zagrywaj dwójkę (Hez 2), gdy kolejny gracz ma już mało kart.',
      ],
      voiceCommands: [
        '„dobierz”, aby wziąć kartę z talii',
        '„pasuj”, aby oddać turę po dobraniu',
        '„przeczytaj stół”, aby usłyszeć kolor i swoje karty',
      ],
    },
    animals: {
      title: 'Zgadywanie Zwierząt (2 graczy)',
      subtitle: 'Gra w pytania tak lub nie o sekretne zwierzę',
      goal: 'Gracz B wygrywa, odgadując zwierzę potajemnie wybrane przez Gracza A.',
      steps: [
        'Przygotowanie: Gracz A potajemnie wybiera jedno zwierzę z listy lub wpisuje własną nazwę (np. kot).',
        'Gracz B zadaje pytanie typu tak lub nie (np. „Czy ma 4 nogi?” albo „Czy potrafi latać?”).',
        'Gracz A odpowiada „Tak” lub „Nie”.',
        'Gracze powtarzają ten cykl, aż Gracz B poda nazwę zwierzęcia.',
        'Gracz B wygrywa natychmiast po poprawnym odgadnięciu! W rewanżu role się zamieniają.',
      ],
      specialsTitle: 'Role',
      specials: [
        {
          badge: 'A',
          title: 'Gracz A (Strażnik sekretu)',
          description: 'Wybiera sekretne zwierzę i odpowiada na pytania Tak lub Nie.',
          tone: 'gold',
        },
        {
          badge: 'B',
          title: 'Gracz B (Zgadujący)',
          description: 'Zadaje pytania tak/nie i zgaduje nazwę sekretnego zwierzęcia.',
          tone: 'teal',
        },
      ],
      tips: [
        'Zacznij od ogólnych pytań (ssak, woda, 4 nogi, zwierzę domowe), aby szybko zawęzić wybór.',
        'W trybie na jednym ekranie użyj przycisku Ukryj i ekranu przekazania telefonu.',
      ],
      voiceCommands: [
        '„tak” lub „nie”, gdy odpowiadasz jako Gracz A',
        '„przeczytaj stół”, aby usłyszeć ostatnie pytanie lub odpowiedź',
      ],
    },
    goalball: {
      title: 'Goalball (Sport dźwiękowy)',
      subtitle: 'Dostępny pojedynek stereo — pierwszy do 5 goli',
      goal: 'Kieruj się słuchem i wyczuciem czasu, aby bronić piłkę z dzwonkiem i zdobyć 5 goli przed rywalem.',
      steps: [
        'Załóż słuchawki: panorama lewo/środek/prawo wskazuje tor piłki, a wyższy i szybszy dźwięk oznacza zbliżanie się piłki.',
        'Windows: W (przód), S (tył), A (lewo), D (prawo), Spacja (wynik), P (pauza), R (restart), H (przewodnik audio).',
        'Smartfon: przesuń jednym palcem w górę, dół, lewo lub prawo albo użyj dużych przycisków dla czytnika ekranu.',
        'Liczy się właściwy moment obrony — zbyt wczesny ruch wywoła dźwięk błędu.',
        'Każda udana obrona przyspiesza piłkę! Po golu wynik jest ogłaszany natychmiast, a prędkość wraca do początkowej. Pierwszy do 5 goli wygrywa.',
      ],
      specialsTitle: 'Sterowanie i dźwięk',
      specials: [
        {
          badge: 'WASD',
          title: 'Klawiatura Windows',
          description: 'W/S przód/tył, A/D zmiana toru, Spacja ogłasza aktualny wynik.',
          tone: 'teal',
        },
        {
          badge: '1 PALEC',
          title: 'Gesty na telefonie',
          description: 'Przesuwaj jednym palcem w czterech kierunkach z potwierdzeniem dźwiękowym.',
          tone: 'gold',
        },
      ],
      tips: [
        'Naciśnij „Test stereo” przed startem, aby sprawdzić kanały lewo, środek i prawo.',
        'Spacja w każdej chwili odczytuje wynik oraz aktualną prędkość piłki.',
      ],
      voiceCommands: [
        'Włącz komunikaty głosowe, aby słyszeć krótkie podpowiedzi oprócz dźwięku dzwonka.',
      ],
    },
    tennis: {
      title: 'Tenis Wielkoszlemowy',
      subtitle: 'Dostępny mecz na korcie centralnym — pierwszy do 3 gemów',
      goal: 'Kieruj się dźwiękiem stereo i wyczuciem czasu, aby odbijać piłkę nad siatką i wygrać 3 gemy przed rywalem.',
      steps: [
        'Załóż słuchawki: panorama stereo śledzi lot piłki po korcie, a dźwięk odbicia od kortu twardego i rakiety pomaga wyczuć tempo wymiany.',
        'Windows: A / D (lub strzałki lewo/prawo) ruch po linii końcowej, W / góra / Spacja zamach i serwis, S / dół ogłoszenie wyniku, P pauza, R restart, H odprawa sędziego.',
        'Smartfon: przesuń jednym palcem w lewo lub w prawo, aby się ruszać, i dotknij kortu lub przesuń w górę jednym palcem, aby odbić albo zaserwować.',
        'Obowiązuje klasyczna punktacja tenisowa: 0, 15, 30, 40, równowaga, przewaga i gem. Pierwszy gracz z 3 wygranymi gemami wygrywa mecz.',
        'Sędzia na stołku na żywo ogłasza każdy punkt, gem i zwycięzcę meczu przed publicznością.',
      ],
      specialsTitle: 'Sterowanie i dźwięk',
      specials: [
        {
          badge: 'A / D / SPACE',
          title: 'Klawiatura Windows',
          description: 'A/D przesuwanie w lewo i prawo, W/Spacja zamach i serwis, S odczyt wyniku.',
          tone: 'teal',
        },
        {
          badge: '1 PALEC',
          title: 'Sterowanie na telefonie',
          description: 'Przesuwaj jednym palcem w lewo/prawo, aby biec; dotknij lub przesuń w górę, aby odbić.',
          tone: 'gold',
        },
      ],
      tips: [
        'Użyj przycisku „Test stereo” przed serwisem, aby sprawdzić lewy, środkowy i prawy kanał.',
        'Słuchaj odbicia od kortu i wykonaj zamach, gdy piłka zbliża się do Twojej linii.',
      ],
      voiceCommands: [
        'Włącz „Głos sędziego”, aby słyszeć komunikaty na żywo i reakcje stadionu.',
      ],
    },
    truthwheel: {
      title: 'Koło Prawdy i Kary',
      subtitle: 'Gra towarzyska dla 2–4 graczy',
      goal: 'Zakręć kołem, aby wylosować Pytającego i Cel. Odpowiedz szczerze przed końcem czasu albo przyjmij karę.',
      steps: [
        'Ustaw poziom intensywności (1–5), liczbę tur i czas na odpowiedź. Pytania 18+ są domyślnie wyłączone.',
        'Zakręć kołem, aby wylosować Pytającego (złoty) i Cel (turkusowy). Dla 2 graczy role zmieniają się co turę.',
        'Pytający wybiera jedno z 4 pytań, losuje nowe propozycje lub wpisuje własne pytanie.',
        'Cel odpowiada przed upływem czasu i klika „Odpowiedziane!” albo wybiera „Odmów / Kara”.',
        'Odmowa lub przekroczenie czasu uruchamia kartę kary. Po wykonaniu potwierdź, aby przejść dalej.',
      ],
      specialsTitle: 'Role i bezpieczeństwo',
      specials: [
        {
          badge: 'PYTAJĄCY',
          title: 'Pytający (złoty)',
          description: 'Wybiera pytanie lub zadaje własne.',
          tone: 'gold',
        },
        {
          badge: 'CEL',
          title: 'Cel (turkusowy)',
          description: 'Odpowiada na pytanie lub wykonuje karę.',
          tone: 'teal',
        },
        {
          badge: 'FILTR',
          title: 'Filtr treści',
          description: 'Dopasuj intensywność do grupy. Treści 18+ są domyślnie wyłączone.',
          tone: 'red',
        },
      ],
      tips: [
        'Użyj „Czytaj na głos”, aby odsłuchać pytanie lub karę.',
        'System zapobiega powtórzeniom par i pytań.',
      ],
      voiceCommands: [
        'Graj online ze znajomymi lub na jednym urządzeniu (2–4 graczy).',
      ],
    },
  },
  es: {
    xo: {
      title: 'XO (Tres en Raya)',
      subtitle: 'Estrategia clásica 3×3 para 2 jugadores',
      goal: 'Sé el primero en alinear 3 marcas (X u O) en horizontal, vertical o diagonal.',
      steps: [
        'El jugador 1 usa la X dorada y empieza primero. El jugador 2 (o el bot) usa la O turquesa.',
        'Toca cualquier casilla vacía en el tablero 3×3 para colocar tu marca.',
        'Alternad turnos colocando una marca por turno hasta que alguien gane o se llenen las 9 casillas.',
        'Si las 9 casillas se llenan sin tres en línea, la ronda termina en empate.',
      ],
      tips: [
        'Ocupa el centro pronto: pertenece a 4 líneas ganadoras.',
        'Vigila siempre si el rival tiene dos en línea y bloquea la tercera casilla.',
        'Usa las flechas y Enter en el teclado para moverte cómodamente.',
      ],
      voiceCommands: [
        '"centro" o "cinco" para ocupar la casilla central',
        '"arriba izquierda", "arriba derecha", "abajo izquierda", "abajo derecha" (o números 1–9)',
        '"leer tablero" para escuchar cada casilla',
      ],
    },
    uno: {
      title: 'UNO',
      subtitle: 'Juego rápido de colores y acción para 2–4 jugadores',
      goal: 'Sé el primero en jugar todas las cartas de tu mano.',
      steps: [
        'Cada jugador empieza con 7 cartas. Se voltea una carta para iniciar el descarte.',
        'En tu turno, juega una carta que coincida en color, número o símbolo, o juega un comodín.',
        'Si no puedes jugar ninguna carta, roba una del mazo. Si coincide, puedes jugarla; si no, pasa.',
        'Cuando te quede tu última carta, pulsa UNO (o di "UNO") para avisar a todos.',
      ],
      specialsTitle: 'Cartas especiales y comodines',
      specials: [
        {
          badge: '+2',
          title: 'Roba dos',
          description: 'El siguiente jugador roba 2 cartas y pierde su turno.',
          tone: 'red',
        },
        {
          badge: '⊘',
          title: 'Salto',
          description: 'Salta inmediatamente el turno del siguiente jugador.',
          tone: 'gold',
        },
        {
          badge: '⇄',
          title: 'Reversa',
          description: 'Invierte el sentido del juego (en 2 jugadores actúa como Salto).',
          tone: 'teal',
        },
        {
          badge: 'W',
          title: 'Comodín / +4',
          description: 'Juega en cualquier momento para elegir el color. +4 además hace robar 4 cartas.',
          tone: 'slate',
        },
      ],
      tips: [
        'Guarda los comodines para cuando no te quede ningún color coincidente.',
        'Frena a los rivales con 1 o 2 cartas usando Salto o +2.',
      ],
      voiceCommands: [
        '"UNO" cuando te quede una sola carta',
        '"robar" para tomar una carta del mazo',
        '"pasar" para terminar tu turno tras robar',
        '"leer mesa" para escuchar la carta superior y tu mano',
      ],
    },
    domino: {
      title: 'Dominó Doble Seis',
      subtitle: 'Clásico juego de fichas para 2–4 jugadores',
      goal: 'Coloca todas tus fichas primero, o ten la suma de puntos más baja si se bloquea la mesa.',
      steps: [
        'Cada jugador empieza con fichas del doble seis (de 0 a 6 puntos por mitad).',
        'La ficha inicial abre la cadena sobre la mesa.',
        'En tu turno, toca una ficha resaltada que coincida con el extremo izquierdo o derecho.',
        'Si encaja en ambos extremos, elige si ponerla a la izquierda o a la derecha.',
        'Si no tienes jugada, roba del montón hasta poder jugar; si está vacío, pasa.',
      ],
      specialsTitle: 'Cómo ganar la ronda',
      specials: [
        {
          badge: '0',
          title: 'Mano vacía',
          description: 'Colocar tu última ficha te da la victoria al instante.',
          tone: 'gold',
        },
        {
          badge: '≡',
          title: 'Mesa bloqueada',
          description: 'Si nadie puede jugar ni robar, gana quien tenga menos puntos en la mano.',
          tone: 'teal',
        },
      ],
      tips: [
        'Juega pronto las fichas altas como 6–6 y 6–5 para no quedarte con ellas en un cierre.',
        'Los dobles mantienen el mismo número abierto y ayudan a controlar el ritmo.',
      ],
      voiceCommands: [
        '"robar" para tomar una ficha del montón',
        '"pasar" cuando no puedas jugar',
        '"leer mesa" para escuchar ambos extremos abiertos y tus fichas',
      ],
    },
    lkarta: {
      title: 'Cartas Marroquíes (Lkarta · Hez 2)',
      subtitle: 'Juego tradicional marroquí para 2–4 jugadores',
      goal: 'Sé el primero en quedarte sin cartas.',
      steps: [
        'La baraja tiene los 4 palos clásicos: Oros (Flous), Copas (Kass), Espadas (Sayf) y Bastos (Zrawet).',
        'En tu turno, juega una carta que coincida con el palo activo o con el número superior.',
        'El 7 puede jugarse siempre como comodín para cambiar el palo activo.',
        'Si no tienes carta coincidente, roba del mazo o pasa si ya robaste.',
      ],
      specialsTitle: 'Cartas especiales marroquíes',
      specials: [
        {
          badge: '2',
          title: 'Hez 2 (Roba dos)',
          description: 'Hace que el siguiente jugador robe 2 cartas y pierda el turno.',
          tone: 'red',
        },
        {
          badge: '1',
          title: 'As (Salto)',
          description: 'Salta el turno del siguiente jugador.',
          tone: 'gold',
        },
        {
          badge: '7',
          title: 'Siete (Cambiar palo)',
          description: 'Se juega sobre cualquier carta para elegir el nuevo palo activo.',
          tone: 'teal',
        },
      ],
      tips: [
        'Guarda un 7 en reserva para salir de un palo difícil al final de la ronda.',
        'Tira un 2 (Hez 2) justo antes de un rival que tenga 1 o 2 cartas.',
      ],
      voiceCommands: [
        '"robar" o "hez" para sacar una carta',
        '"pasar" para ceder el turno tras robar',
        '"leer mesa" para escuchar el palo activo y todas tus cartas',
      ],
    },
    animals: {
      title: 'Adivina el Animal (2 jugadores)',
      subtitle: 'Deducción secreta con preguntas de sí o no',
      goal: 'El jugador B gana al descubrir el animal secreto del jugador A mediante preguntas de sí o no.',
      steps: [
        'Preparación: el jugador A elige en secreto un animal de la lista o escribe uno personalizado.',
        'El jugador B hace una pregunta de sí o no (por ejemplo: "¿Tiene 4 patas?" o "¿Puede volar?").',
        'El jugador A responde sinceramente "Sí" o "No".',
        'Repetid preguntas hasta que el jugador B envíe su adivinanza con el nombre del animal.',
        '¡El jugador B gana al instante si acierta! En la revancha se intercambian los roles.',
      ],
      specialsTitle: 'Roles y modos',
      specials: [
        {
          badge: 'A',
          title: 'Jugador A (Guardián del secreto)',
          description: 'Elige el animal secreto y responde cada pregunta con Sí o No.',
          tone: 'gold',
        },
        {
          badge: 'B',
          title: 'Jugador B (Adivinador)',
          description: 'Hace preguntas de sí o no y arriesga nombres hasta acertar.',
          tone: 'teal',
        },
      ],
      tips: [
        'Empieza con preguntas amplias (mamífero, agua, patas, mascota) para descartar rápido.',
        'En Pasar y Jugar usa el botón Ocultar/Mostrar y la cortina de paso para no hacer trampas.',
      ],
      voiceCommands: [
        '"sí" o "no" al responder como Jugador A',
        '"leer mesa" para escuchar la última pregunta, respuesta o tu animal secreto',
      ],
    },
    goalball: {
      title: 'Goalball (Deporte de audio)',
      subtitle: 'Duelo accesible con balón sonoro estéreo — primero a 5 goles',
      goal: 'Usa tu oído y reflejos para bloquear el balón con cascabeles y marcar 5 goles antes que tu rival.',
      steps: [
        'Usa auriculares o altavoces estéreo: el paneo izquierda/derecha indica el carril y el brillo creciente indica cercanía.',
        'Controles en Windows: W (arriba/adelante), S (abajo/atrás), A (izquierda), D (derecha), Espacio (marcador), P (pausa), R (reiniciar), H (guía de audio).',
        'Controles en móvil: desliza con 1 dedo hacia arriba, abajo, izquierda o derecha en la pista, o pulsa los botones grandes accesibles.',
        'Sincroniza tu bloqueo cuando el balón se acerque a tu línea. Moverse demasiado pronto activa aviso de fallo.',
        '¡Cada parada acelera el balón! Tras un gol se anuncia el marcador y la velocidad vuelve a lo normal. El primero en 5 goles gana.',
      ],
      specialsTitle: 'Controles y pistas de audio',
      specials: [
        {
          badge: 'WASD',
          title: 'Teclado Windows',
          description: 'W/S adelante y atrás, A/D cambio de carril, Espacio anuncia el marcador.',
          tone: 'teal',
        },
        {
          badge: '1 DEDO',
          title: 'Gestos en móvil',
          description: 'Desliza con un solo dedo en las cuatro direcciones con confirmación sonora.',
          tone: 'gold',
        },
      ],
      tips: [
        'Pulsa "Probar audio estéreo" antes de empezar para verificar izquierda, centro y derecha.',
        'Pulsa Espacio en cualquier momento para escuchar el marcador exacto y la velocidad.',
      ],
      voiceCommands: [
        'Activa "Indicaciones habladas" para oír avisos verbales junto al sonido espacial del balón.',
      ],
    },
    tennis: {
      title: 'Tenis Grand Slam',
      subtitle: 'Pista central accesible — primero a 3 juegos',
      goal: 'Usa el audio estéreo y el ritmo para devolver la pelota por encima de la red y ganar 3 juegos primero.',
      steps: [
        'Ponte auriculares o altavoces estéreo: el sonido izquierda/derecha sigue la pelota, el bote en pista dura y el golpe de raqueta marcan el ritmo.',
        'Controles en Windows: A / D (o flechas izquierda/derecha) para moverse, W / arriba / Espacio para golpear o sacar, S / abajo para escuchar el marcador, P pausa, R reiniciar, H aviso del juez.',
        'Controles en móvil: desliza izquierda o derecha con 1 dedo para moverte y toca la pista o desliza arriba con 1 dedo para golpear o sacar.',
        'Puntuación clásica de tenis: 0 (Love), 15, 30, 40, Iguales, Ventaja y Juego. Gana quien consiga 3 juegos.',
        'Un juez de silla anuncia cada punto, juego y ganador directamente para todo el estadio.',
      ],
      specialsTitle: 'Controles y pistas de audio',
      specials: [
        {
          badge: 'A / D / ESPACIO',
          title: 'Teclado Windows',
          description: 'A/D desplaza a izquierda y derecha, W/Espacio golpea o saca, S dice el marcador.',
          tone: 'teal',
        },
        {
          badge: '1 DEDO',
          title: 'Toque en móvil',
          description: 'Desliza izquierda/derecha con un dedo para moverte; toca o desliza arriba para golpear.',
          tone: 'gold',
        },
      ],
      tips: [
        'Pulsa "Prueba estéreo" antes de sacar para confirmar los canales izquierdo, central y derecho.',
        'Escucha el bote en la pista y golpea justo cuando la pelota alcance tu línea de fondo.',
      ],
      voiceCommands: [
        'Activa "Voces del árbitro" para escuchar los cantos del juez de silla y las reacciones del público.',
      ],
    },
    truthwheel: {
      title: 'Ruleta de Verdad y Reto',
      subtitle: 'Juego social de fiesta para 2 a 4 jugadores',
      goal: 'Gira la ruleta para elegir quién pregunta y quién responde. Contesta con sinceridad antes de que acabe el tiempo o cumple un castigo.',
      steps: [
        'En el lobby elige el nivel de intensidad (1–5), total de turnos y tiempo de respuesta. Las preguntas +18 están desactivadas por defecto.',
        'Pulsa Girar para asignar al que Pregunta (ámbar) y al Objetivo (turquesa). Con 2 jugadores los roles se alternan cada turno.',
        'Quien pregunta elige una de las 4 sugerencias, mezcla nuevas opciones o escribe una pregunta personalizada.',
        'El Objetivo responde antes de que termine el tiempo y pulsa "¡Respondido!" o elige "Rechazar / Castigo".',
        'Rechazar o agotar el tiempo activa un veredicto de castigo con temporizador opcional.',
      ],
      specialsTitle: 'Roles y seguridad',
      specials: [
        {
          badge: 'PREGUNTA',
          title: 'Pregunta (ámbar)',
          description: 'Elige una pregunta sugerida o escribe una propia.',
          tone: 'gold',
        },
        {
          badge: 'OBJETIVO',
          title: 'Objetivo (turquesa)',
          description: 'Responde antes de que acabe el tiempo o acepta el castigo.',
          tone: 'teal',
        },
        {
          badge: 'SEGURIDAD',
          title: 'Filtro de contenido',
          description: 'Mantén los límites acordados. El modo +18 viene desactivado.',
          tone: 'red',
        },
      ],
      tips: [
        'Usa "Leer en voz alta" en cualquier pregunta o castigo.',
        'El sistema evita repetir parejas y preguntas en la misma sesión.',
      ],
      voiceCommands: [
        'Juega en línea o en un solo dispositivo de 2 a 4 jugadores.',
      ],
    },
  },
};

export function buildGuideSpeechText(locale: AppLocale, gameType: GameType): string {
  const guide = GAME_GUIDES[locale][gameType];
  const labels = HOW_TO_PLAY_LABELS[locale];
  const parts: string[] = [
    `${guide.title}.`,
    `${labels.goalHeading}: ${guide.goal}`,
    `${labels.rulesHeading}: ${guide.steps.join(' ')}`,
  ];
  if (guide.specials && guide.specials.length > 0) {
    parts.push(
      `${guide.specialsTitle || ''}: ${guide.specials
        .map((s) => `${s.title}: ${s.description}`)
        .join(' ')}`
    );
  }
  if (guide.tips.length > 0) {
    parts.push(`${labels.tipsHeading}: ${guide.tips.join(' ')}`);
  }
  return parts.join(' ');
}
