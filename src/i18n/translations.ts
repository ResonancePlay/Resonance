export type AppLocale = 'en' | 'ar' | 'pl' | 'es';
export type VoiceLocale = 'en-US' | 'ar-MA' | 'pl-PL' | 'es-ES';

export interface LocaleMeta {
  code: AppLocale;
  voiceLocale: VoiceLocale;
  dir: 'ltr' | 'rtl';
  nativeName: string;
  englishName: string;
  shortLabel: string;
}

export const LOCALES: Record<AppLocale, LocaleMeta> = {
  en: {
    code: 'en',
    voiceLocale: 'en-US',
    dir: 'ltr',
    nativeName: 'English',
    englishName: 'English',
    shortLabel: 'EN',
  },
  es: {
    code: 'es',
    voiceLocale: 'es-ES',
    dir: 'ltr',
    nativeName: 'Español',
    englishName: 'Spanish',
    shortLabel: 'ES',
  },
  ar: {
    code: 'ar',
    voiceLocale: 'ar-MA',
    dir: 'rtl',
    nativeName: 'العربية',
    englishName: 'Arabic',
    shortLabel: 'ع',
  },
  pl: {
    code: 'pl',
    voiceLocale: 'pl-PL',
    dir: 'ltr',
    nativeName: 'Polski',
    englishName: 'Polish',
    shortLabel: 'PL',
  },
};

export const LOCALE_ORDER: AppLocale[] = ['en', 'es', 'ar', 'pl'];

export interface TranslationStrings {
  // Navigation & Header
  navGames: string;
  navCommunity: string;
  languageButtonLabel: string;
  languageMenuLabel: string;
  voicesLabel: string;
  accessibilityLabel: string;
  muteSounds: string;
  enableSounds: string;
  installApp: string;
  lobby: string;

  // Game subtitles
  gameSubtitles: {
    xo: string;
    uno: string;
    domino: string;
    lkarta: string;
    animals: string;
    goalball: string;
    tennis: string;
    truthwheel: string;
  };
  playersCount: (count: number) => string;
  playersRange: string;

  // Lobby
  heroTitle: string;
  heroSubtitle: string;
  playersOnline: (count: number) => string;
  offlineMode: string;
  connectingLobby: string;
  upTo4Players: string;
  screenReaderReady: string;
  onlinePlayersBtn: (count: number, pending: number) => string;
  playOnlineTitle: (game: string) => string;
  playOnlineXoDesc: string;
  playOnlineMultiDesc: (max: number) => string;
  roomSize: string;
  findingPlayers: (game: string) => string;
  playersInQueue: (count: number) => string;
  waitingForJoin: string;
  cancel: string;
  quickMatch: (game: string) => string;
  privateRoomTitle: string;
  upToSeats: (max: number) => string;
  createRoom: (game: string, max: number) => string;
  enterRoomCode: string;
  join: string;
  dismiss: string;
  installCardTitle: string;
  installCardDesc: string;
  install: string;
  yourPlayerName: string;
  enterYourName: string;
  wins: string;
  draws: string;
  losses: string;
  playVsBots: (game: string) => string;
  playVsBotsDesc: string;
  botDifficulty: string;
  difficultyLabels: { easy: string; medium: string; hard: string };
  howManyBots: string;
  botCountLabel: (n: number) => string;
  playXoVsBot: string;
  playGameVsBots: (game: string, n: number) => string;
  passAndPlay: string;

  // Waiting room & Match
  waitingRoomTitle: (game: string) => string;
  waitingRoomSubtitle: (max: number) => string;
  copyCode: string;
  copied: string;
  shareInvite: string;
  linkCopied: string;
  inviteFriends: string;
  seatOpen: (idx: number) => string;
  addBot: string;
  youTag: string;
  botPlayer: string;
  hostLabel: string;
  readyLabel: string;
  fillRemainingBots: string;
  startGame: (count: number) => string;
  waitingForHost: string;
  roundLabel: string;
  roundDraw: string;
  youWonRound: string;
  otherWonRound: (name: string) => string;
  yourTurnMark: (sym: string) => string;
  otherTurn: (name: string) => string;
  yourTurn: string;
  botThinking: string;
  playAgain: string;
  joinRematch: string;
  waitingRematch: string;
  restartRound: string;
  newDeal: string;
  offlineBanner: string;
  invitedYouToPlay: (name: string, game: string) => string;

  // Interactive Voice Bar
  speakCommand: string;
  listening: string;
  readTable: string;
  voicesShort: string;
  stop: string;
  listeningHint: string;
  preparingVoice: string;
  heardLabel: string;
  quickReactions: Record<'nice' | 'turn' | 'uno' | 'hez2' | 'watch' | 'gg', { label: string; spoken: string }>;

  // Voice Studio Modal
  voiceStudioTitle: string;
  voiceStudioSubtitle: string;
  voiceEngine: string;
  studioAiVoices: string;
  studioAiDesc: string;
  studioUnavailable: string;
  deviceVoice: string;
  deviceVoiceDesc: string;
  appAndVoiceLanguage: string;
  voiceVolume: string;
  gameFoleyTitle: string;
  gameFoleyDesc: string;
  announcerTitle: string;
  announcerDesc: string;
  botVoicesTitle: string;
  botVoicesDesc: string;
  reactionsTitle: string;
  reactionsDesc: string;
  previewVoices: string;
  voiceStudioTip: string;
  done: string;

  // Accessibility Modal
  a11yTitle: string;
  a11ySubtitle: string;
  a11yLanguageTitle: string;
  a11yLanguageDesc: string;
  a11ySpeechTitle: string;
  a11ySpeechDesc: string;
  a11yContrastTitle: string;
  a11yContrastDesc: string;
  a11yLargeTextTitle: string;
  a11yLargeTextDesc: string;
  a11yReduceMotionTitle: string;
  a11yReduceMotionDesc: string;
  testVoiceReader: string;
  openVoicesStudio: string;
  a11yFooterNote: string;
  testSpeechSample: string;

  // Install Modal
  installModalTitle: string;
  installModalSubtitle: string;
  installModalBody: string;
  installNowBtn: string;
  installIosTitle: string;
  installAndroidTitle: string;
  close: string;

  // Voice Chat Panel & Room Chat
  groupVoiceChat: string;
  liveInVoice: (time: string, count: number) => string;
  playersTalking: (count: number) => string;
  upToTalkLive: (count: number) => string;
  inviteToTalk: string;
  invite: string;
  startVoiceChat: string;
  joinVoiceChat: string;
  mute: string;
  unmute: string;
  speaker: string;
  deafened: string;
  leave: string;
  roomChat: string;
  messagesCount: (count: number) => string;
  noMessagesYet: string;
  writeMessage: string;
  send: string;

  // Community View
  communityTitle: string;
  communitySubtitle: string;
  onlineLabel: (count: number) => string;
  recentLabel: (count: number) => string;
  friendsCount: (count: number) => string;
  pendingRequestsCount: (count: number) => string;
  refresh: string;
  backToGames: string;
  friendRequestsTitle: (count: number) => string;
  wantsFriend: string;
  accept: string;
  onlinePlayersTitle: (count: number) => string;
  onlineSectionTitle: (count: number) => string;
  recentSectionTitle: (count: number) => string;
  activeJustNow: string;
  activeMinutesAgo: (mins: number) => string;
  activeHoursAgo: (hours: number) => string;
  activeRecently: string;
  searchOnlinePlaceholder: string;
  noMatchingPlayers: string;
  statusPlaying: (game: string, inVoice: boolean) => string;
  statusWaiting: (game: string) => string;
  statusInLobby: string;
  chat: string;
  requestSent: string;
  addFriend: string;
  friendsTitle: (count: number) => string;
  noFriendsYet: string;
  onlineNow: string;
  offlineLabel: string;
  message: string;
  globalLounge: string;
  globalLoungeTitle: string;
  globalLoungeDesc: string;
  directChatTitle: (name: string) => string;
  privateMessagesOnline: string;
  privateMessages: string;
  roomCodeLabel: (code: string) => string;
  emptyLoungePrompt: string;
  emptyDmPrompt: (name: string) => string;
  msgLoungePlaceholder: string;
  msgFriendPlaceholder: (name: string) => string;
  you: string;
  playerLabel: (idx: number) => string;
}

