export type VoiceRole = 'announcer' | 'atlas' | 'zina' | 'rami' | 'nour' | 'narrator';
export type VoiceLanguage = 'en-US' | 'ar-MA' | 'pl-PL' | 'es-ES';
export type VoiceEngineMode = 'studio' | 'device';

export interface VoiceCharacterProfile {
  role: VoiceRole;
  label: string;
  subtitle: string;
  labels: Record<VoiceLanguage, string>;
  subtitles: Record<VoiceLanguage, string>;
  studioVoice: 'Charon' | 'Fenrir' | 'Kore' | 'Puck' | 'Zephyr';
  style: string;
  devicePitch: number;
  deviceRate: number;
  accent: string;
  samples: Record<VoiceLanguage, string>;
}

export const VOICE_PROFILES: Record<VoiceRole, VoiceCharacterProfile> = {
  announcer: {
    role: 'announcer',
    label: 'Table Host',
    subtitle: 'Calls turns, wins, invites & rules',
    labels: {
      'en-US': 'Table Host',
      'ar-MA': 'مقدم الطاولة',
      'pl-PL': 'Gospodarz stołu',
      'es-ES': 'Anfitrión de la mesa',
    },
    subtitles: {
      'en-US': 'Calls turns, wins, invites & rules',
      'ar-MA': 'يعلن الأدوار والفوز والدعوات والقوانين',
      'pl-PL': 'Zapowiada tury, wygrane i zasady',
      'es-ES': 'Anuncia turnos, victorias y reglas',
    },
    studioVoice: 'Charon',
    style: 'Warm, lively tabletop game host with crisp announcer clarity',
    devicePitch: 0.94,
    deviceRate: 1.0,
    accent: '#E5A93B',
    samples: {
      'en-US': 'Welcome back to Resonance! Take your seat — tables are open and ready.',
      'ar-MA': 'مرحباً بك في ريزونانس! الطاولات جاهزة، يلا نبدأ اللعب.',
      'pl-PL': 'Witamy z powrotem w Resonance! Usiądź wygodnie — stoły są otwarte i gotowe.',
      'es-ES': '¡Bienvenido de nuevo a Resonance! Toma asiento, las mesas están abiertas y listas.',
    },
  },
  atlas: {
    role: 'atlas',
    label: 'Atlas Bot',
    subtitle: 'Deep, confident strategist',
    labels: {
      'en-US': 'Atlas Bot',
      'ar-MA': 'بوت أطلس',
      'pl-PL': 'Bot Atlas',
      'es-ES': 'Bot Atlas',
    },
    subtitles: {
      'en-US': 'Deep, confident strategist',
      'ar-MA': 'لاعب استراتيجي واثق بصوت عميق',
      'pl-PL': 'Pewny siebie strateg',
      'es-ES': 'Estratega seguro de voz profunda',
    },
    studioVoice: 'Fenrir',
    style: 'Confident, playful board game rival with a deep warm voice',
    devicePitch: 0.78,
    deviceRate: 0.96,
    accent: '#3B82F6',
    samples: {
      'en-US': 'Interesting move. Let us see if you can survive my next card.',
      'ar-MA': 'حركة ذكية! لنرَ إن كنت تستطيع الرد على ورقتي القادمة.',
      'pl-PL': 'Ciekawy ruch. Zobaczmy, czy poradzisz sobie z moją kolejną kartą.',
      'es-ES': 'Buena jugada. Veamos si puedes superar mi próxima carta.',
    },
  },
  zina: {
    role: 'zina',
    label: 'Zina Bot',
    subtitle: 'Bright, energetic card player',
    labels: {
      'en-US': 'Zina Bot',
      'ar-MA': 'بوت زينة',
      'pl-PL': 'Bot Zina',
      'es-ES': 'Bot Zina',
    },
    subtitles: {
      'en-US': 'Bright, energetic card player',
      'ar-MA': 'لاعبة نشيطة ومبتهجة',
      'pl-PL': 'Energiczna i radosna graczka',
      'es-ES': 'Jugadora alegre y enérgica',
    },
    studioVoice: 'Kore',
    style: 'Cheerful, energetic, quick-witted game player',
    devicePitch: 1.18,
    deviceRate: 1.05,
    accent: '#2DC4B6',
    samples: {
      'en-US': 'Oh, I was saving that one! Your turn, make it count!',
      'ar-MA': 'كنت أحتفظ بهذه الورقة! الآن دورك، أرني مهارتك!',
      'pl-PL': 'O, właśnie na tę kartę czekałam! Twoja tura, pokaż co potrafisz!',
      'es-ES': '¡Oh, estaba guardando esa! Es tu turno, ¡demuestra lo que sabes!',
    },
  },
  rami: {
    role: 'rami',
    label: 'Rami Bot',
    subtitle: 'Witty, upbeat Lkarta trickster',
    labels: {
      'en-US': 'Rami Bot',
      'ar-MA': 'بوت رامي',
      'pl-PL': 'Bot Rami',
      'es-ES': 'Bot Rami',
    },
    subtitles: {
      'en-US': 'Witty, upbeat Lkarta trickster',
      'ar-MA': 'لاعب كارطة مرح وذكي',
      'pl-PL': 'Bystry i wesoły gracz Lkarty',
      'es-ES': 'Astuto y divertido jugador de Lkarta',
    },
    studioVoice: 'Puck',
    style: 'Witty, upbeat Moroccan card player having a great time',
    devicePitch: 1.08,
    deviceRate: 1.08,
    accent: '#E05252',
    samples: {
      'en-US': 'Hez two! Better luck next round, my friend!',
      'ar-MA': 'هز اثنين! حظاً أوفر في الجولة القادمة يا صديقي!',
      'pl-PL': 'Hez dwa! Następnym razem będziesz mieć więcej szczęścia!',
      'es-ES': '¡Hez dos! Más suerte en la próxima ronda, amigo.',
    },
  },
  nour: {
    role: 'nour',
    label: 'Nour Bot',
    subtitle: 'Calm, sharp domino player',
    labels: {
      'en-US': 'Nour Bot',
      'ar-MA': 'بوت نور',
      'pl-PL': 'Bot Nour',
      'es-ES': 'Bot Nour',
    },
    subtitles: {
      'en-US': 'Calm, sharp domino player',
      'ar-MA': 'لاعب دومينو هادئ ودقيق',
      'pl-PL': 'Spokojny mistrz domina',
      'es-ES': 'Jugador de dominó tranquilo y preciso',
    },
    studioVoice: 'Zephyr',
    style: 'Calm, composed, friendly domino player',
    devicePitch: 1.02,
    deviceRate: 0.98,
    accent: '#A78BFA',
    samples: {
      'en-US': 'Double six on the board. This table is heating up.',
      'ar-MA': 'دبل ستة على الطاولة! اللعبة أصبحت حماسية جداً.',
      'pl-PL': 'Podwójna szóstka na stole. Robi się naprawdę gorąco.',
      'es-ES': 'Doble seis en la mesa. Esto se está poniendo muy emocionante.',
    },
  },
  narrator: {
    role: 'narrator',
    label: 'Board Reader',
    subtitle: 'Clear screen-reader narration',
    labels: {
      'en-US': 'Board Reader',
      'ar-MA': 'قارئ الطاولة',
      'pl-PL': 'Lektor stołu',
      'es-ES': 'Narrador de la mesa',
    },
    subtitles: {
      'en-US': 'Clear screen-reader narration',
      'ar-MA': 'قراءة واضحة للطاولة والأوراق',
      'pl-PL': 'Wyraźne czytanie stołu i kart',
      'es-ES': 'Narración clara para lector de pantalla',
    },
    studioVoice: 'Zephyr',
    style: 'Calm, crystal-clear accessibility narrator at a comfortable steady pace',
    devicePitch: 1.0,
    deviceRate: 0.97,
    accent: '#2DC4B6',
    samples: {
      'en-US': 'You have seven cards in hand. It is your turn to play or draw.',
      'ar-MA': 'لديك سبع ورقات في يدك. الآن دورك للعب أو السحب.',
      'pl-PL': 'Masz siedem kart w ręce. Twoja tura: zagraj kartę albo dobierz.',
      'es-ES': 'Tienes siete cartas en la mano. Es tu turno para jugar o robar.',
    },
  },
};

