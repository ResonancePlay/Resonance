import type {
  AnimalsHistoryEntry,
  AnimalsPhase,
  AnimalsViewState,
  AppLocale,
  GameAction,
  LocalizedText,
} from '../protocol.ts';
import { localizeGameActionSummary } from '../i18nGameText.ts';

export const ANIMALS_MAX_QUESTIONS = 15;

export type AnimalTrait =
  | 'mammal'
  | 'bird'
  | 'reptile'
  | 'amphibian'
  | 'fish'
  | 'insect'
  | 'pet'
  | 'farm'
  | 'wild'
  | 'ocean'
  | 'water'
  | 'land'
  | 'fly'
  | 'swim'
  | 'legs4'
  | 'legs2'
  | 'legs0'
  | 'fur'
  | 'feathers'
  | 'scales'
  | 'big'
  | 'small'
  | 'carnivore'
  | 'herbivore'
  | 'stripes'
  | 'spots'
  | 'tail'
  | 'desert'
  | 'cold'
  | 'forest'
  | 'night'
  | 'fast'
  | 'jump';

export interface AnimalCatalogItem {
  id: string;
  names: {
    en: string;
    ar: string;
    pl: string;
    es: string;
  };
  aliases: string[];
  category: 'pet' | 'farm' | 'wild' | 'water' | 'sky';
  traits: AnimalTrait[];
}

