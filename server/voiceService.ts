import { GoogleGenAI } from '@google/genai';
import {
  VOICE_PROFILES,
  type VoiceLanguage,
  type VoiceRole,
} from '../src/shared/voice.ts';

// Lazy module-scope clients so dotenv.config() runs first and container startup
// never crashes if GEMINI_API_KEY is missing at import time.
let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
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

// Dedicated audio client: Gemini 3.8 TTS requires v1beta
function getAudioAiClient(): GoogleGenAI {
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAudioAi;
}

const MAX_CACHE_ENTRIES = 160;
const ttsCache = new Map<string, { audioBase64: string; mimeType: string; voice: string }>();

function getApiKeyStatus(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

function cacheSet(
  key: string,
  value: { audioBase64: string; mimeType: string; voice: string }
): void {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = ttsCache.keys().next().value;
    if (firstKey) ttsCache.delete(firstKey);
  }
  ttsCache.set(key, value);
}

function sanitizeRole(raw: unknown): VoiceRole {
  const key = String(raw || 'announcer') as VoiceRole;
  return VOICE_PROFILES[key] ? key : 'announcer';
}

function sanitizeLanguage(raw: unknown): VoiceLanguage {
  const val = String(raw || 'en-US');
  if (val === 'ar-MA' || val === 'ar') return 'ar-MA';
  if (val === 'pl-PL' || val === 'pl') return 'pl-PL';
  if (val === 'es-ES' || val === 'es') return 'es-ES';
  return 'en-US';
}

export function isStudioVoiceConfigured(): boolean {
  return getApiKeyStatus();
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err || 'Voice service error');
  if (/API_KEY_INVALID|403|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      message: 'Studio voice API key is invalid or missing permissions. Check Settings > Secrets.',
    };
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'Studio voice quota reached. Try again shortly or switch to Device Voice.',
    };
  }
  if (/404|NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 404,
      message: 'Studio voice model unavailable right now.',
    };
  }
  return {
    status: 502,
    message: rawMessage.slice(0, 180) || 'Unable to generate voice audio right now.',
  };
}

export async function synthesizeSpeech(params: {
  text: unknown;
  role: unknown;
  language: unknown;
}): Promise<{
  audioBase64: string;
  mimeType: string;
  voice: string;
  role: VoiceRole;
  cached: boolean;
}> {
  if (!getApiKeyStatus()) {
    throw Object.assign(new Error('GEMINI_API_KEY is not configured in Settings > Secrets.'), {
      statusCode: 503,
    });
  }

  const cleanText = String(params.text || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 280);

  if (!cleanText) {
    throw Object.assign(new Error('Please provide text to speak.'), { statusCode: 400 });
  }

  const role = sanitizeRole(params.role);
  const language = sanitizeLanguage(params.language);
  const profile = VOICE_PROFILES[role];
  const cacheKey = `${role}|${language}|${cleanText}`;

  const hit = ttsCache.get(cacheKey);
  if (hit) {
    return { ...hit, role, cached: true };
  }

  // Gemini 3.8 TTS expects standard BCP-47 language codes
  const ttsLang = language === 'ar-MA' ? 'ar' : language;

  const interaction = await getAudioAiClient().interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text: cleanText,
        annotations: [
          {
            type: 'speech_metadata',
            style: profile.style,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: ttsLang,
          voice: profile.studioVoice,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw Object.assign(new Error('Voice model returned no audio data.'), { statusCode: 502 });
  }

  const result = {
    audioBase64: audio.data,
    mimeType: audio.mime_type || 'audio/wav',
    voice: profile.studioVoice,
  };
  cacheSet(cacheKey, result);
  return { ...result, role, cached: false };
}

export async function askVoiceAssistant(params: {
  transcript: unknown;
  gameContext: unknown;
  role: unknown;
  language: unknown;
}): Promise<{ reply: string; role: VoiceRole }> {
  if (!getApiKeyStatus()) {
    throw Object.assign(new Error('GEMINI_API_KEY is not configured in Settings > Secrets.'), {
      statusCode: 503,
    });
  }

  const transcript = String(params.transcript || '').trim().slice(0, 260);
  if (!transcript) {
    throw Object.assign(new Error('No spoken question received.'), { statusCode: 400 });
  }

  const role = sanitizeRole(params.role);
  const language = sanitizeLanguage(params.language);
  const profile = VOICE_PROFILES[role];
  const context = String(params.gameContext || 'In the Resonance games lobby.').slice(0, 600);

  const langHint =
    language === 'pl-PL'
      ? 'Reply in natural Polish.'
      : language === 'es-ES'
        ? 'Reply in natural Spanish.'
        : language === 'ar-MA'
          ? 'Reply in friendly Arabic (or clear Moroccan Darija in Arabic script).'
          : 'Reply in crisp natural English.';

  const interaction = await getAiClient().interactions.create({
    model: 'gemini-helium',
    input: `Game context: ${context}\nPlayer just said: "${transcript}"`,
    system_instruction: `You are ${profile.label} inside the Resonance games app (XO, UNO, Double-Six Domino, Moroccan Cards Lkarta Hez 2, Animal Quiz, Goalball, and Grand Slam Tennis). Stay in character (${profile.style}). Answer concisely in 1 to 2 short spoken sentences with no markdown, no emojis, and no bullet points so it sounds great read aloud. ${langHint}`,
    generation_config: {
      thinking_level: 'low',
    },
    store: false,
  });

  const reply = (interaction.output_text || '').replace(/[*_#`]/g, '').trim().slice(0, 260);
  if (!reply) {
    throw Object.assign(new Error('Voice host did not generate a reply.'), { statusCode: 502 });
  }

  return { reply, role };
}