export const VOICE_LANGUAGES: Array<{ id: VoiceLanguage; label: string; locale: 'en' | 'ar' | 'pl' | 'es' }> = [
  { id: 'en-US', label: 'English', locale: 'en' },
  { id: 'ar-MA', label: 'العربية', locale: 'ar' },
  { id: 'pl-PL', label: 'Polski', locale: 'pl' },
  { id: 'es-ES', label: 'Español', locale: 'es' },
];

export interface QuickVoiceReaction {
  id: 'nice' | 'turn' | 'uno' | 'hez2' | 'watch' | 'gg';
  label: string;
  spoken: string;
  role: VoiceRole;
}

export const QUICK_VOICE_REACTIONS: QuickVoiceReaction[] = [
  { id: 'nice', label: 'Nice!', spoken: 'Nice move!', role: 'zina' },
  { id: 'turn', label: 'Your turn!', spoken: 'Hey, it is your turn!', role: 'announcer' },
  { id: 'uno', label: 'UNO!', spoken: 'UNO! One card left!', role: 'rami' },
  { id: 'hez2', label: 'Hez 2!', spoken: 'Hez two! Draw two cards!', role: 'rami' },
  { id: 'watch', label: 'Watch out!', spoken: 'Watch out, I have something big!', role: 'atlas' },
  { id: 'gg', label: 'Good game!', spoken: 'Good game everyone, rematch?', role: 'announcer' },
];

export function resolveBotVoiceRole(name: string, seatIndex = 1): VoiceRole {
  const lower = name.toLowerCase();
  if (lower.includes('atlas')) return 'atlas';
  if (lower.includes('zina')) return 'zina';
  if (lower.includes('rami')) return 'rami';
  if (lower.includes('nour')) return 'nour';
  const order: VoiceRole[] = ['atlas', 'zina', 'rami', 'nour'];
  return order[Math.max(0, seatIndex - 1) % order.length];
}

export const BOT_REACTION_LINES: Record<'play' | 'draw' | 'special' | 'win' | 'emoteReply', string[]> = {
  play: [
    'Right there!',
    'Let us see about this one.',
    'My move.',
    'Keeping the pressure on!',
  ],
  draw: [
    'Hmm, I need to draw.',
    'Nothing matches, taking one from the pile.',
    'Drawing a card.',
  ],
  special: [
    'Boom! Try handling that!',
    'Plot twist!',
    'Hope you brought a shield!',
  ],
  win: [
    'Victory is mine! Want a rematch?',
    'Good game! That was close.',
  ],
  emoteReply: [
    'Haha, thanks! Focus up though!',
    'We are just getting started!',
    'Challenge accepted!',
  ],
};

export function pickRandomLine(lines: string[]): string {
  return lines[Math.floor(Math.random() * lines.length)] || '';
}