const en: TranslationStrings = {
  navGames: 'Games',
  navCommunity: 'Community',
  languageButtonLabel: 'Change language',
  languageMenuLabel: 'Select app and voice language',
  voicesLabel: 'Voices and game audio studio',
  accessibilityLabel: 'Accessibility settings',
  muteSounds: 'Mute game sounds',
  enableSounds: 'Enable game sounds',
  installApp: 'Install App',
  lobby: 'Lobby',

  gameSubtitles: {
    xo: 'Classic 3x3',
    uno: 'Color & action cards',
    domino: 'Double-Six tiles',
    lkarta: 'Moroccan Hez 2',
    animals: 'Yes / No guessing',
    goalball: 'Audio spatial sport',
    tennis: 'Grand Slam court',
    truthwheel: 'Spin, confess or forfeit',
  },
  playersCount: (c) => `${c} Players`,
  playersRange: '2–4 players',

  heroTitle: 'Resonance',
  heroSubtitle:
    'Create a table to choose your game and invite friends, or join a table that is already open with live voice chat.',
  playersOnline: (c) => `${c} ${c === 1 ? 'player' : 'players'} online`,
  offlineMode: 'Offline mode',
  connectingLobby: 'Connecting to lobby',
  upTo4Players: 'Up to 4 players',
  screenReaderReady: 'Screen-reader ready',
  onlinePlayersBtn: (c, p) => `Online Players (${c})${p > 0 ? ` · ${p} new` : ''}`,
  playOnlineTitle: (g) => `Play ${g} Online`,
  playOnlineXoDesc: 'Match with a real player or create a private room with voice chat.',
  playOnlineMultiDesc: (max) => `Host a room for up to ${max} players — mix real friends with bots anytime.`,
  roomSize: 'Room size',
  findingPlayers: (g) => `Finding ${g} players...`,
  playersInQueue: (c) => (c > 1 ? `${c} players in queue` : 'Waiting for another player to join'),
  waitingForJoin: 'Waiting for another player to join',
  cancel: 'Cancel',
  quickMatch: (g) => `Quick Match · ${g}`,
  privateRoomTitle: 'Private room (friends & bots)',
  upToSeats: (m) => `Up to ${m} seats`,
  createRoom: (g, m) => `Create ${g} Room (${m}P)`,
  enterRoomCode: 'Enter room code or invite link',
  join: 'Join',
  dismiss: 'Dismiss',
  installCardTitle: 'Install Resonance on Android',
  installCardDesc: 'Home screen app with offline games & group voice chat',
  install: 'Install',
  yourPlayerName: 'Your player name',
  enterYourName: 'Enter your name',
  wins: 'Wins',
  draws: 'Draws',
  losses: 'Losses',
  playVsBots: (g) => `Play vs Bots · ${g}`,
  playVsBotsDesc: 'Choose 1 bot or up to 3 bots — works even offline.',
  botDifficulty: 'Bot difficulty',
  difficultyLabels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
  howManyBots: 'How many bots?',
  botCountLabel: (n) => `${n} ${n === 1 ? 'Bot' : 'Bots'}`,
  playXoVsBot: 'Play XO vs 1 Bot',
  playGameVsBots: (g, n) => `Play ${g} vs ${n} ${n === 1 ? 'Bot' : 'Bots'}`,
  passAndPlay: 'Pass & Play (2 Players)',

  waitingRoomTitle: (g) => `Waiting Room · ${g}`,
  waitingRoomSubtitle: (m) => `Invite friends or fill empty seats with bots (up to ${m} players total).`,
  copyCode: 'Copy Code',
  copied: 'Copied',
  shareInvite: 'Share Invite',
  linkCopied: 'Link Copied',
  inviteFriends: 'Invite Friends',
  seatOpen: (i) => `Seat ${i} · Open`,
  addBot: 'Add Bot',
  youTag: ' (You)',
  botPlayer: 'Bot player',
  hostLabel: 'Host',
  readyLabel: 'Ready',
  fillRemainingBots: 'Fill Remaining with Bots',
  startGame: (c) => `Start Game (${c}P)`,
  waitingForHost: 'Waiting for the host to start the game...',
  roundLabel: 'Round',
  roundDraw: 'Round ended in a draw',
  youWonRound: 'You won this round',
  otherWonRound: (n) => `${n} won this round`,
  yourTurnMark: (s) => `Your turn (${s})`,
  otherTurn: (n) => `${n}'s turn`,
  yourTurn: 'Your turn',
  botThinking: 'Bot thinking...',
  playAgain: 'Play Again',
  joinRematch: 'Join Rematch',
  waitingRematch: 'Waiting for other players to accept rematch...',
  restartRound: 'Restart Round',
  newDeal: 'New Deal',
  offlineBanner: 'Offline mode — XO, UNO, Domino & Lkarta vs Bots are available.',
  invitedYouToPlay: (n, g) => `${n} invited you to play ${g}`,

  speakCommand: 'Speak Command',
  listening: 'Listening...',
  readTable: 'Read Table',
  voicesShort: 'Voices',
  stop: 'Stop',
  listeningHint: 'Say "read board", "draw", "play center", or ask a question...',
  preparingVoice: 'Preparing voice...',
  heardLabel: 'Heard',
  quickReactions: {
    nice: { label: 'Nice!', spoken: 'Nice move!' },
    turn: { label: 'Your turn!', spoken: 'Hey, it is your turn!' },
    uno: { label: 'UNO!', spoken: 'UNO! One card left!' },
    hez2: { label: 'Hez 2!', spoken: 'Hez two! Draw two cards!' },
    watch: { label: 'Watch out!', spoken: 'Watch out, I have something big!' },
    gg: { label: 'Good game!', spoken: 'Good game everyone, rematch?' },
  },

  voiceStudioTitle: 'Voices & Game Audio',
  voiceStudioSubtitle: 'Interactive host, bot character voices & realistic foley',
  voiceEngine: 'Voice Engine',
  studioAiVoices: 'Studio AI Voices',
  studioAiDesc: 'Natural lifelike voices',
  studioUnavailable: 'Unavailable on server',
  deviceVoice: 'Device Voice',
  deviceVoiceDesc: 'Instant offline speech',
  appAndVoiceLanguage: 'Language (App & Voices)',
  voiceVolume: 'Voice Volume',
  gameFoleyTitle: 'Game Audio & Foley SFX',
  gameFoleyDesc: 'Slate stone XO taps, card snaps, ivory domino clacks & Hez 2 darbuka.',
  announcerTitle: 'Game Host Announcer',
  announcerDesc: 'Calls turns, special cards, victories, draws, and room invites.',
  botVoicesTitle: 'Bot Character Voices',
  botVoicesDesc: 'Atlas, Zina, Rami & Nour react in their own distinct voices.',
  reactionsTitle: 'Spoken Player Reactions',
  reactionsDesc: 'Plays quick voice emotes like "UNO!" and "Hez 2!" from the table.',
  previewVoices: 'Preview Character Voices',
  voiceStudioTip:
    'During any match, tap Speak Command to say moves like "play center", "draw", "call UNO", "read board", or ask the Table Host a question.',
  done: 'Done',

  a11yTitle: 'Accessibility',
  a11ySubtitle: 'Screen reader, language, speech & high-contrast tools',
  a11yLanguageTitle: 'App & Speech Language',
  a11yLanguageDesc: 'Choose English, Spanish, Arabic (RTL), or Polish across screens and voices.',
  a11ySpeechTitle: 'Spoken announcements (Voice Reader)',
  a11ySpeechDesc: 'Reads turns, played cards, domino ends, wins, chat, and friend requests aloud.',
  a11yContrastTitle: 'High-contrast mode',
  a11yContrastDesc: 'Switches to pure black background, bright borders, and high-visibility focus rings.',
  a11yLargeTextTitle: 'Larger text and controls',
  a11yLargeTextDesc: 'Increases readable font size and card labels across all games.',
  a11yReduceMotionTitle: 'Reduce animations',
  a11yReduceMotionDesc: 'Minimizes card pops and motion effects for calmer viewing.',
  testVoiceReader: 'Test Voice Reader',
  openVoicesStudio: 'Voices & Mic Studio',
  a11yFooterNote:
    'Works seamlessly with Android TalkBack, iOS VoiceOver, and keyboard navigation. Use arrow keys and Enter on the XO board.',
  testSpeechSample:
    'Resonance accessibility voice reader is active. You can play XO, UNO, Domino, Moroccan Lkarta, Animal Quiz, Goalball, and Tennis with spoken announcements and voice commands.',

  installModalTitle: 'Install Resonance',
  installModalSubtitle: 'Android home screen app · Offline & Online',
  installModalBody:
    'Install Resonance directly on your Android phone for full-screen gameplay, instant launching, live tables with voice chat, and offline practice against bots.',
  installNowBtn: 'Install Android App Now',
  installIosTitle: 'Install on iPhone or iPad',
  installAndroidTitle: 'Install on Android (Chrome)',
  close: 'Close',

  groupVoiceChat: 'Group Voice Chat',
  liveInVoice: (time, c) => `Live · ${time} · ${c} in voice`,
  playersTalking: (c) => `${c} ${c === 1 ? 'player is' : 'players are'} talking in voice`,
  upToTalkLive: (c) => `Up to ${c} players can talk live`,
  inviteToTalk: 'Add or invite players to talk live',
  invite: 'Invite',
  startVoiceChat: 'Start Voice Chat',
  joinVoiceChat: 'Join Voice Chat',
  mute: 'Mute',
  unmute: 'Unmute',
  speaker: 'Speaker',
  deafened: 'Deafened',
  leave: 'Leave',
  roomChat: 'Room Chat',
  messagesCount: (c) => `${c} ${c === 1 ? 'message' : 'messages'}`,
  noMessagesYet: 'No messages yet. Say hello or tap a quick reply below.',
  writeMessage: 'Write a message...',
  send: 'Send message',

  communityTitle: 'Community & Online Players',
  communitySubtitle: 'Find online players, send friend requests, chat live, and invite friends to your table.',
  onlineLabel: (c) => `${c} online`,
  recentLabel: (c) => `${c} recent`,
  friendsCount: (c) => `${c} ${c === 1 ? 'friend' : 'friends'}`,
  pendingRequestsCount: (c) => `${c} pending ${c === 1 ? 'request' : 'requests'}`,
  refresh: 'Refresh',
  backToGames: 'Back to Games',
  friendRequestsTitle: (c) => `Friend Requests (${c})`,
  wantsFriend: 'wants to be your friend',
  accept: 'Accept',
  onlinePlayersTitle: (c) => `Players (${c})`,
  onlineSectionTitle: (c) => `Online (${c})`,
  recentSectionTitle: (c) => `Recently active · 24h (${c})`,
  activeJustNow: 'Active just now',
  activeMinutesAgo: (m) => `Active ${m}m ago`,
  activeHoursAgo: (h) => `Active ${h}h ago`,
  activeRecently: 'Active recently',
  searchOnlinePlaceholder: 'Search online and recently active players...',
  noMatchingPlayers: 'No matching online or recently active players.',
  statusPlaying: (g, v) => `Playing ${g}${v ? ' · In voice' : ''}`,
  statusWaiting: (g) => `Waiting in ${g}`,
  statusInLobby: 'In lobby',
  chat: 'Chat',
  requestSent: 'Request sent',
  addFriend: 'Add Friend',
  friendsTitle: (c) => `Friends (${c})`,
  noFriendsYet: 'No friends added yet. Send a friend request to any player above to chat directly and invite them to games.',
  onlineNow: 'Online now',
  offlineLabel: 'Offline',
  message: 'Message',
  globalLounge: 'Global Lounge',
  globalLoungeTitle: 'Global Lounge Chat',
  globalLoungeDesc: 'Talk with everyone currently online on Resonance',
  directChatTitle: (n) => `Direct Chat · ${n}`,
  privateMessagesOnline: 'Private messages · Online now',
  privateMessages: 'Private messages',
  roomCodeLabel: (c) => `Room ${c}`,
  emptyLoungePrompt: 'Start a conversation with online players or ask who wants to play XO, UNO, Domino, or Lkarta!',
  emptyDmPrompt: (n) => `No direct messages yet with ${n}. Say hello!`,
  msgLoungePlaceholder: 'Message the global lounge...',
  msgFriendPlaceholder: (n) => `Message ${n}...`,
  you: 'You',
  playerLabel: (i) => `Player ${i}`,
};

