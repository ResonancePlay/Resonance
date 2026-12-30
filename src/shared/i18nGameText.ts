import type { AppLocale, GameType, LocalizedText } from './protocol.ts';

export const PRESET_REACTION_TRANSLATIONS: Record<string, LocalizedText> = {
  gg: {
    en: 'Good game!',
    ar: 'لعبة رائعة!',
    pl: 'Dobra gra!',
    es: '¡Buena partida!',
  },
  nice: {
    en: 'Nice move!',
    ar: 'حركة جميلة!',
    pl: 'Świetny ruch!',
    es: '¡Buena jugada!',
  },
  turn: {
    en: 'Your turn!',
    ar: 'دورك الآن!',
    pl: 'Twoja kolej!',
    es: '¡Tu turno!',
  },
  uno: {
    en: 'UNO!',
    ar: 'أونو!',
    pl: 'UNO!',
    es: '¡UNO!',
  },
  hez2: {
    en: 'Hez 2!',
    ar: 'هز 2!',
    pl: 'Hez 2!',
    es: '¡Hez 2!',
  },
  hurry: {
    en: 'Play your move!',
    ar: 'العب حركتك!',
    pl: 'Wykonaj ruch!',
    es: '¡Haz tu jugada!',
  },
  laugh: {
    en: 'Haha, nice one!',
    ar: 'هاها، حلوة!',
    pl: 'Haha, dobre!',
    es: '¡Jaja, qué buena!',
  },
  wow: {
    en: 'Whoa, what a play!',
    ar: 'يا سلام، لعبة مذهلة!',
    pl: 'Wow, co za zagranie!',
    es: '¡Vaya jugadón!',
  },
};

export function lookupPresetReaction(
  textOrId: string | undefined
): LocalizedText | null {
  if (!textOrId) return null;
  const trimmed = textOrId.trim();
  const byId = PRESET_REACTION_TRANSLATIONS[trimmed.toLowerCase()];
  if (byId) return byId;

  const low = trimmed.toLowerCase();
  for (const entry of Object.values(PRESET_REACTION_TRANSLATIONS)) {
    if (
      entry.en.toLowerCase() === low ||
      entry.ar.toLowerCase() === low ||
      entry.pl.toLowerCase() === low ||
      entry.es.toLowerCase() === low
    ) {
      return entry;
    }
  }
  return null;
}

export function resolveLocalizedText(
  fallback: string,
  translations: LocalizedText | undefined | null,
  locale: AppLocale
): string {
  if (translations && translations[locale] && translations[locale].trim()) {
    return translations[locale];
  }
  return fallback;
}

const UNO_COLOR_NAMES: Record<string, Record<AppLocale, string>> = {
  red: { en: 'red', ar: 'أحمر', pl: 'czerwony', es: 'rojo' },
  yellow: { en: 'yellow', ar: 'أصفر', pl: 'żółty', es: 'amarillo' },
  green: { en: 'green', ar: 'أخضر', pl: 'zielony', es: 'verde' },
  blue: { en: 'blue', ar: 'أزرق', pl: 'niebieski', es: 'azul' },
  wild: { en: 'wild', ar: 'ملون', pl: 'dziki', es: 'comodín' },
};

const UNO_VALUE_NAMES: Record<string, Record<AppLocale, string>> = {
  skip: { en: 'Skip', ar: 'تخطي', pl: 'Postój', es: 'Salto' },
  reverse: { en: 'Reverse', ar: 'عكس', pl: 'Zmiana kierunku', es: 'Reversa' },
  draw2: { en: '+2', ar: '+2', pl: '+2', es: '+2' },
  wild: { en: 'Wild', ar: 'تغيير اللون', pl: 'Zmiana koloru', es: 'Comodín' },
  wild4: { en: 'Wild +4', ar: 'تغيير اللون +4', pl: '+4', es: 'Comodín +4' },
};

