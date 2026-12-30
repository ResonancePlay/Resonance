import { GoogleGenAI } from '@google/genai';
import {
  ANIMAL_CATALOG,
  findAnimalByText,
  TRAIT_QUESTIONS,
} from '../src/shared/games/animals.ts';
import { lookupPresetReaction } from '../src/shared/i18nGameText.ts';
import type { AppLocale, LocalizedText } from '../src/shared/protocol.ts';

let cachedAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
    return null;
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

const MAX_CACHE = 500;
const translationCache = new Map<string, LocalizedText>();

function setCache(key: string, value: LocalizedText): void {
  if (translationCache.size >= MAX_CACHE) {
    const oldest = translationCache.keys().next().value;
    if (oldest) translationCache.delete(oldest);
  }
  translationCache.set(key, value);
}

function identityTranslations(text: string): LocalizedText {
  return { en: text, ar: text, pl: text, es: text };
}

function normalizeLookup(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[?!؟.,!؛;:"'«»„”]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findTraitQuestionTranslations(raw: string): LocalizedText | null {
  const norm = normalizeLookup(raw);
  if (!norm) return null;
  for (const tq of TRAIT_QUESTIONS) {
    if (
      normalizeLookup(tq.question.en) === norm ||
      normalizeLookup(tq.question.ar) === norm ||
      normalizeLookup(tq.question.pl) === norm ||
      normalizeLookup(tq.question.es) === norm
    ) {
      return {
        en: tq.question.en,
        ar: tq.question.ar,
        pl: tq.question.pl,
        es: tq.question.es,
      };
    }
  }
  return null;
}

export function findAnimalTranslations(raw: string, animalId?: string): LocalizedText | null {
  const byId = animalId ? ANIMAL_CATALOG.find((a) => a.id === animalId) : null;
  const item = byId || findAnimalByText(raw);
  if (!item) return null;
  return {
    en: item.names.en,
    ar: item.names.ar,
    pl: item.names.pl,
    es: item.names.es,
  };
}

/**
 * Instant synchronous lookup for catalog animals, starter questions, quick reactions,
 * and already-cached phrases (0ms latency).
 */
export function lookupFastTranslations(
  text: string,
  kind: 'animal' | 'question' | 'guess' | 'chat' | 'reaction',
  animalId?: string
): LocalizedText | null {
  const cleaned = String(text || '').trim();
  if (!cleaned) return null;

  if (kind === 'animal' || kind === 'guess') {
    const animalHit = findAnimalTranslations(cleaned, animalId);
    if (animalHit) return animalHit;
  }

  if (kind === 'question') {
    const traitHit = findTraitQuestionTranslations(cleaned);
    if (traitHit) return traitHit;
  }

  if (kind === 'reaction' || kind === 'chat') {
    const reactionHit = lookupPresetReaction(cleaned);
    if (reactionHit) return reactionHit;
  }

  const cached = translationCache.get(`${kind}|${normalizeLookup(cleaned)}`);
  if (cached) return cached;

  return null;
}

/**
 * Translates any free-form text (custom animal names, yes/no questions, guesses,
 * chat messages, DMs) simultaneously into English, Arabic, and Polish so every
 * player sees content in their own chosen language.
 */
export async function translateToAllLocales(
  rawText: string,
  sourceLocale: AppLocale,
  kind: 'animal' | 'question' | 'guess' | 'chat' | 'reaction' = 'chat',
  animalId?: string
): Promise<LocalizedText> {
  const text = String(rawText || '').trim().slice(0, 260);
  if (!text) return identityTranslations('');

  const fast = lookupFastTranslations(text, kind, animalId);
  if (fast) return fast;

  const cacheKey = `${kind}|${normalizeLookup(text)}`;
  const ai = getAiClient();
  if (!ai) {
    return identityTranslations(text);
  }

  const contextHint =
    kind === 'animal' || kind === 'guess'
      ? 'This is a single animal name (keep it concise, capitalized naturally, no punctuation).'
      : kind === 'question'
        ? 'This is a short yes-or-no question in an animal guessing game (keep the trailing question mark in each language).'
        : 'This is a short casual message between tabletop game players.';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Source language hint: ${sourceLocale}\nContext: ${contextHint}\nText to translate: ${JSON.stringify(text)}`,
      system_instruction:
        'You are a fast, accurate real-time translator for a multiplayer game app. Translate the input text faithfully into natural English (en), Arabic (ar), Polish (pl), and Spanish (es). Preserve the original meaning and tone without adding explanations, quotes, or extra notes. If the input is already in one of those languages, keep that field natural and accurate.',
      generation_config: {
        thinking_level: 'minimal',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            en: { type: 'string', description: 'Natural English translation' },
            ar: { type: 'string', description: 'Natural Arabic translation' },
            pl: { type: 'string', description: 'Natural Polish translation' },
            es: { type: 'string', description: 'Natural Spanish translation' },
          },
          required: ['en', 'ar', 'pl', 'es'],
        },
      },
      store: false,
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) return identityTranslations(text);
    const parsed = JSON.parse(rawJson) as Partial<LocalizedText>;

    const result: LocalizedText = {
      en: String(parsed.en || text).trim().slice(0, 280),
      ar: String(parsed.ar || text).trim().slice(0, 280),
      pl: String(parsed.pl || text).trim().slice(0, 280),
      es: String(parsed.es || text).trim().slice(0, 280),
    };
    setCache(cacheKey, result);
    return result;
  } catch {
    return identityTranslations(text);
  }
}