const ar: TranslationStrings = {
  navGames: 'الألعاب',
  navCommunity: 'المجتمع',
  languageButtonLabel: 'تغيير اللغة',
  languageMenuLabel: 'اختر لغة التطبيق والصوت',
  voicesLabel: 'استوديو الأصوات والصوتيات',
  accessibilityLabel: 'إعدادات سهولة الوصول',
  muteSounds: 'كتم أصوات اللعبة',
  enableSounds: 'تشغيل أصوات اللعبة',
  installApp: 'تثبيت التطبيق',
  lobby: 'الردهة',

  gameSubtitles: {
    xo: 'كلاسيكي 3×3',
    uno: 'بطاقات الألوان والأكشن',
    domino: 'دومينو دبل ستة',
    lkarta: 'الكارطة المغربية هز 2',
    animals: 'تخمين الحيوان بنعم أو لا',
    goalball: 'رياضة صوتية للمكفوفين',
    tennis: 'تنس البطولة الكبرى',
    truthwheel: 'دوّر، أجب أو نفّذ العقاب',
  },
  playersCount: (c) => `${c} لاعبين`,
  playersRange: '2 إلى 4 لاعبين',

  heroTitle: 'ريزونانس (Resonance)',
  heroSubtitle: 'أنشئ طاولة لاختيار لعبتك ودعوة أصدقائك، أو انضم إلى طاولة مفتوحة مع محادثة صوتية مباشرة.',
  playersOnline: (c) => (c === 1 ? 'لاعب واحد متصل' : `${c} لاعبين متصلين`),
  offlineMode: 'وضع بدون إنترنت',
  connectingLobby: 'جارٍ الاتصال بالردهة',
  upTo4Players: 'حتى 4 لاعبين',
  screenReaderReady: 'متوافق مع قارئ الشاشة',
  onlinePlayersBtn: (c, p) => `اللاعبون المتصلون (${c})${p > 0 ? ` · ${p} جديد` : ''}`,
  playOnlineTitle: (g) => `العب ${g} أونلاين`,
  playOnlineXoDesc: 'العب ضد لاعب حقيقي أو أنشئ غرفة خاصة مع محادثة صوتية.',
  playOnlineMultiDesc: (max) => `أنشئ غرفة حتى ${max} لاعبين — اجمع أصدقاءك مع البوتات في أي وقت.`,
  roomSize: 'حجم الغرفة',
  findingPlayers: (g) => `جارٍ البحث عن لاعبي ${g}...`,
  playersInQueue: (c) => (c > 1 ? `${c} لاعبين في الانتظار` : 'بانتظار انضمام لاعب آخر'),
  waitingForJoin: 'بانتظار انضمام لاعب آخر',
  cancel: 'إلغاء',
  quickMatch: (g) => `مباراة سريعة · ${g}`,
  privateRoomTitle: 'غرفة خاصة (أصدقاء وبوتات)',
  upToSeats: (m) => `حتى ${m} مقاعد`,
  createRoom: (g, m) => `إنشاء غرفة ${g} (${m} لاعبين)`,
  enterRoomCode: 'أدخل رمز الغرفة أو رابط الدعوة',
  join: 'انضمام',
  dismiss: 'إغلاق',
  installCardTitle: 'ثبّت ريزونانس (Resonance) على أندرويد',
  installCardDesc: 'تطبيق للشاشة الرئيسية مع لعب أوفلاين ومحادثة صوتية جماعية',
  install: 'تثبيت',
  yourPlayerName: 'اسم اللاعب',
  enterYourName: 'أدخل اسمك',
  wins: 'فوز',
  draws: 'تعادل',
  losses: 'خسارة',
  playVsBots: (g) => `العب ضد البوتات · ${g}`,
  playVsBotsDesc: 'اختر بوتاً واحداً أو حتى 3 بوتات — يعمل حتى بدون إنترنت.',
  botDifficulty: 'مستوى الصعوبة',
  difficultyLabels: { easy: 'سهل', medium: 'متوسط', hard: 'صعب' },
  howManyBots: 'كم عدد البوتات؟',
  botCountLabel: (n) => (n === 1 ? 'بوت واحد' : n === 2 ? 'بوتان' : `${n} بوتات`),
  playXoVsBot: 'العب XO ضد بوت واحد',
  playGameVsBots: (g, n) => `العب ${g} ضد ${n === 1 ? 'بوت واحد' : n === 2 ? 'بوتين' : `${n} بوتات`}`,
  passAndPlay: 'لاعبان على نفس الجهاز',

  waitingRoomTitle: (g) => `غرفة الانتظار · ${g}`,
  waitingRoomSubtitle: (m) => `ادعُ أصدقاءك أو املأ المقاعد الفارغة بالبوتات (حتى ${m} لاعبين).`,
  copyCode: 'نسخ الرمز',
  copied: 'تم النسخ',
  shareInvite: 'مشاركة الدعوة',
  linkCopied: 'تم نسخ الرابط',
  inviteFriends: 'دعوة أصدقاء',
  seatOpen: (i) => `مقعد ${i} · متاح`,
  addBot: 'إضافة بوت',
  youTag: ' (أنت)',
  botPlayer: 'لاعب بوت',
  hostLabel: 'المضيف',
  readyLabel: 'جاهز',
  fillRemainingBots: 'ملء المقاعد بالبوتات',
  startGame: (c) => `بدء اللعبة (${c})`,
  waitingForHost: 'بانتظار المضيف لبدء اللعبة...',
  roundLabel: 'الجولة',
  roundDraw: 'انتهت الجولة بالتعادل',
  youWonRound: 'مبروك! لقد فزت بالجولة',
  otherWonRound: (n) => `فاز ${n} بهذه الجولة`,
  yourTurnMark: (s) => `دورك (${s})`,
  otherTurn: (n) => `دور ${n}`,
  yourTurn: 'دورك الآن',
  botThinking: 'البوت يفكر...',
  playAgain: 'العب مجدداً',
  joinRematch: 'انضم للمباراة التالية',
  waitingRematch: 'بانتظار موافقة اللاعبين الآخرين...',
  restartRound: 'إعادة الجولة',
  newDeal: 'توزيع جديد',
  offlineBanner: 'وضع بدون إنترنت — XO وUNO والدومينو والكارطة ضد البوتات متاحة.',
  invitedYouToPlay: (n, g) => `دعاك ${n} للعب ${g}`,

  speakCommand: 'تحدث بأمر',
  listening: 'أستمع...',
  readTable: 'اقرأ الطاولة',
  voicesShort: 'الأصوات',
  stop: 'إيقاف',
  listeningHint: 'قل "اقرأ الطاولة" أو "اسحب" أو "الوسط" أو اطرح سؤالاً...',
  preparingVoice: 'جارٍ تجهيز الصوت...',
  heardLabel: 'سمعت',
  quickReactions: {
    nice: { label: 'رائع!', spoken: 'حركة رائعة!' },
    turn: { label: 'دورك!', spoken: 'هيا، إنه دورك!' },
    uno: { label: 'أونو!', spoken: 'أونو! بقيت بطاقة واحدة!' },
    hez2: { label: 'هز 2!', spoken: 'هز اثنين! اسحب بطاقتين!' },
    watch: { label: 'احذر!', spoken: 'احذر، لدي مفاجأة!' },
    gg: { label: 'لعب جميل!', spoken: 'مباراة جميلة، هل نعيد؟' },
  },

  voiceStudioTitle: 'الأصوات وصوتيات اللعبة',
  voiceStudioSubtitle: 'مقدم تفاعلي، أصوات البوتات ومؤثرات صوتية واقعية',
  voiceEngine: 'محرك الصوت',
  studioAiVoices: 'أصوات استوديو ذكية',
  studioAiDesc: 'أصوات طبيعية واقعية',
  studioUnavailable: 'غير متوفر على الخادم',
  deviceVoice: 'صوت الجهاز',
  deviceVoiceDesc: 'نطق فوري بدون إنترنت',
  appAndVoiceLanguage: 'اللغة (التطبيق والأصوات)',
  voiceVolume: 'مستوى الصوت',
  gameFoleyTitle: 'المؤثرات الصوتية الواقعية',
  gameFoleyDesc: 'نقر حجر XO، صوت البطاقات، قرقعة الدومينو ودربوكة هز 2.',
  announcerTitle: 'مقدم اللعبة الصوتي',
  announcerDesc: 'يعلن الأدوار والبطاقات الخاصة والفوز والتعادل والدعوات.',
  botVoicesTitle: 'أصوات شخصيات البوتات',
  botVoicesDesc: 'أطلس وزينة ورامي ونور يتفاعلون بأصوات مميزة.',
  reactionsTitle: 'ردود الفعل الصوتية',
  reactionsDesc: 'تشغيل تفاعلات مثل "أونو!" و"هز 2!" على الطاولة.',
  previewVoices: 'معاينة أصوات الشخصيات',
  voiceStudioTip: 'أثناء اللعب اضغط "تحدث بأمر" لقول حركات مثل "الوسط"، "اسحب"، "أونو"، "اقرأ الطاولة" أو اسأل المقدم.',
  done: 'تم',

  a11yTitle: 'سهولة الوصول',
  a11ySubtitle: 'قارئ الشاشة، اللغة، الصوت والتباين العالي',
  a11yLanguageTitle: 'لغة التطبيق والنطق',
  a11yLanguageDesc: 'اختر الإنجليزية أو الإسبانية أو العربية (من اليمين لليسار) أو البولندية.',
  a11ySpeechTitle: 'الإعلانات الصوتية (قارئ الصوت)',
  a11ySpeechDesc: 'يقرأ الأدوار والبطاقات الملعوبة والدومينو والفوز والدردشة وطلبات الصداقة.',
  a11yContrastTitle: 'وضع التباين العالي',
  a11yContrastDesc: 'خلفية سوداء نقية وحدود واضحة ومؤشر تركيز شديد الوضوح.',
  a11yLargeTextTitle: 'تكبير النص والأزرار',
  a11yLargeTextDesc: 'يزيد حجم الخط وتسميات البطاقات في جميع الألعاب.',
  a11yReduceMotionTitle: 'تقليل الحركات',
  a11yReduceMotionDesc: 'يقلل حركات البطاقات لراحة أكبر أثناء المشاهدة.',
  testVoiceReader: 'اختبار قارئ الصوت',
  openVoicesStudio: 'استوديو الأصوات والميكروفون',
  a11yFooterNote: 'متوافق تماماً مع TalkBack على أندرويد وVoiceOver ولوحة المفاتيح. استخدم الأسهم وEnter في لعبة XO.',
  testSpeechSample: 'قارئ الصوت في تطبيق ريزونانس يعمل بنجاح. يمكنك لعب إكس أو وأونو والدومينو والكارطة المغربية وسباق الحيوانات وكرة الهدف والتنس بالأوامر الصوتية.',

  installModalTitle: 'تثبيت ريزونانس',
  installModalSubtitle: 'تطبيق أندرويد للشاشة الرئيسية · أونلاين وأوفلاين',
  installModalBody: 'ثبّت ريزونانس مباشرة على هاتفك للعب بملء الشاشة وتشغيل فوري وطاولات أونلاين مع صوت جماعي ولعب أوفلاين ضد البوتات.',
  installNowBtn: 'تثبيت تطبيق أندرويد الآن',
  installIosTitle: 'التثبيت على iPhone أو iPad',
  installAndroidTitle: 'التثبيت على أندرويد (Chrome)',
  close: 'إغلاق',

  groupVoiceChat: 'المحادثة الصوتية الجماعية',
  liveInVoice: (time, c) => `مباشر · ${time} · ${c} في الصوت`,
  playersTalking: (c) => `${c} يتحدثون في الصوت الآن`,
  upToTalkLive: (c) => `يمكن لـ ${c} لاعبين التحدث مباشرة`,
  inviteToTalk: 'أضف أو ادعُ لاعبين للتحدث مباشرة',
  invite: 'دعوة',
  startVoiceChat: 'بدء المحادثة الصوتية',
  joinVoiceChat: 'انضمام للصوت',
  mute: 'كتم',
  unmute: 'إلغاء الكتم',
  speaker: 'مكبر الصوت',
  deafened: 'صامت',
  leave: 'مغادرة',
  roomChat: 'دردشة الغرفة',
  messagesCount: (c) => `${c} رسائل`,
  noMessagesYet: 'لا توجد رسائل بعد. ألقِ التحية أو اختر رداً سريعاً.',
  writeMessage: 'اكتب رسالة...',
  send: 'إرسال رسالة',

  communityTitle: 'المجتمع واللاعبون المتصلون',
  communitySubtitle: 'ابحث عن اللاعبين المتصلين، أرسل طلبات صداقة، دردش مباشرة وادعُ أصدقاءك لطاولتك.',
  onlineLabel: (c) => `${c} متصل`,
  recentLabel: (c) => `${c} نشط مؤخراً`,
  friendsCount: (c) => `${c} أصدقاء`,
  pendingRequestsCount: (c) => `${c} طلبات معلقة`,
  refresh: 'تحديث',
  backToGames: 'العودة للألعاب',
  friendRequestsTitle: (c) => `طلبات الصداقة (${c})`,
  wantsFriend: 'يريد إضافتك كصديق',
  accept: 'قبول',
  onlinePlayersTitle: (c) => `اللاعبون (${c})`,
  onlineSectionTitle: (c) => `متصلون الآن (${c})`,
  recentSectionTitle: (c) => `نشطون مؤخراً · 24 ساعة (${c})`,
  activeJustNow: 'نشط قبل قليل',
  activeMinutesAgo: (m) => `نشط قبل ${m} د`,
  activeHoursAgo: (h) => `نشط قبل ${h} س`,
  activeRecently: 'نشط مؤخراً',
  searchOnlinePlaceholder: 'ابحث عن اللاعبين المتصلين والنشطين مؤخراً...',
  noMatchingPlayers: 'لا يوجد لاعبون متصلون أو نشطون مؤخراً مطابقون.',
  statusPlaying: (g, v) => `يلعب ${g}${v ? ' · في الصوت' : ''}`,
  statusWaiting: (g) => `ينتظر في ${g}`,
  statusInLobby: 'في الردهة',
  chat: 'دردشة',
  requestSent: 'تم الإرسال',
  addFriend: 'إضافة صديق',
  friendsTitle: (c) => `الأصدقاء (${c})`,
  noFriendsYet: 'لم تضف أصدقاء بعد. أرسل طلب صداقة لأي لاعب للدردشة ودعوته للعب.',
  onlineNow: 'متصل الآن',
  offlineLabel: 'غير متصل',
  message: 'رسالة',
  globalLounge: 'الردهة العامة',
  globalLoungeTitle: 'دردشة الردهة العامة',
  globalLoungeDesc: 'تحدث مع جميع المتصلين حالياً في ريزونانس',
  directChatTitle: (n) => `محادثة خاصة · ${n}`,
  privateMessagesOnline: 'رسائل خاصة · متصل الآن',
  privateMessages: 'رسائل خاصة',
  roomCodeLabel: (c) => `غرفة ${c}`,
  emptyLoungePrompt: 'ابدأ محادثة مع اللاعبين المتصلين أو اسأل من يريد لعب XO أو UNO أو دومينو أو كارطة!',
  emptyDmPrompt: (n) => `لا توجد رسائل بعد مع ${n}. قل مرحباً!`,
  msgLoungePlaceholder: 'راسل الردهة العامة...',
  msgFriendPlaceholder: (n) => `راسل ${n}...`,
  you: 'أنت',
  playerLabel: (i) => `اللاعب ${i}`,
};