const LKARTA_SUIT_NAMES: Record<string, Record<AppLocale, string>> = {
  oros: { en: 'Gold (Oros)', ar: 'الذهب', pl: 'Monety (Oros)', es: 'Oros' },
  copas: { en: 'Cups (Copas)', ar: 'الكؤوس', pl: 'Puchary (Copas)', es: 'Copas' },
  espadas: { en: 'Swords (Espadas)', ar: 'السيوف', pl: 'Miecze (Espadas)', es: 'Espadas' },
  bastos: { en: 'Clubs (Bastos)', ar: 'العصي', pl: 'Maczugi (Bastos)', es: 'Bastos' },
  dheb: { en: 'Gold (Dheb)', ar: 'الذهب', pl: 'Monety (Dheb)', es: 'Oros (Dheb)' },
  flous: { en: 'Gold (Flous)', ar: 'الفلوس', pl: 'Monety (Flous)', es: 'Oros (Flous)' },
  jbeb: { en: 'Cups (Jbeb)', ar: 'الكؤوس', pl: 'Puchary (Jbeb)', es: 'Copas (Jbeb)' },
  syof: { en: 'Swords (Syof)', ar: 'السيوف', pl: 'Miecze (Syof)', es: 'Espadas (Syof)' },
  zrawet: { en: 'Clubs (Zrawet)', ar: 'العصي', pl: 'Maczugi (Zrawet)', es: 'Bastos (Zrawet)' },
  grima: { en: 'Clubs (Grima)', ar: 'الگريمة', pl: 'Maczugi (Grima)', es: 'Bastos (Grima)' },
};

function translateColor(c: string, locale: AppLocale): string {
  return UNO_COLOR_NAMES[c.toLowerCase()]?.[locale] || c;
}

function translateValue(v: string, locale: AppLocale): string {
  return UNO_VALUE_NAMES[v.toLowerCase()]?.[locale] || v;
}

function translateSuit(s: string, locale: AppLocale): string {
  const key = s.trim().toLowerCase();
  for (const [k, map] of Object.entries(LKARTA_SUIT_NAMES)) {
    if (key.includes(k)) return map[locale];
  }
  return s;
}

/**
 * Instant zero-latency localization of server/engine generated action banners
 * across UNO, Domino, Moroccan Lkarta, Animal Quiz, and Goalball into EN / ES / AR / PL.
 */