export const ANIMAL_CATALOG: AnimalCatalogItem[] = [
  {
    id: 'cat',
    names: { en: 'Cat', ar: 'قطة', pl: 'Kot', es: 'Gato' },
    aliases: ['cat', 'kitty', 'kitten', 'feline', 'قطة', 'قط', 'بسة', 'kot', 'kotek', 'kocica', 'gato', 'gata', 'gatito', 'minino'],
    category: 'pet',
    traits: ['mammal', 'pet', 'land', 'legs4', 'fur', 'small', 'carnivore', 'tail', 'night', 'jump', 'fast'],
  },
  {
    id: 'dog',
    names: { en: 'Dog', ar: 'كلب', pl: 'Pies', es: 'Perro' },
    aliases: ['dog', 'puppy', 'canine', 'كلب', 'جرو', 'pies', 'piesek', 'perro', 'perra', 'cachorro', 'perrito'],
    category: 'pet',
    traits: ['mammal', 'pet', 'land', 'legs4', 'fur', 'small', 'carnivore', 'tail', 'fast', 'swim'],
  },
  {
    id: 'rabbit',
    names: { en: 'Rabbit', ar: 'أرنب', pl: 'Królik', es: 'Conejo' },
    aliases: ['rabbit', 'bunny', 'hare', 'أرنب', 'ارنب', 'królik', 'krolik', 'zając', 'conejo', 'conejito', 'liebre'],
    category: 'pet',
    traits: ['mammal', 'pet', 'farm', 'wild', 'land', 'legs4', 'fur', 'small', 'herbivore', 'tail', 'jump', 'fast', 'forest'],
  },
  {
    id: 'horse',
    names: { en: 'Horse', ar: 'حصان', pl: 'Koń', es: 'Caballo' },
    aliases: ['horse', 'pony', 'stallion', 'mare', 'حصان', 'فرس', 'خيل', 'koń', 'kon', 'kucyk', 'caballo', 'yegua', 'potro', 'poni'],
    category: 'farm',
    traits: ['mammal', 'farm', 'land', 'legs4', 'fur', 'big', 'herbivore', 'tail', 'fast', 'jump'],
  },
  {
    id: 'cow',
    names: { en: 'Cow', ar: 'بقرة', pl: 'Krowa', es: 'Vaca' },
    aliases: ['cow', 'bull', 'cattle', 'calf', 'بقرة', 'بقر', 'ثور', 'krowa', 'byk', 'vaca', 'toro', 'ternero'],
    category: 'farm',
    traits: ['mammal', 'farm', 'land', 'legs4', 'fur', 'big', 'herbivore', 'spots', 'tail'],
  },
  {
    id: 'sheep',
    names: { en: 'Sheep', ar: 'خروف', pl: 'Owca', es: 'Oveja' },
    aliases: ['sheep', 'lamb', 'ram', 'خروف', 'نعجة', 'غنم', 'owca', 'baran', 'jagnię', 'oveja', 'cordero', 'carnero'],
    category: 'farm',
    traits: ['mammal', 'farm', 'land', 'legs4', 'fur', 'herbivore', 'tail'],
  },
  {
    id: 'camel',
    names: { en: 'Camel', ar: 'جمل', pl: 'Wielbłąd', es: 'Camello' },
    aliases: ['camel', 'dromedary', 'جمل', 'ناقة', 'إبل', 'wielbłąd', 'wielblad', 'camello', 'dromedario'],
    category: 'farm',
    traits: ['mammal', 'farm', 'wild', 'land', 'desert', 'legs4', 'fur', 'big', 'herbivore', 'tail'],
  },
  {
    id: 'lion',
    names: { en: 'Lion', ar: 'أسد', pl: 'Lew', es: 'León' },
    aliases: ['lion', 'أسد', 'اسد', 'لبؤة', 'lew', 'lwica', 'leon', 'león', 'leona'],
    category: 'wild',
    traits: ['mammal', 'wild', 'land', 'legs4', 'fur', 'big', 'carnivore', 'tail', 'fast'],
  },
  {
    id: 'tiger',
    names: { en: 'Tiger', ar: 'نمر', pl: 'Tygrys', es: 'Tigre' },
    aliases: ['tiger', 'نمر', 'ببر', 'tygrys', 'tigre'],
    category: 'wild',
    traits: ['mammal', 'wild', 'land', 'legs4', 'fur', 'big', 'carnivore', 'stripes', 'tail', 'fast', 'swim', 'forest'],
  },
  {
    id: 'elephant',
    names: { en: 'Elephant', ar: 'فيل', pl: 'Słoń', es: 'Elefante' },
    aliases: ['elephant', 'فيل', 'słoń', 'slon', 'elefante'],
    category: 'wild',
    traits: ['mammal', 'wild', 'land', 'legs4', 'big', 'herbivore', 'tail'],
  },
  {
    id: 'giraffe',
    names: { en: 'Giraffe', ar: 'زرافة', pl: 'Żyrafa', es: 'Jirafa' },
    aliases: ['giraffe', 'زرافة', 'زرافه', 'żyrafa', 'zyrafa', 'jirafa'],
    category: 'wild',
    traits: ['mammal', 'wild', 'land', 'legs4', 'fur', 'big', 'herbivore', 'spots', 'tail'],
  },
  {
    id: 'zebra',
    names: { en: 'Zebra', ar: 'حمار وحشي', pl: 'Zebra', es: 'Cebra' },
    aliases: ['zebra', 'حمار وحشي', 'حمار مخطط', 'cebra'],
    category: 'wild',
    traits: ['mammal', 'wild', 'land', 'legs4', 'fur', 'big', 'herbivore', 'stripes', 'tail', 'fast'],
  },
  {
    id: 'bear',
    names: { en: 'Bear', ar: 'دب', pl: 'Niedźwiedź', es: 'Oso' },
    aliases: ['bear', 'grizzly', 'دب', 'niedźwiedź', 'niedzwiedz', 'miś', 'mis', 'oso', 'osa'],
    category: 'wild',
    traits: ['mammal', 'wild', 'land', 'legs4', 'fur', 'big', 'carnivore', 'forest', 'swim', 'cold'],
  },
  {
    id: 'fox',
    names: { en: 'Fox', ar: 'ثعلب', pl: 'Lis', es: 'Zorro' },
    aliases: ['fox', 'ثعلب', 'lis', 'zorro', 'zorra'],
    category: 'wild',
    traits: ['mammal', 'wild', 'land', 'legs4', 'fur', 'small', 'carnivore', 'tail', 'forest', 'night', 'fast', 'desert'],
  },
  {
    id: 'wolf',
    names: { en: 'Wolf', ar: 'ذئب', pl: 'Wilk', es: 'Lobo' },
    aliases: ['wolf', 'ذئب', 'ذيب', 'wilk', 'lobo', 'loba'],
    category: 'wild',
    traits: ['mammal', 'wild', 'land', 'legs4', 'fur', 'carnivore', 'tail', 'forest', 'cold', 'night', 'fast'],
  },
  {
    id: 'monkey',
    names: { en: 'Monkey', ar: 'قرد', pl: 'Małpa', es: 'Mono' },
    aliases: ['monkey', 'ape', 'chimp', 'قرد', 'نسناس', 'małpa', 'malpa', 'mono', 'mona', 'simio'],
    category: 'wild',
    traits: ['mammal', 'wild', 'land', 'legs2', 'fur', 'small', 'herbivore', 'tail', 'forest', 'jump'],
  },
  {
    id: 'panda',
    names: { en: 'Panda', ar: 'باندا', pl: 'Panda', es: 'Panda' },
    aliases: ['panda', 'باندا', 'دب الباندا', 'oso panda'],
    category: 'wild',
    traits: ['mammal', 'wild', 'land', 'legs4', 'fur', 'big', 'herbivore', 'forest', 'spots'],
  },
  {
    id: 'dolphin',
    names: { en: 'Dolphin', ar: 'دلفين', pl: 'Delfin', es: 'Delfín' },
    aliases: ['dolphin', 'دلفين', 'دولفين', 'delfin', 'delfín'],
    category: 'water',
    traits: ['mammal', 'wild', 'ocean', 'water', 'swim', 'legs0', 'carnivore', 'tail', 'fast', 'jump'],
  },
  {
    id: 'whale',
    names: { en: 'Whale', ar: 'حوت', pl: 'Wieloryb', es: 'Ballena' },
    aliases: ['whale', 'حوت', 'wieloryb', 'ballena'],
    category: 'water',
    traits: ['mammal', 'wild', 'ocean', 'water', 'swim', 'legs0', 'big', 'carnivore', 'tail', 'cold'],
  },
  {
    id: 'shark',
    names: { en: 'Shark', ar: 'قرش', pl: 'Rekin', es: 'Tiburón' },
    aliases: ['shark', 'قرش', 'سمك القرش', 'rekin', 'tiburon', 'tiburón'],
    category: 'water',
    traits: ['fish', 'wild', 'ocean', 'water', 'swim', 'legs0', 'big', 'carnivore', 'tail', 'fast'],
  },
  {
    id: 'turtle',
    names: { en: 'Turtle', ar: 'سلحفاة', pl: 'Żółw', es: 'Tortuga' },
    aliases: ['turtle', 'tortoise', 'سلحفاة', 'سلحفاه', 'żółw', 'zolw', 'tortuga'],
    category: 'water',
    traits: ['reptile', 'pet', 'wild', 'ocean', 'water', 'land', 'swim', 'legs4', 'scales', 'small', 'herbivore'],
  },
  {
    id: 'frog',
    names: { en: 'Frog', ar: 'ضفدع', pl: 'Żaba', es: 'Rana' },
    aliases: ['frog', 'toad', 'ضفدع', 'ضفدعة', 'żaba', 'zaba', 'rana', 'sapo'],
    category: 'water',
    traits: ['amphibian', 'wild', 'water', 'land', 'swim', 'legs4', 'small', 'carnivore', 'jump', 'night'],
  },
  {
    id: 'eagle',
    names: { en: 'Eagle', ar: 'نسر', pl: 'Orzeł', es: 'Águila' },
    aliases: ['eagle', 'hawk', 'falcon', 'نسر', 'صقر', 'عقاب', 'orzeł', 'orzel', 'aguila', 'águila', 'halcon', 'halcón'],
    category: 'sky',
    traits: ['bird', 'wild', 'fly', 'legs2', 'feathers', 'carnivore', 'tail', 'fast'],
  },
  {
    id: 'owl',
    names: { en: 'Owl', ar: 'بومة', pl: 'Sowa', es: 'Búho' },
    aliases: ['owl', 'بومة', 'بوم', 'sowa', 'buho', 'búho', 'lechuza'],
    category: 'sky',
    traits: ['bird', 'wild', 'fly', 'legs2', 'feathers', 'small', 'carnivore', 'night', 'forest'],
  },
  {
    id: 'penguin',
    names: { en: 'Penguin', ar: 'بطريق', pl: 'Pingwin', es: 'Pingüino' },
    aliases: ['penguin', 'بطريق', 'pingwin', 'pinguino', 'pingüino'],
    category: 'sky',
    traits: ['bird', 'wild', 'ocean', 'water', 'land', 'swim', 'legs2', 'feathers', 'carnivore', 'cold'],
  },
  {
    id: 'snake',
    names: { en: 'Snake', ar: 'ثعبان', pl: 'Wąż', es: 'Serpiente' },
    aliases: ['snake', 'cobra', 'viper', 'python', 'ثعبان', 'أفعى', 'افعى', 'حية', 'wąż', 'waz', 'serpiente', 'culebra', 'vibora', 'víbora'],
    category: 'wild',
    traits: ['reptile', 'wild', 'land', 'legs0', 'scales', 'carnivore', 'desert', 'forest', 'fast'],
  },
  {
    id: 'crocodile',
    names: { en: 'Crocodile', ar: 'تمساح', pl: 'Krokodyl', es: 'Cocodrilo' },
    aliases: ['crocodile', 'alligator', 'croc', 'تمساح', 'krokodyl', 'cocodrilo', 'caiman', 'caimán'],
    category: 'water',
    traits: ['reptile', 'wild', 'water', 'land', 'swim', 'legs4', 'scales', 'big', 'carnivore', 'tail'],
  },
  {
    id: 'butterfly',
    names: { en: 'Butterfly', ar: 'فراشة', pl: 'Motyl', es: 'Mariposa' },
    aliases: ['butterfly', 'moth', 'فراشة', 'فراشه', 'motyl', 'mariposa'],
    category: 'sky',
    traits: ['insect', 'wild', 'fly', 'small', 'herbivore', 'spots', 'forest'],
  },
];