const pl: TranslationStrings = {
  navGames: 'Gry',
  navCommunity: 'Społeczność',
  languageButtonLabel: 'Zmień język',
  languageMenuLabel: 'Wybierz język aplikacji i głosu',
  voicesLabel: 'Studio głosów i dźwięków',
  accessibilityLabel: 'Ustawienia dostępności',
  muteSounds: 'Wycisz dźwięki gry',
  enableSounds: 'Włącz dźwięki gry',
  installApp: 'Zainstaluj',
  lobby: 'Lobby',

  gameSubtitles: {
    xo: 'Klasyczne 3x3',
    uno: 'Kolorowe karty akcji',
    domino: 'Kostki podwójna szóstka',
    lkarta: 'Marokańskie Hez 2',
    animals: 'Zgadywanie tak / nie',
    goalball: 'Sport dźwiękowy stereo',
    tennis: 'Kort Wielkiego Szlema',
    truthwheel: 'Zakręć, wyznaj albo kara',
  },
  playersCount: (c) => `${c} graczy`,
  playersRange: '2–4 graczy',

  heroTitle: 'Resonance',
  heroSubtitle: 'Utwórz stół, wybierz grę i zaproś znajomych albo dołącz do już otwartego stołu z czatem głosowym.',
  playersOnline: (c) => (c === 1 ? '1 gracz online' : `${c} graczy online`),
  offlineMode: 'Tryb offline',
  connectingLobby: 'Łączenie z lobby',
  upTo4Players: 'Do 4 graczy',
  screenReaderReady: 'Gotowe dla czytników ekranu',
  onlinePlayersBtn: (c, p) => `Gracze online (${c})${p > 0 ? ` · ${p} nowych` : ''}`,
  playOnlineTitle: (g) => `Graj w ${g} online`,
  playOnlineXoDesc: 'Graj z prawdziwym graczem lub utwórz prywatny pokój z czatem głosowym.',
  playOnlineMultiDesc: (max) => `Załóż pokój do ${max} graczy — łącz znajomych z botami w dowolnym momencie.`,
  roomSize: 'Rozmiar pokoju',
  findingPlayers: (g) => `Szukanie graczy do ${g}...`,
  playersInQueue: (c) => (c > 1 ? `${c} graczy w kolejce` : 'Oczekiwanie na drugiego gracza'),
  waitingForJoin: 'Oczekiwanie na dołączenie gracza',
  cancel: 'Anuluj',
  quickMatch: (g) => `Szybka gra · ${g}`,
  privateRoomTitle: 'Prywatny pokój (znajomi i boty)',
  upToSeats: (m) => `Do ${m} miejsc`,
  createRoom: (g, m) => `Utwórz pokój ${g} (${m} os.)`,
  enterRoomCode: 'Wpisz kod pokoju lub link zaproszenia',
  join: 'Dołącz',
  dismiss: 'Zamknij',
  installCardTitle: 'Zainstaluj Resonance na Androidzie',
  installCardDesc: 'Aplikacja na ekranie głównym z grami offline i czatem głosowym',
  install: 'Zainstaluj',
  yourPlayerName: 'Twoja nazwa gracza',
  enterYourName: 'Wpisz swoje imię',
  wins: 'Wygrane',
  draws: 'Remisy',
  losses: 'Przegrane',
  playVsBots: (g) => `Graj z botami · ${g}`,
  playVsBotsDesc: 'Wybierz 1 bota lub do 3 botów — działa także offline.',
  botDifficulty: 'Poziom bota',
  difficultyLabels: { easy: 'Łatwy', medium: 'Średni', hard: 'Trudny' },
  howManyBots: 'Ile botów?',
  botCountLabel: (n) => (n === 1 ? '1 bot' : `${n} boty`),
  playXoVsBot: 'Graj XO z 1 botem',
  playGameVsBots: (g, n) => `Graj w ${g} (${n === 1 ? '1 bot' : `${n} boty`})`,
  passAndPlay: 'Na jednym ekranie (2 graczy)',

  waitingRoomTitle: (g) => `Poczekalnia · ${g}`,
  waitingRoomSubtitle: (m) => `Zaproś znajomych lub uzupełnij wolne miejsca botami (maks. ${m} graczy).`,
  copyCode: 'Kopiuj kod',
  copied: 'Skopiowano',
  shareInvite: 'Udostępnij',
  linkCopied: 'Skopiowano link',
  inviteFriends: 'Zaproś znajomych',
  seatOpen: (i) => `Miejsce ${i} · Wolne`,
  addBot: 'Dodaj bota',
  youTag: ' (Ty)',
  botPlayer: 'Gracz bot',
  hostLabel: 'Gospodarz',
  readyLabel: 'Gotowy',
  fillRemainingBots: 'Uzupełnij botami',
  startGame: (c) => `Start gry (${c})`,
  waitingForHost: 'Oczekiwanie na rozpoczęcie gry przez gospodarza...',
  roundLabel: 'Runda',
  roundDraw: 'Runda zakończona remisem',
  youWonRound: 'Wygrałeś tę rundę!',
  otherWonRound: (n) => `${n} wygrał tę rundę`,
  yourTurnMark: (s) => `Twoja tura (${s})`,
  otherTurn: (n) => `Tura: ${n}`,
  yourTurn: 'Twoja tura',
  botThinking: 'Bot myśli...',
  playAgain: 'Zagraj ponownie',
  joinRematch: 'Dołącz do rewanżu',
  waitingRematch: 'Oczekiwanie na zgodę innych graczy na rewanż...',
  restartRound: 'Restart rundy',
  newDeal: 'Nowe rozdanie',
  offlineBanner: 'Tryb offline — XO, UNO, Domino i Lkarta z botami są dostępne.',
  invitedYouToPlay: (n, g) => `${n} zaprasza Cię do gry ${g}`,

  speakCommand: 'Mów komendę',
  listening: 'Słucham...',
  readTable: 'Przeczytaj stół',
  voicesShort: 'Głosy',
  stop: 'Stop',
  listeningHint: 'Powiedz „przeczytaj stół”, „dobierz”, „środek” lub zadaj pytanie...',
  preparingVoice: 'Przygotowanie głosu...',
  heardLabel: 'Usłyszano',
  quickReactions: {
    nice: { label: 'Świetnie!', spoken: 'Świetny ruch!' },
    turn: { label: 'Twoja tura!', spoken: 'Hej, teraz Twoja tura!' },
    uno: { label: 'UNO!', spoken: 'UNO! Została jedna karta!' },
    hez2: { label: 'Hez 2!', spoken: 'Hez dwa! Dobierz dwie karty!' },
    watch: { label: 'Uważaj!', spoken: 'Uważaj, mam coś mocnego!' },
    gg: { label: 'Dobra gra!', spoken: 'Dobra gra wszystkim, rewanż?' },
  },

  voiceStudioTitle: 'Głosy i dźwięki gry',
  voiceStudioSubtitle: 'Interaktywny gospodarz, głosy botów i realistyczne efekty',
  voiceEngine: 'Silnik głosu',
  studioAiVoices: 'Głosy Studio AI',
  studioAiDesc: 'Naturalne, żywe głosy',
  studioUnavailable: 'Niedostępne na serwerze',
  deviceVoice: 'Głos urządzenia',
  deviceVoiceDesc: 'Natychmiastowy głos offline',
  appAndVoiceLanguage: 'Język (aplikacja i głosy)',
  voiceVolume: 'Głośność głosu',
  gameFoleyTitle: 'Efekty dźwiękowe gry',
  gameFoleyDesc: 'Kliknięcia kamienia XO, szelest kart, stukot domina i bęben Hez 2.',
  announcerTitle: 'Głos gospodarza gry',
  announcerDesc: 'Zapowiada tury, karty specjalne, wygrane, remisy i zaproszenia.',
  botVoicesTitle: 'Głosy postaci botów',
  botVoicesDesc: 'Atlas, Zina, Rami i Nour reagują własnymi głosami.',
  reactionsTitle: 'Mówione reakcje graczy',
  reactionsDesc: 'Odtwarza krótkie okrzyki jak „UNO!” i „Hez 2!”.',
  previewVoices: 'Odsłuchaj głosy postaci',
  voiceStudioTip: 'W trakcie gry dotknij „Mów komendę”, aby powiedzieć „środek”, „dobierz”, „UNO”, „przeczytaj stół” lub zapytać gospodarza.',
  done: 'Gotowe',

  a11yTitle: 'Dostępność',
  a11ySubtitle: 'Czytnik ekranu, język, mowa i wysoki kontrast',
  a11yLanguageTitle: 'Język aplikacji i mowy',
  a11yLanguageDesc: 'Wybierz angielski, hiszpański, arabski (RTL) lub polski dla interfejsu i głosów.',
  a11ySpeechTitle: 'Komunikaty głosowe (Lektor)',
  a11ySpeechDesc: 'Odczytuje tury, zagrane karty, końce domina, wygrane, czat i zaproszenia.',
  a11yContrastTitle: 'Tryb wysokiego kontrastu',
  a11yContrastDesc: 'Czarne tło, wyraźne obramowania i dobrze widoczny fokus.',
  a11yLargeTextTitle: 'Większy tekst i przyciski',
  a11yLargeTextDesc: 'Powiększa czcionkę i etykiety kart we wszystkich grach.',
  a11yReduceMotionTitle: 'Mniej animacji',
  a11yReduceMotionDesc: 'Ogranicza efekty ruchu dla spokojniejszego widoku.',
  testVoiceReader: 'Testuj lektora',
  openVoicesStudio: 'Studio głosów i mikrofonu',
  a11yFooterNote: 'Działa płynnie z TalkBack (Android), VoiceOver i klawiaturą. Użyj strzałek i Enter na planszy XO.',
  testSpeechSample: 'Lektor dostępności Resonance jest aktywny. Możesz grać w XO, UNO, Domino, marokańską Lkartę, Quiz o Zwierzętach, Goalball i Tenis głosowo.',

  installModalTitle: 'Zainstaluj Resonance',
  installModalSubtitle: 'Aplikacja na Androida · Offline i Online',
  installModalBody: 'Zainstaluj Resonance na telefonie z Androidem, aby grać na pełnym ekranie przy stołach online z czatem głosowym i offline z botami.',
  installNowBtn: 'Zainstaluj na Androidzie',
  installIosTitle: 'Instalacja na iPhone lub iPad',
  installAndroidTitle: 'Instalacja na Androidzie (Chrome)',
  close: 'Zamknij',

  groupVoiceChat: 'Grupowy czat głosowy',
  liveInVoice: (time, c) => `Na żywo · ${time} · ${c} na głosie`,
  playersTalking: (c) => `${c} graczy rozmawia na głosie`,
  upToTalkLive: (c) => `Do ${c} graczy może rozmawiać na żywo`,
  inviteToTalk: 'Dodaj lub zaproś graczy do rozmowy',
  invite: 'Zaproś',
  startVoiceChat: 'Rozpocznij czat głosowy',
  joinVoiceChat: 'Dołącz do rozmowy',
  mute: 'Wycisz',
  unmute: 'Odcisz',
  speaker: 'Głośnik',
  deafened: 'Wyciszone',
  leave: 'Opuść',
  roomChat: 'Czat pokoju',
  messagesCount: (c) => `${c} wiadomości`,
  noMessagesYet: 'Brak wiadomości. Przywitaj się lub wybierz szybką odpowiedź.',
  writeMessage: 'Napisz wiadomość...',
  send: 'Wyślij wiadomość',

  communityTitle: 'Społeczność i gracze online',
  communitySubtitle: 'Znajduj graczy online, wysyłaj zaproszenia do znajomych, rozmawiaj i zapraszaj do gry.',
  onlineLabel: (c) => `${c} online`,
  recentLabel: (c) => `${c} ostatnio`,
  friendsCount: (c) => `${c} znajomych`,
  pendingRequestsCount: (c) => `${c} oczekujących zaproszeń`,
  refresh: 'Odśwież',
  backToGames: 'Wróć do gier',
  friendRequestsTitle: (c) => `Zaproszenia do znajomych (${c})`,
  wantsFriend: 'chce zostać Twoim znajomym',
  accept: 'Akceptuj',
  onlinePlayersTitle: (c) => `Gracze (${c})`,
  onlineSectionTitle: (c) => `Online (${c})`,
  recentSectionTitle: (c) => `Ostatnio aktywni · 24h (${c})`,
  activeJustNow: 'Aktywny przed chwilą',
  activeMinutesAgo: (m) => `Aktywny ${m} min temu`,
  activeHoursAgo: (h) => `Aktywny ${h} godz. temu`,
  activeRecently: 'Aktywny niedawno',
  searchOnlinePlaceholder: 'Szukaj graczy online i ostatnio aktywnych...',
  noMatchingPlayers: 'Brak pasujących graczy online lub ostatnio aktywnych.',
  statusPlaying: (g, v) => `Gra w ${g}${v ? ' · Na głosie' : ''}`,
  statusWaiting: (g) => `Czeka w ${g}`,
  statusInLobby: 'W lobby',
  chat: 'Czat',
  requestSent: 'Wysłano',
  addFriend: 'Dodaj',
  friendsTitle: (c) => `Znajomi (${c})`,
  noFriendsYet: 'Nie masz jeszcze znajomych. Wyślij zaproszenie graczowi powyżej, aby pisać i zapraszać do gier.',
  onlineNow: 'Online teraz',
  offlineLabel: 'Offline',
  message: 'Wiadomość',
  globalLounge: 'Czat główny',
  globalLoungeTitle: 'Globalny czat lobby',
  globalLoungeDesc: 'Rozmawiaj ze wszystkimi graczami online w Resonance',
  directChatTitle: (n) => `Czat prywatny · ${n}`,
  privateMessagesOnline: 'Wiadomości prywatne · Online teraz',
  privateMessages: 'Wiadomości prywatne',
  roomCodeLabel: (c) => `Pokój ${c}`,
  emptyLoungePrompt: 'Rozpocznij rozmowę lub zapytaj, kto chce zagrać w XO, UNO, Domino albo Lkartę!',
  emptyDmPrompt: (n) => `Brak wiadomości z ${n}. Przywitaj się!`,
  msgLoungePlaceholder: 'Napisz na czacie głównym...',
  msgFriendPlaceholder: (n) => `Napisz do ${n}...`,
  you: 'Ty',
  playerLabel: (i) => `Gracz ${i}`,
};