export function localizeGameActionSummary(
  gameKind: GameType,
  raw: string,
  locale: AppLocale
): string {
  if (!raw || locale === 'en') return raw;

  // ---------- UNO ----------
  if (gameKind === 'uno') {
    let m: RegExpMatchArray | null;
    if ((m = raw.match(/^(.+) won the round!$/))) {
      return locale === 'ar'
        ? `${m[1]} فاز بالجولة!`
        : locale === 'es'
          ? `¡${m[1]} ganó la ronda!`
          : `${m[1]} wygrał(a) rundę!`;
    }
    if ((m = raw.match(/^(.+) played Reverse \(plays again\)$/))) {
      return locale === 'ar'
        ? `${m[1]} لعب عكس الاتجاه (يلعب مجدداً)`
        : locale === 'es'
          ? `${m[1]} jugó Reversa (juega otra vez)`
          : `${m[1]} zagrał(a) Zmianę kierunku (gra ponownie)`;
    }
    if ((m = raw.match(/^(.+) reversed direction$/))) {
      return locale === 'ar'
        ? `${m[1]} عكس اتجاه اللعب`
        : locale === 'es'
          ? `${m[1]} cambió el sentido`
          : `${m[1]} zmienił(a) kierunek gry`;
    }
    if ((m = raw.match(/^(.+) skipped (.+)$/))) {
      return locale === 'ar'
        ? `${m[1]} تخطى دور ${m[2]}`
        : locale === 'es'
          ? `${m[1]} saltó a ${m[2]}`
          : `${m[1]} pominął(ęła) ${m[2]}`;
    }
    if ((m = raw.match(/^(.+) made (.+) draw 2$/))) {
      return locale === 'ar'
        ? `${m[1]} جعل ${m[2]} يسحب ورقتين`
        : locale === 'es'
          ? `${m[1]} hizo robar 2 a ${m[2]}`
          : `${m[1]} kazał(a) ${m[2]} dobrać 2 karty`;
    }
    if ((m = raw.match(/^(.+) played Wild \+4 on (.+) \((.+)\)$/))) {
      const col = translateColor(m[3], locale);
      return locale === 'ar'
        ? `${m[1]} لعب +4 على ${m[2]} (${col})`
        : locale === 'es'
          ? `${m[1]} jugó +4 a ${m[2]} (${col})`
          : `${m[1]} zagrał(a) +4 na ${m[2]} (${col})`;
    }
    if ((m = raw.match(/^(.+) changed color to (.+)$/))) {
      const col = translateColor(m[2], locale);
      return locale === 'ar'
        ? `${m[1]} غيّر اللون إلى ${col}`
        : locale === 'es'
          ? `${m[1]} cambió el color a ${col}`
          : `${m[1]} zmienił(a) kolor na ${col}`;
    }
    if ((m = raw.match(/^(.+) played (\w+) (\w+)$/))) {
      const col = translateColor(m[2], locale);
      const val = translateValue(m[3], locale);
      return locale === 'ar'
        ? `${m[1]} لعب ${val} (${col})`
        : locale === 'es'
          ? `${m[1]} jugó ${val} ${col}`
          : `${m[1]} zagrał(a) ${col} ${val}`;
    }
    if ((m = raw.match(/^(.+) passed \(deck empty\)$/))) {
      return locale === 'ar'
        ? `${m[1]} مرّر الدور (الأوراق نفدت)`
        : locale === 'es'
          ? `${m[1]} pasó (mazo vacío)`
          : `${m[1]} spasował(a) (talia pusta)`;
    }
    if ((m = raw.match(/^(.+) drew a playable card$/))) {
      return locale === 'ar'
        ? `${m[1]} سحب ورقة قابلة للعب`
        : locale === 'es'
          ? `${m[1]} robó una carta jugable`
          : `${m[1]} dobrał(a) kartę do zagrania`;
    }
    if ((m = raw.match(/^(.+) drew a card$/))) {
      return locale === 'ar'
        ? `${m[1]} سحب ورقة`
        : locale === 'es'
          ? `${m[1]} robó una carta`
          : `${m[1]} dobrał(a) kartę`;
    }
    if ((m = raw.match(/^(.+) kept drawn card$/))) {
      return locale === 'ar'
        ? `${m[1]} احتفظ بالورقة المسحوبة`
        : locale === 'es'
          ? `${m[1]} se quedó la carta robada`
          : `${m[1]} zatrzymał(a) dobraną kartę`;
    }
    if ((m = raw.match(/^(.+) shouted UNO!$/))) {
      return locale === 'ar'
        ? `${m[1]} صاح: أونو!`
        : locale === 'es'
          ? `¡${m[1]} gritó UNO!`
          : `${m[1]} krzyknął(ęła) UNO!`;
    }
    if (/Cards dealt/.test(raw)) {
      return locale === 'ar'
        ? 'تم توزيع الأوراق!'
        : locale === 'es'
          ? '¡Cartas repartidas!'
          : 'Karty zostały rozdane!';
    }
  }

  // ---------- Domino ----------
  if (gameKind === 'domino') {
    let m: RegExpMatchArray | null;
    if ((m = raw.match(/^(.+) played \[(\d)\|(\d)\] and won!$/))) {
      return locale === 'ar'
        ? `${m[1]} لعب [${m[2]}|${m[3]}] وفاز!`
        : locale === 'es'
          ? `¡${m[1]} jugó [${m[2]}|${m[3]}] y ganó!`
          : `${m[1]} położył(a) [${m[2]}|${m[3]}] i wygrał(a)!`;
    }
    if ((m = raw.match(/^(.+) placed \[(\d)\|(\d)\]$/))) {
      return locale === 'ar'
        ? `${m[1]} وضع [${m[2]}|${m[3]}]`
        : locale === 'es'
          ? `${m[1]} colocó [${m[2]}|${m[3]}]`
          : `${m[1]} położył(a) [${m[2]}|${m[3]}]`;
    }
    if ((m = raw.match(/^(.+) drew from boneyard$/))) {
      return locale === 'ar'
        ? `${m[1]} سحب قطعة من المخزن`
        : locale === 'es'
          ? `${m[1]} robó del montón`
          : `${m[1]} dobrał(a) kamień ze stosu`;
    }
    if ((m = raw.match(/^Board blocked! (.+) wins with (\d+) pips$/))) {
      return locale === 'ar'
        ? `اللوحة مغلقة! ${m[1]} يفوز بمجموع ${m[2]} نقطة`
        : locale === 'es'
          ? `¡Tablero bloqueado! ${m[1]} gana con ${m[2]} puntos`
          : `Plansza zablokowana! ${m[1]} wygrywa (${m[2]} oczek)`;
    }
    if ((m = raw.match(/^(.+) passed$/))) {
      return locale === 'ar'
        ? `${m[1]} مرّر الدور`
        : locale === 'es'
          ? `${m[1]} pasó`
          : `${m[1]} spasował(a)`;
    }
  }

  // ---------- Moroccan Lkarta ----------
  if (gameKind === 'lkarta') {
    let m: RegExpMatchArray | null;
    if ((m = raw.match(/^(.+) finished all cards and won!$/))) {
      return locale === 'ar'
        ? `${m[1]} أنهى جميع أوراقه وفاز!`
        : locale === 'es'
          ? `¡${m[1]} se quedó sin cartas y ganó!`
          : `${m[1]} pozbył(a) się wszystkich kart i wygrał(a)!`;
    }
    if ((m = raw.match(/^(.+) played Hez 2! Next player takes \+(\d+) or stacks a 2$/))) {
      return locale === 'ar'
        ? `${m[1]} لعب هز 2! التالي يسحب +${m[2]} أو يرد بـ 2`
        : locale === 'es'
          ? `¡${m[1]} jugó Hez 2! El siguiente roba +${m[2]} o encadena un 2`
          : `${m[1]} zagrał(a) Hez 2! Kolejny gracz bierze +${m[2]} lub dokłada 2`;
    }
    if ((m = raw.match(/^(.+) played 1 \(As\) — plays again$/))) {
      return locale === 'ar'
        ? `${m[1]} لعب 1 (آص) — يلعب مجدداً`
        : locale === 'es'
          ? `${m[1]} jugó 1 (As) — juega otra vez`
          : `${m[1]} zagrał(a) 1 (As) — gra ponownie`;
    }
    if ((m = raw.match(/^(.+) played 1 \(As\) — skipped (.+)$/))) {
      return locale === 'ar'
        ? `${m[1]} لعب 1 (آص) — تخطى ${m[2]}`
        : locale === 'es'
          ? `${m[1]} jugó 1 (As) — saltó a ${m[2]}`
          : `${m[1]} zagrał(a) 1 (As) — pominął(ęła) ${m[2]}`;
    }
    if ((m = raw.match(/^(.+) played 7 \(Badel\) → (.+)$/))) {
      const suit = translateSuit(m[2], locale);
      return locale === 'ar'
        ? `${m[1]} لعب 7 (بدّل) ← ${suit}`
        : locale === 'es'
          ? `${m[1]} jugó 7 (Badel) → ${suit}`
          : `${m[1]} zagrał(a) 7 (Badel) → ${suit}`;
    }
    if ((m = raw.match(/^(.+) played (\d+) (.+)$/))) {
      const suit = translateSuit(m[3], locale);
      return locale === 'ar'
        ? `${m[1]} لعب ${m[2]} ${suit}`
        : locale === 'es'
          ? `${m[1]} jugó ${m[2]} de ${suit}`
          : `${m[1]} zagrał(a) ${m[2]} ${suit}`;
    }
    if ((m = raw.match(/^(.+) drew (\d+) cards \(Hez 2\)$/))) {
      return locale === 'ar'
        ? `${m[1]} سحب ${m[2]} أوراق (هز 2)`
        : locale === 'es'
          ? `${m[1]} robó ${m[2]} cartas (Hez 2)`
          : `${m[1]} dobrał(a) ${m[2]} karty (Hez 2)`;
    }
    if ((m = raw.match(/^(.+) passed \(deck empty\)$/))) {
      return locale === 'ar'
        ? `${m[1]} مرّر الدور (الأوراق نفدت)`
        : locale === 'es'
          ? `${m[1]} pasó (mazo vacío)`
          : `${m[1]} spasował(a) (talia pusta)`;
    }
    if ((m = raw.match(/^(.+) drew a playable card$/))) {
      return locale === 'ar'
        ? `${m[1]} سحب ورقة قابلة للعب`
        : locale === 'es'
          ? `${m[1]} robó una carta jugable`
          : `${m[1]} dobrał(a) kartę do zagrania`;
    }
    if ((m = raw.match(/^(.+) drew 1 card$/))) {
      return locale === 'ar'
        ? `${m[1]} سحب ورقة واحدة`
        : locale === 'es'
          ? `${m[1]} robó 1 carta`
          : `${m[1]} dobrał(a) 1 kartę`;
    }
    if ((m = raw.match(/^(.+) kept drawn card$/))) {
      return locale === 'ar'
        ? `${m[1]} احتفظ بالورقة المسحوبة`
        : locale === 'es'
          ? `${m[1]} se quedó la carta robada`
          : `${m[1]} zatrzymał(a) dobraną kartę`;
    }
  }

  // ---------- Animal Quiz ----------
  if (gameKind === 'animals') {
    let m: RegExpMatchArray | null;
    if (/secretly choosing an animal/i.test(raw)) {
      return locale === 'ar'
        ? 'اللاعب أ يختار حيواناً سرياً...'
        : locale === 'es'
          ? 'El Jugador A está eligiendo un animal secreto...'
          : 'Gracz A w tajemnicy wybiera zwierzę...';
    }
    if ((m = raw.match(/^(.+) picked a secret animal! (.+), ask a yes-or-no question\.$/))) {
      return locale === 'ar'
        ? `${m[1]} اختار حيواناً سرياً! يا ${m[2]}، اسأل سؤال نعم أو لا.`
        : locale === 'es'
          ? `¡${m[1]} eligió un animal secreto! ${m[2]}, haz una pregunta de sí o no.`
          : `${m[1]} wybrał(a) tajne zwierzę! ${m[2]}, zadaj pytanie tak/nie.`;
    }
    if ((m = raw.match(/^(.+) asked: "(.+)"$/))) {
      return locale === 'ar'
        ? `${m[1]} سأل: «${m[2]}»`
        : locale === 'es'
          ? `${m[1]} preguntó: «${m[2]}»`
          : `${m[1]} zapytał(a): „${m[2]}”`;
    }
    if ((m = raw.match(/^(.+) answered (Yes|No)!$/))) {
      const ans =
        m[2] === 'Yes'
          ? locale === 'ar'
            ? 'نعم'
            : locale === 'es'
              ? 'Sí'
              : 'Tak'
          : locale === 'ar'
            ? 'لا'
            : locale === 'es'
              ? 'No'
              : 'Nie';
      return locale === 'ar'
        ? `${m[1]} أجاب: ${ans}!`
        : locale === 'es'
          ? `¡${m[1]} respondió: ${ans}!`
          : `${m[1]} odpowiedział(a): ${ans}!`;
    }
    if ((m = raw.match(/^(.+) guessed "(.+)" and won!$/))) {
      return locale === 'ar'
        ? `${m[1]} خمّن «${m[2]}» وفاز!`
        : locale === 'es'
          ? `¡${m[1]} adivinó «${m[2]}» y ganó!`
          : `${m[1]} odgadł(a) „${m[2]}” i wygrał(a)!`;
    }
    if ((m = raw.match(/^Not "(.+)" — keep asking yes-or-no questions!$/))) {
      return locale === 'ar'
        ? `ليس «${m[1]}» — واصل طرح أسئلة نعم أو لا!`
        : locale === 'es'
          ? `No es «${m[1]}» — ¡sigue haciendo preguntas de sí o no!`
          : `To nie „${m[1]}” — pytaj dalej tak/nie!`;
    }
  }

  // ---------- Goalball ----------
  if (gameKind === 'goalball') {
    let m: RegExpMatchArray | null;
    if (/^Ready to play Goalball/i.test(raw)) {
      return locale === 'ar'
        ? 'جاهز للعب كرة الهدف. أول لاعب يصل إلى 5 أهداف يفوز.'
        : locale === 'es'
          ? 'Listo para jugar Goalball. El primero en marcar 5 goles gana.'
          : 'Gotowi do gry w Goalball. Pierwszy do 5 goli wygrywa.';
    }
    if (/^Match started!/i.test(raw)) {
      return locale === 'ar'
        ? 'بدأت المباراة! استمع جيداً لكرة الجرس.'
        : locale === 'es'
          ? '¡Partido iniciado! Escucha atentamente el balón con cascabeles.'
          : 'Mecz rozpoczęty! Słuchaj uważnie piłki z dzwonkiem.';
    }
    if (/^Game paused\./i.test(raw)) {
      return locale === 'ar'
        ? 'اللعبة متوقفة مؤقتاً.'
        : locale === 'es'
          ? 'Juego en pausa.'
          : 'Gra wstrzymana.';
    }
    if (/^Game resumed\./i.test(raw) || /^Match resumed\./i.test(raw)) {
      return locale === 'ar'
        ? 'استُؤنفت المباراة.'
        : locale === 'es'
          ? 'Juego reanudado.'
          : 'Gra wznowiona.';
    }
    if ((m = raw.match(/^(.+) served the ball!/))) {
      return locale === 'ar'
        ? `${m[1]} أرسل الكرة! استمع لاتجاهها.`
        : locale === 'es'
          ? `¡${m[1]} lanzó el balón! Escucha su dirección.`
          : `${m[1]} zaserwował(a) piłkę! Słuchaj jej kierunku.`;
    }
    if ((m = raw.match(/^(.+) moved too early/))) {
      return locale === 'ar'
        ? `${m[1]} تحرك مبكراً جداً — انتظر اقتراب الكرة!`
        : locale === 'es'
          ? `${m[1]} se movió demasiado pronto: ¡espera a que el balón se acerque!`
          : `${m[1]} ruszył(a) się za wcześnie — poczekaj, aż piłka się zbliży!`;
    }
    if ((m = raw.match(/^(.+) blocked! Speed is now ([0-9.]+)x\./))) {
      return locale === 'ar'
        ? `${m[1]} صدّ الكرة! السرعة الآن ${m[2]}x.`
        : locale === 'es'
          ? `¡${m[1]} bloqueó! Velocidad ahora ${m[2]}x.`
          : `${m[1]} obronił(a)! Prędkość wynosi ${m[2]}x.`;
    }
    if ((m = raw.match(/^Goal for (.+)! Score: (\d+) to (\d+)\./))) {
      return locale === 'ar'
        ? `هدف لـ ${m[1]}! النتيجة: ${m[2]} مقابل ${m[3]}. تمت إعادة ضبط السرعة.`
        : locale === 'es'
          ? `¡Gol de ${m[1]}! Marcador: ${m[2]} a ${m[3]}. Velocidad reiniciada.`
          : `Gol dla ${m[1]}! Wynik: ${m[2]} do ${m[3]}. Prędkość zresetowana.`;
    }
    if ((m = raw.match(/^(.+) wins the match (\d+) to (\d+)!/))) {
      return locale === 'ar'
        ? `${m[1]} فاز بالمباراة ${m[2]} مقابل ${m[3]}!`
        : locale === 'es'
          ? `¡${m[1]} gana el partido ${m[2]} a ${m[3]}!`
          : `${m[1]} wygrywa mecz ${m[2]} do ${m[3]}!`;
    }
  }

  return raw;
}