export interface BotTraitQuestion {
  trait: AnimalTrait;
  question: {
    en: string;
    ar: string;
    pl: string;
    es: string;
  };
  keywords: RegExp;
}

export const TRAIT_QUESTIONS: BotTraitQuestion[] = [
  {
    trait: 'mammal',
    question: {
      en: 'Is it a mammal?',
      ar: 'هل هو من الثدييات؟',
      pl: 'Czy to ssak?',
      es: '¿Es un mamífero?',
    },
    keywords: /mammal|ثديي|ثدييات|ssak|mamífer|mamifer/,
  },
  {
    trait: 'bird',
    question: {
      en: 'Is it a bird?',
      ar: 'هل هو طائر؟',
      pl: 'Czy to ptak?',
      es: '¿Es un ave?',
    },
    keywords: /\bbird\b|طائر|طيور|(?<![\p{L}])(?:ال)?طير(?![\p{L}])|ptak|\bave\b|pájar|pajar/u,
  },
  {
    trait: 'reptile',
    question: {
      en: 'Is it a reptile?',
      ar: 'هل هو من الزواحف؟',
      pl: 'Czy to gad?',
      es: '¿Es un reptil?',
    },
    keywords: /reptile|زاحف|زواحف|\bgad\b|reptil/,
  },
  {
    trait: 'fish',
    question: {
      en: 'Is it a fish?',
      ar: 'هل هو سمكة؟',
      pl: 'Czy to ryba?',
      es: '¿Es un pez?',
    },
    keywords: /\bfish\b|سمك|سمكة|ryb|\bpez\b|peces/,
  },
  {
    trait: 'insect',
    question: {
      en: 'Is it an insect?',
      ar: 'هل هو حشرة؟',
      pl: 'Czy to owad?',
      es: '¿Es un insecto?',
    },
    keywords: /insect|bug|حشرة|حشره|owad|insecto|bicho/,
  },
  {
    trait: 'pet',
    question: {
      en: 'Is it commonly kept as a pet?',
      ar: 'هل هو حيوان أليف؟',
      pl: 'Czy to zwierzę domowe?',
      es: '¿Es una mascota?',
    },
    keywords: /\bpet\b|house|domestic|أليف|اليف|منزلي|domow|mascota|doméstic|domestic/,
  },
  {
    trait: 'farm',
    question: {
      en: 'Does it live on a farm?',
      ar: 'هل يعيش في المزرعة؟',
      pl: 'Czy żyje na farmie?',
      es: '¿Vive en una granja?',
    },
    keywords: /\bfarm\b|مزرعة|مزرعه|farmie|wieś|wies|granja/,
  },
  {
    trait: 'wild',
    question: {
      en: 'Is it a wild animal?',
      ar: 'هل هو حيوان بري؟',
      pl: 'Czy to dzikie zwierzę?',
      es: '¿Es un animal salvaje?',
    },
    keywords: /\bwild\b|بري|برية|dzik|salvaje/,
  },
  {
    trait: 'ocean',
    question: {
      en: 'Does it live in the ocean or sea?',
      ar: 'هل يعيش في البحر أو المحيط؟',
      pl: 'Czy żyje w oceanie lub morzu?',
      es: '¿Vive en el mar o en el océano?',
    },
    keywords: /ocean|\bsea\b|بحر|محيط|ocean|morz|\bmar\b|océano|oceano/,
  },
  {
    trait: 'water',
    question: {
      en: 'Does it live in or near water?',
      ar: 'هل يعيش في الماء أو بالقرب منه؟',
      pl: 'Czy żyje w wodzie lub blisko wody?',
      es: '¿Vive en el agua o cerca del agua?',
    },
    keywords: /water|river|lake|ماء|مياه|نهر|بحيرة|wod|agua|\br[ií]o\b|lago/,
  },
  {
    trait: 'fly',
    question: {
      en: 'Can it fly?',
      ar: 'هل يستطيع الطيران؟',
      pl: 'Czy potrafi latać?',
      es: '¿Puede volar?',
    },
    keywords: /\bfly\b|wings|يطير|طيران|أجنحة|اجنحة|lata|skrzyd|volar|vuela|alas/,
  },
  {
    trait: 'swim',
    question: {
      en: 'Can it swim well?',
      ar: 'هل يستطيع السباحة؟',
      pl: 'Czy potrafi pływać?',
      es: '¿Sabe nadar?',
    },
    keywords: /\bswim\b|يسبح|سباحة|سباحه|pływ|plyw|nadar|nada\b/,
  },
  {
    trait: 'legs4',
    question: {
      en: 'Does it have 4 legs?',
      ar: 'هل لديه 4 أرجل؟',
      pl: 'Czy ma 4 nogi?',
      es: '¿Tiene 4 patas?',
    },
    keywords: /4\s*leg|four\s*leg|4\s*أرجل|أربع\s*أرجل|اربع\s*ارجل|4\s*nog|cztery\s*nog|4\s*łap|cztery\s*łap|4\s*pata|cuatro\s*pata/,
  },
  {
    trait: 'legs2',
    question: {
      en: 'Does it walk on 2 legs?',
      ar: 'هل يمشي على رجلين؟',
      pl: 'Czy ma 2 nogi?',
      es: '¿Camina sobre 2 patas?',
    },
    keywords: /2\s*leg|two\s*leg|رجلين|ساقين|2\s*nog|dwie\s*nog|2\s*pata|dos\s*pata/,
  },
  {
    trait: 'legs0',
    question: {
      en: 'Does it have no legs?',
      ar: 'هل هو بدون أرجل؟',
      pl: 'Czy nie ma nóg?',
      es: '¿No tiene patas?',
    },
    keywords: /no\s*leg|0\s*leg|without\s*leg|بدون\s*أرجل|بدون\s*ارجل|لا\s*يمتلك\s*أرجل|bez\s*nóg|nie\s*ma\s*nóg|sin\s*pata|no\s*tiene\s*pata/,
  },
  {
    trait: 'fur',
    question: {
      en: 'Does it have fur or wool?',
      ar: 'هل يغطي جسمه الفرو أو الصوف؟',
      pl: 'Czy ma futro lub sierść?',
      es: '¿Tiene pelo o lana?',
    },
    keywords: /\bfur\b|hair|wool|فرو|شعر|صوف|futr|sierś|siers|wełn|\bpelo\b|pelaje|lana/,
  },
  {
    trait: 'feathers',
    question: {
      en: 'Does it have feathers?',
      ar: 'هل لديه ريش؟',
      pl: 'Czy ma pióra?',
      es: '¿Tiene plumas?',
    },
    keywords: /feather|ريش|piór|pior|pluma/,
  },
  {
    trait: 'scales',
    question: {
      en: 'Does it have scales?',
      ar: 'هل لديه حراشف؟',
      pl: 'Czy ma łuski?',
      es: '¿Tiene escamas?',
    },
    keywords: /scale|حراشف|قشور|łusk|lusk|escama/,
  },
  {
    trait: 'big',
    question: {
      en: 'Is it bigger than a human?',
      ar: 'هل هو حيوان كبير الحجم؟',
      pl: 'Czy jest duży (większy od człowieka)?',
      es: '¿Es más grande que un humano?',
    },
    keywords: /\bbig(?:ger)?\b|large|huge|giant|كبير|ضخم|duż|duz|wielk|grande|enorme|gigante/,
  },
  {
    trait: 'small',
    question: {
      en: 'Is it a small animal?',
      ar: 'هل هو حيوان صغير الحجم؟',
      pl: 'Czy jest mały?',
      es: '¿Es un animal pequeño?',
    },
    keywords: /\bsmall\b|tiny|little|صغير|ماي|mał|mal|pequeñ|pequen|chico/,
  },
  {
    trait: 'carnivore',
    question: {
      en: 'Does it eat meat (carnivore)?',
      ar: 'هل يأكل اللحم؟',
      pl: 'Czy je mięso (mięsożerca)?',
      es: '¿Come carne (carnívoro)?',
    },
    keywords: /meat|carnivore|predator|لحم|لحوم|مفترس|mięs|mies|drapież|carne|carnív|carniv|depredador/,
  },
  {
    trait: 'herbivore',
    question: {
      en: 'Does it eat mostly plants?',
      ar: 'هل يأكل النباتات أو العشب؟',
      pl: 'Czy je głównie rośliny?',
      es: '¿Come principalmente plantas?',
    },
    keywords: /plant|grass|herbivore|leaf|leaves|نبات|عشب|أعشاب|roślin|roslin|traw|roślino|planta|hierba|herbív|herbiv/,
  },
  {
    trait: 'stripes',
    question: {
      en: 'Does it have stripes?',
      ar: 'هل لديه خطوط على جسمه؟',
      pl: 'Czy ma paski?',
      es: '¿Tiene rayas?',
    },
    keywords: /stripe|مخطط|خطوط|pask|raya/,
  },
  {
    trait: 'spots',
    question: {
      en: 'Does it have spots?',
      ar: 'هل لديه بقع على جسمه؟',
      pl: 'Czy ma cętki lub plamy?',
      es: '¿Tiene manchas?',
    },
    keywords: /\bspot|دوائر|بقع|مرقط|cętk|cetk|plam|kropk|mancha/,
  },
  {
    trait: 'desert',
    question: {
      en: 'Does it live in the desert?',
      ar: 'هل يعيش في الصحراء؟',
      pl: 'Czy żyje na pustyni?',
      es: '¿Vive en el desierto?',
    },
    keywords: /desert|صحراء|pustyn|desierto/,
  },
  {
    trait: 'cold',
    question: {
      en: 'Does it live in cold or snowy places?',
      ar: 'هل يعيش في أماكن باردة أو ثلجية؟',
      pl: 'Czy żyje w zimnych miejscach?',
      es: '¿Vive en lugares fríos o con nieve?',
    },
    keywords: /\bcold\b|snow|ice|arctic|antarctic|بارد|ثلج|قطب|zimn|śnieg|snieg|lód|frío|frio|nieve|hielo|ártico|artico/,
  },
  {
    trait: 'forest',
    question: {
      en: 'Does it live in a forest or jungle?',
      ar: 'هل يعيش في الغابة؟',
      pl: 'Czy żyje w lesie lub dżungli?',
      es: '¿Vive en un bosque o selva?',
    },
    keywords: /forest|jungle|woods|غابة|غابه|أدغال|lesie|las|dżungl|bosque|selva|jungla/,
  },
  {
    trait: 'night',
    question: {
      en: 'Is it active at night?',
      ar: 'هل ينشط ليلاً؟',
      pl: 'Czy jest aktywny w nocy?',
      es: '¿Es activo de noche?',
    },
    keywords: /night|nocturnal|ليل|ليلاً|ليلا|\bnoc|\bnoche|nocturn/,
  },
  {
    trait: 'fast',
    question: {
      en: 'Is it known for being fast?',
      ar: 'هل هو حيوان سريع؟',
      pl: 'Czy jest szybki?',
      es: '¿Es conocido por ser rápido?',
    },
    keywords: /\bfast\b|quick|speed|سريع|سرعة|szybk|rápid|rapid|veloz/,
  },
  {
    trait: 'jump',
    question: {
      en: 'Is it good at jumping?',
      ar: 'هل يشتهر بالقفز؟',
      pl: 'Czy potrafi dobrze skakać?',
      es: '¿Es bueno saltando?',
    },
    keywords: /\bjump\w*\b|hop|قفز|يقفز|نط|skak|skacz|saltar|salta/,
  },
];