const es: TranslationStrings = {
  navGames: 'Juegos',
  navCommunity: 'Comunidad',
  languageButtonLabel: 'Cambiar idioma',
  languageMenuLabel: 'Selecciona el idioma de la app y la voz',
  voicesLabel: 'Estudio de voces y audio',
  accessibilityLabel: 'Ajustes de accesibilidad',
  muteSounds: 'Silenciar sonidos del juego',
  enableSounds: 'Activar sonidos del juego',
  installApp: 'Instalar app',
  lobby: 'Sala',

  gameSubtitles: {
    xo: 'Clásico 3x3',
    uno: 'Cartas de color y acción',
    domino: 'Fichas doble seis',
    lkarta: 'Hez 2 marroquí',
    animals: 'Adivinanzas de sí / no',
    goalball: 'Deporte de audio espacial',
    tennis: 'Pista Grand Slam',
    truthwheel: 'Gira, confiesa o reto',
  },
  playersCount: (c) => `${c} jugadores`,
  playersRange: '2–4 jugadores',

  heroTitle: 'Resonance',
  heroSubtitle:
    'Crea una mesa para elegir tu juego e invitar amigos, o únete a una mesa abierta con chat de voz en vivo.',
  playersOnline: (c) => `${c} ${c === 1 ? 'jugador' : 'jugadores'} en línea`,
  offlineMode: 'Modo sin conexión',
  connectingLobby: 'Conectando a la sala',
  upTo4Players: 'Hasta 4 jugadores',
  screenReaderReady: 'Compatible con lector de pantalla',
  onlinePlayersBtn: (c, p) => `Jugadores en línea (${c})${p > 0 ? ` · ${p} nuevos` : ''}`,
  playOnlineTitle: (g) => `Jugar ${g} en línea`,
  playOnlineXoDesc: 'Juega contra otra persona o crea una sala privada con chat de voz.',
  playOnlineMultiDesc: (max) => `Crea una sala para hasta ${max} jugadores: combina amigos con bots cuando quieras.`,
  roomSize: 'Tamaño de la sala',
  findingPlayers: (g) => `Buscando jugadores de ${g}...`,
  playersInQueue: (c) => (c > 1 ? `${c} jugadores en cola` : 'Esperando a otro jugador'),
  waitingForJoin: 'Esperando a que se una otro jugador',
  cancel: 'Cancelar',
  quickMatch: (g) => `Partida rápida · ${g}`,
  privateRoomTitle: 'Sala privada (amigos y bots)',
  upToSeats: (m) => `Hasta ${m} asientos`,
  createRoom: (g, m) => `Crear sala de ${g} (${m}J)`,
  enterRoomCode: 'Introduce el código o enlace de invitación',
  join: 'Unirse',
  dismiss: 'Cerrar',
  installCardTitle: 'Instala Resonance en Android',
  installCardDesc: 'App de pantalla de inicio con juegos sin conexión y chat de voz grupal',
  install: 'Instalar',
  yourPlayerName: 'Tu nombre de jugador',
  enterYourName: 'Introduce tu nombre',
  wins: 'Victorias',
  draws: 'Empates',
  losses: 'Derrotas',
  playVsBots: (g) => `Jugar contra bots · ${g}`,
  playVsBotsDesc: 'Elige entre 1 y 3 bots; funciona incluso sin conexión.',
  botDifficulty: 'Dificultad del bot',
  difficultyLabels: { easy: 'Fácil', medium: 'Media', hard: 'Difícil' },
  howManyBots: '¿Cuántos bots?',
  botCountLabel: (n) => `${n} ${n === 1 ? 'bot' : 'bots'}`,
  playXoVsBot: 'Jugar XO vs 1 bot',
  playGameVsBots: (g, n) => `Jugar ${g} vs ${n} ${n === 1 ? 'bot' : 'bots'}`,
  passAndPlay: 'Pasar y jugar (2 jugadores)',

  waitingRoomTitle: (g) => `Sala de espera · ${g}`,
  waitingRoomSubtitle: (m) => `Invita a tus amigos o rellena los asientos libres con bots (hasta ${m} jugadores).`,
  copyCode: 'Copiar código',
  copied: 'Copiado',
  shareInvite: 'Compartir invitación',
  linkCopied: 'Enlace copiado',
  inviteFriends: 'Invitar amigos',
  seatOpen: (i) => `Asiento ${i} · Libre`,
  addBot: 'Añadir bot',
  youTag: ' (Tú)',
  botPlayer: 'Bot',
  hostLabel: 'Anfitrión',
  readyLabel: 'Listo',
  fillRemainingBots: 'Rellenar con bots',
  startGame: (c) => `Iniciar juego (${c}J)`,
  waitingForHost: 'Esperando a que el anfitrión inicie la partida...',
  roundLabel: 'Ronda',
  roundDraw: 'La ronda terminó en empate',
  youWonRound: 'Has ganado esta ronda',
  otherWonRound: (n) => `${n} ganó esta ronda`,
  yourTurnMark: (s) => `Tu turno (${s})`,
  otherTurn: (n) => `Turno de ${n}`,
  yourTurn: 'Tu turno',
  botThinking: 'El bot está pensando...',
  playAgain: 'Jugar de nuevo',
  joinRematch: 'Unirse a la revancha',
  waitingRematch: 'Esperando a que los demás acepten la revancha...',
  restartRound: 'Reiniciar ronda',
  newDeal: 'Nuevo reparto',
  offlineBanner: 'Modo sin conexión: XO, UNO, Dominó y Lkarta contra bots disponibles.',
  invitedYouToPlay: (n, g) => `${n} te invitó a jugar ${g}`,

  speakCommand: 'Decir comando',
  listening: 'Escuchando...',
  readTable: 'Leer mesa',
  voicesShort: 'Voces',
  stop: 'Detener',
  listeningHint: 'Di "leer tablero", "robar", "centro" o haz una pregunta...',
  preparingVoice: 'Preparando voz...',
  heardLabel: 'Escuchado',
  quickReactions: {
    nice: { label: '¡Bien!', spoken: '¡Buena jugada!' },
    turn: { label: '¡Tu turno!', spoken: '¡Eh, es tu turno!' },
    uno: { label: '¡UNO!', spoken: '¡UNO! ¡Queda una carta!' },
    hez2: { label: '¡Hez 2!', spoken: '¡Hez dos! ¡Roba dos cartas!' },
    watch: { label: '¡Cuidado!', spoken: '¡Cuidado, tengo algo fuerte!' },
    gg: { label: '¡Buena partida!', spoken: '¡Buena partida a todos, revancha?' },
  },

  voiceStudioTitle: 'Voces y audio del juego',
  voiceStudioSubtitle: 'Anfitrión interactivo, voces de bots y efectos realistas',
  voiceEngine: 'Motor de voz',
  studioAiVoices: 'Voces IA de estudio',
  studioAiDesc: 'Voces naturales y expresivas',
  studioUnavailable: 'No disponible en el servidor',
  deviceVoice: 'Voz del dispositivo',
  deviceVoiceDesc: 'Lectura instantánea sin conexión',
  appAndVoiceLanguage: 'Idioma (app y voces)',
  voiceVolume: 'Volumen de voz',
  gameFoleyTitle: 'Efectos de sonido del juego',
  gameFoleyDesc: 'Toques de XO, cartas, fichas de dominó y darbuka de Hez 2.',
  announcerTitle: 'Anfitrión narrador',
  announcerDesc: 'Anuncia turnos, cartas especiales, victorias, empates e invitaciones.',
  botVoicesTitle: 'Voces de los bots',
  botVoicesDesc: 'Atlas, Zina, Rami y Nour reaccionan con sus propias voces.',
  reactionsTitle: 'Reacciones habladas',
  reactionsDesc: 'Reproduce avisos rápidos como "¡UNO!" y "¡Hez 2!" en la mesa.',
  previewVoices: 'Escuchar voces de personajes',
  voiceStudioTip:
    'Durante cualquier partida, pulsa Decir comando para decir "centro", "robar", "UNO", "leer tablero" o preguntarle al anfitrión.',
  done: 'Listo',

  a11yTitle: 'Accesibilidad',
  a11ySubtitle: 'Lector de pantalla, idioma, voz y alto contraste',
  a11yLanguageTitle: 'Idioma de la app y voz',
  a11yLanguageDesc: 'Elige inglés, español, árabe (RTL) o polaco en pantallas y voces.',
  a11ySpeechTitle: 'Anuncios hablados (Lector de voz)',
  a11ySpeechDesc: 'Lee en voz alta turnos, cartas jugadas, extremos del dominó, victorias, chat e invitaciones.',
  a11yContrastTitle: 'Modo de alto contraste',
  a11yContrastDesc: 'Cambia a fondo negro puro, bordes brillantes y foco de alta visibilidad.',
  a11yLargeTextTitle: 'Texto y controles más grandes',
  a11yLargeTextDesc: 'Aumenta el tamaño de fuente y etiquetas de cartas en todos los juegos.',
  a11yReduceMotionTitle: 'Reducir animaciones',
  a11yReduceMotionDesc: 'Minimiza los movimientos para una visualización más tranquila.',
  testVoiceReader: 'Probar lector de voz',
  openVoicesStudio: 'Estudio de voces y micrófono',
  a11yFooterNote:
    'Funciona perfectamente con TalkBack en Android, VoiceOver en iOS y teclado. Usa las flechas y Enter en el tablero de XO.',
  testSpeechSample:
    'El lector de voz de accesibilidad de Resonance está activo. Puedes jugar XO, UNO, Dominó, Lkarta marroquí, Adivinar animales, Goalball y Tenis con anuncios y comandos de voz.',

  installModalTitle: 'Instalar Resonance',
  installModalSubtitle: 'App para Android · Sin conexión y en línea',
  installModalBody:
    'Instala Resonance directamente en tu teléfono Android para jugar a pantalla completa, mesas en vivo con chat de voz y práctica sin conexión contra bots.',
  installNowBtn: 'Instalar app Android ahora',
  installIosTitle: 'Instalar en iPhone o iPad',
  installAndroidTitle: 'Instalar en Android (Chrome)',
  close: 'Cerrar',

  groupVoiceChat: 'Chat de voz grupal',
  liveInVoice: (time, c) => `En vivo · ${time} · ${c} en voz`,
  playersTalking: (c) => `${c} ${c === 1 ? 'jugador habla' : 'jugadores hablan'} en voz`,
  upToTalkLive: (c) => `Hasta ${c} jugadores pueden hablar en vivo`,
  inviteToTalk: 'Añade o invita jugadores para hablar en vivo',
  invite: 'Invitar',
  startVoiceChat: 'Iniciar chat de voz',
  joinVoiceChat: 'Unirse al chat de voz',
  mute: 'Silenciar',
  unmute: 'Activar micro',
  speaker: 'Altavoz',
  deafened: 'Ensordecido',
  leave: 'Salir',
  roomChat: 'Chat de la sala',
  messagesCount: (c) => `${c} ${c === 1 ? 'mensaje' : 'mensajes'}`,
  noMessagesYet: 'Aún no hay mensajes. Saluda o pulsa una respuesta rápida abajo.',
  writeMessage: 'Escribe un mensaje...',
  send: 'Enviar mensaje',

  communityTitle: 'Comunidad y jugadores en línea',
  communitySubtitle: 'Encuentra jugadores en línea, envía solicitudes de amistad, chatea en vivo e invita a tu mesa.',
  onlineLabel: (c) => `${c} en línea`,
  recentLabel: (c) => `${c} recientes`,
  friendsCount: (c) => `${c} ${c === 1 ? 'amigo' : 'amigos'}`,
  pendingRequestsCount: (c) => `${c} ${c === 1 ? 'solicitud pendiente' : 'solicitudes pendientes'}`,
  refresh: 'Actualizar',
  backToGames: 'Volver a los juegos',
  friendRequestsTitle: (c) => `Solicitudes de amistad (${c})`,
  wantsFriend: 'quiere ser tu amigo',
  accept: 'Aceptar',
  onlinePlayersTitle: (c) => `Jugadores (${c})`,
  onlineSectionTitle: (c) => `En línea (${c})`,
  recentSectionTitle: (c) => `Activos recientemente · 24h (${c})`,
  activeJustNow: 'Activo hace un momento',
  activeMinutesAgo: (m) => `Activo hace ${m} min`,
  activeHoursAgo: (h) => `Activo hace ${h} h`,
  activeRecently: 'Activo recientemente',
  searchOnlinePlaceholder: 'Buscar jugadores en línea y recientes...',
  noMatchingPlayers: 'No hay jugadores coincidentes en línea ni recientes.',
  statusPlaying: (g, v) => `Jugando ${g}${v ? ' · En voz' : ''}`,
  statusWaiting: (g) => `Esperando en ${g}`,
  statusInLobby: 'En la sala',
  chat: 'Chat',
  requestSent: 'Solicitud enviada',
  addFriend: 'Añadir amigo',
  friendsTitle: (c) => `Amigos (${c})`,
  noFriendsYet: 'Aún no tienes amigos añadidos. Envía una solicitud a cualquier jugador para chatear e invitarle a jugar.',
  onlineNow: 'En línea ahora',
  offlineLabel: 'Desconectado',
  message: 'Mensaje',
  globalLounge: 'Sala global',
  globalLoungeTitle: 'Chat de la sala global',
  globalLoungeDesc: 'Habla con todos los que están en línea ahora en Resonance',
  directChatTitle: (n) => `Chat directo · ${n}`,
  privateMessagesOnline: 'Mensajes privados · En línea ahora',
  privateMessages: 'Mensajes privados',
  roomCodeLabel: (c) => `Sala ${c}`,
  emptyLoungePrompt: '¡Empieza una conversación o pregunta quién quiere jugar una partida!',
  emptyDmPrompt: (n) => `Aún no hay mensajes con ${n}. ¡Di hola!`,
  msgLoungePlaceholder: 'Escribe en la sala global...',
  msgFriendPlaceholder: (n) => `Mensaje a ${n}...`,
  you: 'Tú',
  playerLabel: (i) => `Jugador ${i}`,
};

export const TRANSLATIONS: Record<AppLocale, TranslationStrings> = { en, es, ar, pl };

export function detectInitialLocale(): AppLocale {
  try {
    const saved = localStorage.getItem('ewilkarim_lang_v1');
    if (saved === 'en' || saved === 'es' || saved === 'ar' || saved === 'pl') return saved;
  } catch {
    // ignore storage errors
  }
  if (typeof navigator !== 'undefined') {
    const nav = (navigator.language || '').toLowerCase();
    if (nav.startsWith('es')) return 'es';
    if (nav.startsWith('ar')) return 'ar';
    if (nav.startsWith('pl')) return 'pl';
  }
  return 'en';
}