export function localizeServerNotice(raw: string, locale: AppLocale): string {
  if (!raw || locale === 'en') return raw;
  let m: RegExpMatchArray | null;
  if ((m = raw.match(/^(.+) left the match\.$/))) {
    return locale === 'ar'
      ? `${m[1]} غادر المباراة.`
      : locale === 'es'
        ? `${m[1]} abandonó la partida.`
        : `${m[1]} opuścił(a) mecz.`;
  }
  if ((m = raw.match(/^Room (\w+) was not found\.$/))) {
    return locale === 'ar'
      ? `الغرفة ${m[1]} غير موجودة.`
      : locale === 'es'
        ? `No se encontró la sala ${m[1]}.`
        : `Nie znaleziono pokoju ${m[1]}.`;
  }
  if ((m = raw.match(/^Room (\w+) has already started\.$/))) {
    return locale === 'ar'
      ? `الغرفة ${m[1]} بدأت بالفعل.`
      : locale === 'es'
        ? `La sala ${m[1]} ya ha comenzado.`
        : `Pokój ${m[1]} już wystartował.`;
  }
  if ((m = raw.match(/^Room (\w+) is already full\.$/))) {
    return locale === 'ar'
      ? `الغرفة ${m[1]} ممتلئة بالفعل.`
      : locale === 'es'
        ? `La sala ${m[1]} ya está llena.`
        : `Pokój ${m[1]} jest już pełny.`;
  }
  if (/Enter a valid 6-character room code/.test(raw)) {
    return locale === 'ar'
      ? 'أدخل رمز غرفة مكوّن من 6 أحرف.'
      : locale === 'es'
        ? 'Introduce un código de sala válido de 6 caracteres.'
        : 'Wpisz poprawny 6-znakowy kod pokoju.';
  }
  if (/Need at least 2 players/.test(raw)) {
    return locale === 'ar'
      ? 'تحتاج إلى لاعبين على الأقل (أو أضف بوت) للبدء.'
      : locale === 'es'
        ? 'Se necesitan al menos 2 jugadores (o añade un bot) para empezar.'
        : 'Potrzeba co najmniej 2 graczy (lub dodaj bota), aby rozpocząć.';
  }
  if (/That friend is currently offline/.test(raw)) {
    return locale === 'ar'
      ? 'هذا الصديق غير متصل حالياً.'
      : locale === 'es'
        ? 'Ese amigo está desconectado ahora.'
        : 'Ten znajomy jest teraz offline.';
  }
  if ((m = raw.match(/^Invited (.+) to room (\w+)\.$/))) {
    return locale === 'ar'
      ? `تمت دعوة ${m[1]} إلى الغرفة ${m[2]}.`
      : locale === 'es'
        ? `Invitaste a ${m[1]} a la sala ${m[2]}.`
        : `Zaproszono ${m[1]} do pokoju ${m[2]}.`;
  }
  if ((m = raw.match(/^Friend request sent to (.+)\.$/))) {
    return locale === 'ar'
      ? `تم إرسال طلب صداقة إلى ${m[1]}.`
      : locale === 'es'
        ? `Solicitud de amistad enviada a ${m[1]}.`
        : `Wysłano zaproszenie do znajomych do ${m[1]}.`;
  }
  if ((m = raw.match(/^(.+) sent you a friend request\.$/))) {
    return locale === 'ar'
      ? `${m[1]} أرسل لك طلب صداقة.`
      : locale === 'es'
        ? `${m[1]} te envió una solicitud de amistad.`
        : `${m[1]} wysłał(a) Ci zaproszenie do znajomych.`;
  }
  if ((m = raw.match(/^You are already friends with (.+)\.$/))) {
    return locale === 'ar'
      ? `أنت وصديقك ${m[1]} أصدقاء بالفعل.`
      : locale === 'es'
        ? `Ya eres amigo de ${m[1]}.`
        : `Jesteś już znajomym z ${m[1]}.`;
  }
  if ((m = raw.match(/^You (?:are now friends with|and) (.+?)(?: are now friends)?\.$/))) {
    return locale === 'ar'
      ? `أصبحت أنت و${m[1]} أصدقاء الآن.`
      : locale === 'es'
        ? `Tú y ${m[1]} ahora sois amigos.`
        : `Ty i ${m[1]} jesteście teraz znajomymi.`;
  }
  if ((m = raw.match(/^(.+) accepted your friend request!?$/))) {
    return locale === 'ar'
      ? `${m[1]} قبل طلب صداقتك!`
      : locale === 'es'
        ? `¡${m[1]} aceptó tu solicitud de amistad!`
        : `${m[1]} zaakceptował(a) Twoje zaproszenie!`;
  }
  return raw;
}