export interface AnimalsEngineState {
  phase: AnimalsPhase;
  selectorSeat: number;
  guesserSeat: number;
  turnSeat: number;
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

export function normalizeAnimalText(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Latin diacritics (Polish, etc.)
    .replace(/[\u064B-\u065F\u0670]/g, '') // Arabic harakat
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ł/g, 'l')
    .replace(/^(the |a |an |ال)/, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeQuestionText(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Latin diacritics (Polish, Spanish, etc.)
    .replace(/[\u064B-\u065F\u0670]/g, '') // Arabic harakat
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ł/g, 'l')
    .replace(/[¿?¡!؟.,؛;:"'«»„”()[\]{}-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findMatchingTrait(raw: string): AnimalTrait | null {
  const low = String(raw || '').toLowerCase();
  if (!low.trim()) return null;
  for (const tq of TRAIT_QUESTIONS) {
    if (tq.keywords.test(low)) return tq.trait;
  }
  return null;
}

export function isQuestionAlreadyAsked(
  history: AnimalsHistoryEntry[],
  rawQuestion: string,
  translations?: Partial<LocalizedText> | null
): boolean {
  const candidateTexts = new Set<string>();
  const normMain = normalizeQuestionText(rawQuestion);
  if (normMain) candidateTexts.add(normMain);
  if (translations) {
    for (const val of Object.values(translations)) {
      const n = normalizeQuestionText(val || '');
      if (n) candidateTexts.add(n);
    }
  }
  if (candidateTexts.size === 0) return false;

  const candidateTraits = new Set<AnimalTrait>();
  for (const text of [rawQuestion, ...Object.values(translations || {})]) {
    const t = text ? findMatchingTrait(text) : null;
    if (t) candidateTraits.add(t);
  }

  for (const entry of history) {
    if (entry.kind !== 'question') continue;
    const prevTexts = [
      entry.question,
      entry.translations?.en,
      entry.translations?.ar,
      entry.translations?.pl,
      entry.translations?.es,
    ].filter((v): v is string => Boolean(v));

    for (const pt of prevTexts) {
      const normPrev = normalizeQuestionText(pt);
      if (normPrev && candidateTexts.has(normPrev)) return true;
      const prevTrait = findMatchingTrait(pt);
      if (prevTrait && candidateTraits.has(prevTrait)) return true;
    }
  }

  return false;
}

export function findAnimalByText(raw: string): AnimalCatalogItem | null {
  const norm = normalizeAnimalText(raw);
  if (!norm) return null;
  for (const item of ANIMAL_CATALOG) {
    if (normalizeAnimalText(item.id) === norm) return item;
    if (normalizeAnimalText(item.names.en) === norm) return item;
    if (normalizeAnimalText(item.names.ar) === norm) return item;
    if (normalizeAnimalText(item.names.pl) === norm) return item;
    if (normalizeAnimalText(item.names.es) === norm) return item;
    for (const alias of item.aliases) {
      if (normalizeAnimalText(alias) === norm) return item;
    }
  }
  return null;
}

export function isAnimalGuessMatch(
  guess: string,
  secretAnimal: string | null,
  secretAnimalId: string | null,
  secretAnimalTranslations?: LocalizedText | null,
  guessTranslations?: LocalizedText | null
): boolean {
  const normGuess = normalizeAnimalText(guess);
  if (!normGuess || !secretAnimal) return false;

  if (normGuess === normalizeAnimalText(secretAnimal)) return true;

  // Cross-language match against translated secret animal names (custom non-catalog animals)
  const secretVariants = [
    secretAnimal,
    secretAnimalTranslations?.en,
    secretAnimalTranslations?.ar,
    secretAnimalTranslations?.pl,
    secretAnimalTranslations?.es,
  ]
    .filter((v): v is string => Boolean(v))
    .map(normalizeAnimalText)
    .filter(Boolean);

  const guessVariants = [
    guess,
    guessTranslations?.en,
    guessTranslations?.ar,
    guessTranslations?.pl,
    guessTranslations?.es,
  ]
    .filter((v): v is string => Boolean(v))
    .map(normalizeAnimalText)
    .filter(Boolean);

  for (const gv of guessVariants) {
    if (secretVariants.includes(gv)) return true;
  }

  if (secretAnimalId) {
    const entry = ANIMAL_CATALOG.find((a) => a.id === secretAnimalId);
    if (entry) {
      for (const gv of guessVariants) {
        const guessedItem = findAnimalByText(gv);
        if (guessedItem && guessedItem.id === entry.id) return true;
      }
      for (const alias of entry.aliases) {
        if (guessVariants.includes(normalizeAnimalText(alias))) return true;
      }
    }
  }

  const secretMatched = findAnimalByText(secretAnimal);
  const guessMatched = findAnimalByText(guess);
  if (secretMatched && guessMatched && secretMatched.id === guessMatched.id) {
    return true;
  }

  return false;
}

export function initAnimalsGame(startingSeat = 0): AnimalsEngineState {
  const selectorSeat = startingSeat % 2;
  const guesserSeat = selectorSeat === 0 ? 1 : 0;
  return {
    phase: 'setup',
    selectorSeat,
    guesserSeat,
    turnSeat: selectorSeat,
    secretAnimal: null,
    secretAnimalId: null,
    secretAnimalTranslations: null,
    pendingQuestion: null,
    pendingQuestionTranslations: null,
    history: [],
    questionsAsked: 0,
    wrongGuesses: 0,
    winnerSeat: null,
    lastAction: 'Player A is secretly choosing an animal...',
  };
}

function findTraitTranslations(raw: string): LocalizedText | undefined {
  const norm = raw
    .toLowerCase()
    .replace(/[¿?¡!؟.,؛;:"'«»„”]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!norm) return undefined;
  for (const tq of TRAIT_QUESTIONS) {
    if (
      tq.question.en.toLowerCase().replace(/[¿?¡!؟]/g, '').trim() === norm ||
      tq.question.ar.toLowerCase().replace(/[¿?¡!؟]/g, '').trim() === norm ||
      tq.question.pl.toLowerCase().replace(/[¿?¡!؟]/g, '').trim() === norm ||
      tq.question.es.toLowerCase().replace(/[¿?¡!؟]/g, '').trim() === norm
    ) {
      return {
        en: tq.question.en,
        ar: tq.question.ar,
        pl: tq.question.pl,
        es: tq.question.es,
      };
    }
  }
  return undefined;
}

export function toAnimalsView(
  state: AnimalsEngineState,
  seatIndex: number,
  viewerLocale: AppLocale = 'en'
): AnimalsViewState {
  const canSeeSecret = state.winnerSeat !== null || seatIndex === state.selectorSeat;
  const localizedSecret =
    canSeeSecret && state.secretAnimal
      ? state.secretAnimalTranslations?.[viewerLocale] || state.secretAnimal
      : null;

  const localizedPendingQuestion = state.pendingQuestion
    ? state.pendingQuestionTranslations?.[viewerLocale] || state.pendingQuestion
    : null;

  const localizedHistory: AnimalsHistoryEntry[] = state.history.map((entry) => {
    if (entry.kind === 'question') {
      return {
        ...entry,
        question: entry.translations?.[viewerLocale] || entry.question,
      };
    }
    return {
      ...entry,
      guess: entry.translations?.[viewerLocale] || entry.guess,
    };
  });

  // Also ensure lastAction uses viewer-localized question/guess/secret instead of sender's raw phrasing
  let localizedLastAction = localizeGameActionSummary('animals', state.lastAction, viewerLocale);
  if (state.pendingQuestion && localizedPendingQuestion && state.pendingQuestion !== localizedPendingQuestion) {
    localizedLastAction = localizedLastAction.replace(state.pendingQuestion, localizedPendingQuestion);
  }
  if (canSeeSecret && state.secretAnimal && localizedSecret && state.secretAnimal !== localizedSecret) {
    localizedLastAction = localizedLastAction.replace(state.secretAnimal, localizedSecret);
  }
  const lastEntry = state.history[state.history.length - 1];
  if (lastEntry?.kind === 'guess') {
    const gLoc = lastEntry.translations?.[viewerLocale];
    if (gLoc && lastEntry.guess !== gLoc) {
      localizedLastAction = localizedLastAction.replace(lastEntry.guess, gLoc);
    }
  }

  return {
    phase: state.phase,
    selectorSeat: state.selectorSeat,
    guesserSeat: state.guesserSeat,
    turnSeat: state.turnSeat,
    secretAnimal: localizedSecret,
    secretAnimalId: canSeeSecret ? state.secretAnimalId : null,
    secretAnimalTranslations: canSeeSecret ? state.secretAnimalTranslations ?? null : null,
    pendingQuestion: localizedPendingQuestion,
    pendingQuestionTranslations: state.pendingQuestionTranslations ?? null,
    history: localizedHistory,
    questionsAsked: state.questionsAsked,
    wrongGuesses: state.wrongGuesses,
    winnerSeat: state.winnerSeat,
    lastAction: localizedLastAction,
  };
}

export function applyAnimalsSelect(
  state: AnimalsEngineState,
  seatIndex: number,
  rawAnimal: string,
  names: string[],
  animalId?: string,
  translations?: LocalizedText
): boolean {
  if (state.phase !== 'setup' || seatIndex !== state.selectorSeat) return false;
  const cleaned = String(rawAnimal || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 36);
  if (!cleaned) return false;

  const matched =
    (animalId ? ANIMAL_CATALOG.find((a) => a.id === animalId) : null) ||
    findAnimalByText(cleaned);

  state.secretAnimal = cleaned;
  state.secretAnimalId = matched ? matched.id : null;
  state.secretAnimalTranslations =
    translations ||
    (matched
      ? {
          en: matched.names.en,
          ar: matched.names.ar,
          pl: matched.names.pl,
          es: matched.names.es,
        }
      : null);
  state.phase = 'ask';
  state.turnSeat = state.guesserSeat;
  state.lastAction = `${names[state.selectorSeat] || 'Player A'} picked a secret animal! ${names[state.guesserSeat] || 'Player B'}, ask a yes-or-no question.`;
  return true;
}

export function applyAnimalsAsk(
  state: AnimalsEngineState,
  seatIndex: number,
  rawQuestion: string,
  names: string[],
  sourceLocale?: AppLocale,
  translations?: LocalizedText
): string | null {
  if (state.phase !== 'ask' || seatIndex !== state.guesserSeat) return null;
  if (state.questionsAsked >= ANIMALS_MAX_QUESTIONS) return null;

  const cleaned = String(rawQuestion || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 140);
  if (!cleaned) return null;

  const questionText = cleaned.endsWith('?') || cleaned.endsWith('؟') ? cleaned : `${cleaned}?`;
  const resolvedTranslations = translations || findTraitTranslations(questionText);

  // Enforce no duplicate questions within the same round (across text, traits, and locales)
  if (isQuestionAlreadyAsked(state.history, questionText, resolvedTranslations)) {
    return null;
  }

  const entryId = `q-${Date.now()}-${state.history.length}`;

  state.pendingQuestion = questionText;
  state.pendingQuestionTranslations = resolvedTranslations ?? null;
  state.questionsAsked += 1;
  state.history.push({
    id: entryId,
    kind: 'question',
    question: questionText,
    sourceLocale,
    translations: resolvedTranslations,
    answer: null,
    askedBySeat: seatIndex,
    answeredBySeat: null,
    timestamp: Date.now(),
  });
  state.phase = 'answer';
  state.turnSeat = state.selectorSeat;
  state.lastAction = `${names[seatIndex] || 'Player B'} asked: "${questionText}"`;
  return entryId;
}

export function applyAnimalsAnswer(
  state: AnimalsEngineState,
  seatIndex: number,
  answer: 'yes' | 'no',
  names: string[]
): boolean {
  if (state.phase !== 'answer' || seatIndex !== state.selectorSeat) return false;
  if (answer !== 'yes' && answer !== 'no') return false;

  for (let i = state.history.length - 1; i >= 0; i--) {
    const entry = state.history[i];
    if (entry.kind === 'question' && entry.answer === null) {
      entry.answer = answer;
      entry.answeredBySeat = seatIndex;
      break;
    }
  }

  state.pendingQuestion = null;
  state.pendingQuestionTranslations = null;
  state.phase = 'ask';
  state.turnSeat = state.guesserSeat;
  state.lastAction = `${names[seatIndex] || 'Player A'} answered ${answer === 'yes' ? 'Yes' : 'No'}!`;
  return true;
}

export function applyAnimalsGuess(
  state: AnimalsEngineState,
  seatIndex: number,
  rawGuess: string,
  names: string[],
  sourceLocale?: AppLocale,
  translations?: LocalizedText
): string | null {
  if (state.phase !== 'ask' || seatIndex !== state.guesserSeat) return null;
  const cleaned = String(rawGuess || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 40);
  if (!cleaned) return null;

  const matchedGuess = findAnimalByText(cleaned);
  const resolvedTranslations =
    translations ||
    (matchedGuess
      ? {
          en: matchedGuess.names.en,
          ar: matchedGuess.names.ar,
          pl: matchedGuess.names.pl,
          es: matchedGuess.names.es,
        }
      : undefined);

  const correct = isAnimalGuessMatch(
    cleaned,
    state.secretAnimal,
    state.secretAnimalId,
    state.secretAnimalTranslations,
    resolvedTranslations
  );
  const entryId = `g-${Date.now()}-${state.history.length}`;

  state.history.push({
    id: entryId,
    kind: 'guess',
    guess: cleaned,
    sourceLocale,
    translations: resolvedTranslations,
    correct,
    guessedBySeat: seatIndex,
    timestamp: Date.now(),
  });

  if (correct) {
    state.winnerSeat = seatIndex;
    state.phase = 'finished';
    state.pendingQuestion = null;
    state.pendingQuestionTranslations = null;
    state.lastAction = `${names[seatIndex] || 'Player B'} guessed "${state.secretAnimal}" and won!`;
  } else if (state.questionsAsked >= ANIMALS_MAX_QUESTIONS) {
    // Out of questions and failed to discover the hidden animal -> Guesser loses, Secret Keeper wins!
    state.wrongGuesses += 1;
    state.winnerSeat = state.selectorSeat;
    state.phase = 'finished';
    state.pendingQuestion = null;
    state.pendingQuestionTranslations = null;
    state.lastAction = `${names[seatIndex] || 'Player B'} ran out of ${ANIMALS_MAX_QUESTIONS} questions and lost! The animal was "${state.secretAnimal}".`;
  } else {
    state.wrongGuesses += 1;
    state.lastAction = `Not "${cleaned}" — keep asking yes-or-no questions!`;
  }
  return entryId;
}

function deterministicYesNo(seed: string): 'yes' | 'no' {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2 === 0 ? 'yes' : 'no';
}

export function answerQuestionForAnimal(
  animalId: string | null,
  animalName: string,
  question: string
): 'yes' | 'no' {
  const item =
    (animalId ? ANIMAL_CATALOG.find((a) => a.id === animalId) : null) ||
    findAnimalByText(animalName);

  const low = question.toLowerCase();

  // Direct name check (e.g., "Is it a cat?")
  if (item) {
    const names = [item.id, item.names.en, item.names.ar, item.names.pl, item.names.es, ...item.aliases];
    for (const candidate of names) {
      const n = normalizeAnimalText(candidate);
      if (n.length >= 3 && normalizeAnimalText(question).includes(n)) {
        return 'yes';
      }
    }
  }

  if (item) {
    for (const tq of TRAIT_QUESTIONS) {
      if (tq.keywords.test(low)) {
        return item.traits.includes(tq.trait) ? 'yes' : 'no';
      }
    }
  }

  return deterministicYesNo(`${animalName}:${normalizeAnimalText(question)}`);
}

export function chooseAnimalsBotAction(
  state: AnimalsEngineState,
  botSeat: number,
  locale: AppLocale = 'en'
): GameAction | null {
  if (state.winnerSeat !== null || state.turnSeat !== botSeat) return null;

  // Bot acting as Player A (Secret Keeper)
  if (botSeat === state.selectorSeat) {
    if (state.phase === 'setup') {
      const pick = ANIMAL_CATALOG[Math.floor(Math.random() * ANIMAL_CATALOG.length)];
      return {
        kind: 'animals:select',
        animal: pick.names[locale] || pick.names.en,
        animalId: pick.id,
      };
    }
    if (state.phase === 'answer' && state.pendingQuestion) {
      const ans = answerQuestionForAnimal(
        state.secretAnimalId,
        state.secretAnimal || '',
        state.pendingQuestion
      );
      return { kind: 'animals:answer', answer: ans };
    }
    return null;
  }

  // Bot acting as Player B (Guesser)
  if (state.phase === 'ask') {
    // Narrow down candidate animals from previous Q&A history
    const askedTraits = new Set<AnimalTrait>();
    const wrongSet = new Set<string>();
    let candidates = [...ANIMAL_CATALOG];

    for (const entry of state.history) {
      if (entry.kind === 'guess' && !entry.correct) {
        wrongSet.add(normalizeAnimalText(entry.guess));
        const guessed = findAnimalByText(entry.guess);
        if (guessed) wrongSet.add(guessed.id);
      } else if (entry.kind === 'question' && entry.answer) {
        for (const tq of TRAIT_QUESTIONS) {
          if (tq.keywords.test(entry.question.toLowerCase())) {
            askedTraits.add(tq.trait);
            candidates = candidates.filter((c) =>
              entry.answer === 'yes' ? c.traits.includes(tq.trait) : !c.traits.includes(tq.trait)
            );
            break;
          }
        }
      }
    }

    candidates = candidates.filter(
      (c) => !wrongSet.has(c.id) && !wrongSet.has(normalizeAnimalText(c.names[locale]))
    );

    if (
      state.questionsAsked >= ANIMALS_MAX_QUESTIONS ||
      candidates.length === 1 ||
      (candidates.length <= 2 && state.questionsAsked >= 4)
    ) {
      const guessItem = candidates[0] || ANIMAL_CATALOG[0];
      return { kind: 'animals:guess', guess: guessItem.names[locale] || guessItem.names.en };
    }

    // Pick the trait question that splits candidates closest to 50/50 (never repeating!)
    const pool = candidates.length > 0 ? candidates : ANIMAL_CATALOG;
    let bestQ: BotTraitQuestion | null = null;
    let bestDiff = Infinity;
    for (const tq of TRAIT_QUESTIONS) {
      if (askedTraits.has(tq.trait)) continue;
      if (isQuestionAlreadyAsked(state.history, tq.question[locale] || tq.question.en, tq.question)) {
        continue;
      }
      const yesCount = pool.filter((c) => c.traits.includes(tq.trait)).length;
      if (yesCount === 0 || yesCount === pool.length) continue;
      const diff = Math.abs(yesCount - pool.length / 2);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestQ = tq;
      }
    }

    if (bestQ) {
      return { kind: 'animals:ask', question: bestQ.question[locale] || bestQ.question.en };
    }

    const fallback = pool[0] || ANIMAL_CATALOG[0];
    return { kind: 'animals:guess', guess: fallback.names[locale] || fallback.names.en };
  }

  return null;
}