/**
 * Formats the two open endpoints of a Domino chain for TTS and screen readers
 * (e.g., "Open ends: 6 and 3.") so beginners always hear two separate matching numbers.
 */
export function formatDominoOpenEndsSpeech(
  openLeft: number,
  openRight: number,
  locale: AppLocale,
  options?: { prefix?: string; yourTurn?: boolean }
): string {
  const core =
    locale === 'ar'
      ? `الأطراف المفتوحة: ${openLeft} و ${openRight}.`
      : locale === 'es'
        ? `Extremos abiertos: ${openLeft} y ${openRight}.`
        : locale === 'pl'
          ? `Otwarte końce: ${openLeft} i ${openRight}.`
          : `Open ends: ${openLeft} and ${openRight}.`;

  const turnSuffix = options?.yourTurn
    ? locale === 'ar'
      ? ' دورك الآن.'
      : locale === 'es'
        ? ' Tu turno.'
        : locale === 'pl'
          ? ' Twoja kolej.'
          : ' Your turn.'
    : '';

  const prefixText = options?.prefix?.trim();
  if (prefixText) {
    const punctuated = /[.!؟?]$/.test(prefixText) ? prefixText : `${prefixText}.`;
    return `${punctuated} ${core}${turnSuffix}`;
  }
  return `${core}${turnSuffix}`;
}

export function formatYourTurnSpeech(gameName: string, locale: AppLocale): string {
  if (locale === 'ar') return `دورك الآن في ${gameName}!`;
  if (locale === 'es') return `¡Tu turno en ${gameName}!`;
  if (locale === 'pl') return `Twoja kolej w grze ${gameName}!`;
  return `Your turn in ${gameName}!`;
}

export function formatRoundResultSpeech(
  result: { kind: 'draw' } | { kind: 'youWon' } | { kind: 'otherWon'; name: string },
  locale: AppLocale
): string {
  if (result.kind === 'draw') {
    if (locale === 'ar') return 'انتهت الجولة بالتعادل!';
    if (locale === 'es') return '¡La ronda terminó en empate!';
    if (locale === 'pl') return 'Runda zakończyła się remisem!';
    return 'Round ended in a draw!';
  }
  if (result.kind === 'youWon') {
    if (locale === 'ar') return 'مبروك! لقد فزت بالجولة!';
    if (locale === 'es') return '¡Felicidades! ¡Ganaste la ronda!';
    if (locale === 'pl') return 'Gratulacje! Wygrałeś rundę!';
    return 'Congratulations! You won the round!';
  }
  if (locale === 'ar') return `فاز ${result.name} بالجولة!`;
  if (locale === 'es') return `¡${result.name} ganó la ronda!`;
  if (locale === 'pl') return `${result.name} wygrał rundę!`;
  return `${result.name} won the round!`;
}

export function formatDominoReadySpeech(botCount: number, locale: AppLocale): string {
  if (locale === 'ar') {
    return botCount === 1
      ? 'طاولة الدومينو جاهزة مع بوت واحد. بالتوفيق!'
      : `طاولة الدومينو جاهزة مع ${botCount} بوتات. بالتوفيق!`;
  }
  if (locale === 'es') {
    return botCount === 1
      ? 'Mesa de dominó lista con 1 bot. ¡Buena suerte!'
      : `Mesa de dominó lista con ${botCount} bots. ¡Buena suerte!`;
  }
  if (locale === 'pl') {
    return botCount === 1
      ? 'Stół domina gotowy z 1 botem. Powodzenia!'
      : `Stół domina gotowy z ${botCount} botami. Powodzenia!`;
  }
  return `Domino table ready with ${botCount} ${botCount === 1 ? 'bot' : 'bots'}. Good luck!`;
}


