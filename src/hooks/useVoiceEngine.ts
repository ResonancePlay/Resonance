import { useCallback, useEffect, useRef, useState } from 'react';
import {
  VOICE_PROFILES,
  type VoiceEngineMode,
  type VoiceLanguage,
  type VoiceRole,
} from '../shared/voice';

export interface VoiceSettings {
  engineMode: VoiceEngineMode;
  announcerEnabled: boolean;
  botVoicesEnabled: boolean;
  reactionsEnabled: boolean;
  language: VoiceLanguage;
  volume: number;
  speechRate: number;
}

const STORAGE_KEY = 'ewilkarim_voice_v1';
const MAX_CLIENT_AUDIO_CACHE = 60;
const STUDIO_FETCH_TIMEOUT_MS = 6500;

const DEFAULT_SETTINGS: VoiceSettings = {
  engineMode: 'studio',
  announcerEnabled: true,
  botVoicesEnabled: true,
  reactionsEnabled: true,
  language: 'en-US',
  volume: 0.9,
  speechRate: 1.0,
};

function clampSpeechRateLocal(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1.0;
  return Math.round(Math.max(0.5, Math.min(2.0, num)) * 100) / 100;
}

function loadSettings(fallbackLanguage?: VoiceLanguage): VoiceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallbackLanguage
        ? { ...DEFAULT_SETTINGS, language: fallbackLanguage }
        : DEFAULT_SETTINGS;
    }
    const p = JSON.parse(raw) as Partial<VoiceSettings>;
    const savedLang: VoiceLanguage =
      p.language === 'pl-PL' || p.language === 'ar-MA' || p.language === 'es-ES'
        ? p.language
        : 'en-US';
    return {
      engineMode: p.engineMode === 'device' ? 'device' : 'studio',
      announcerEnabled: p.announcerEnabled !== false,
      botVoicesEnabled: p.botVoicesEnabled !== false,
      reactionsEnabled: p.reactionsEnabled !== false,
      language: fallbackLanguage || savedLang,
      volume: typeof p.volume === 'number' ? Math.max(0, Math.min(1, p.volume)) : 0.9,
      speechRate: clampSpeechRateLocal(p.speechRate),
    };
  } catch {
    return fallbackLanguage
      ? { ...DEFAULT_SETTINGS, language: fallbackLanguage }
      : DEFAULT_SETTINGS;
  }
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext || win.webkitAudioContext || null;
}

/**
 * Picks the clearest installed SpeechSynthesisVoice matching the user's chosen language.
 * Falls back from exact BCP-47 tag (e.g. ar-MA) to primary language subtag (e.g. ar).
 */
export function pickBestDeviceVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const normalized = targetLang.toLowerCase().replace('_', '-');
  const prefix = normalized.split('-')[0];

  const qualityScore = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    let score = 0;
    if (/natural|neural|enhanced|premium|wavenet|online/.test(name)) score += 30;
    if (/google|microsoft|siri|apple/.test(name)) score += 15;
    if (v.localService) score += 4;
    if (/compact|espeak/.test(name)) score -= 10;
    return score;
  };

  const exact = voices
    .filter((v) => v.lang.toLowerCase().replace('_', '-') === normalized)
    .sort((a, b) => qualityScore(b) - qualityScore(a));
  if (exact.length > 0) return exact[0];

  const samePrefix = voices
    .filter((v) => {
      const vl = v.lang.toLowerCase().replace('_', '-');
      return vl === prefix || vl.startsWith(`${prefix}-`);
    })
    .sort((a, b) => qualityScore(b) - qualityScore(a));
  if (samePrefix.length > 0) return samePrefix[0];

  return null;
}

export interface SpeakOptions {
  force?: boolean;
  category?: 'announcer' | 'bot' | 'reaction' | 'reader' | 'assistant';
  interrupt?: boolean;
  rateOverride?: number;
  onAriaAnnounce?: (text: string) => void;
}

interface CachedAudio {
  bytes: Uint8Array;
  mimeType: string;
}

export function useVoiceEngine(soundEnabled: boolean, activeLanguage?: VoiceLanguage) {
  const [settings, setSettings] = useState<VoiceSettings>(() => loadSettings(activeLanguage));
  const [studioAvailable, setStudioAvailable] = useState<boolean | null>(null);
  const [speakingRole, setSpeakingRole] = useState<VoiceRole | null>(null);
  const [speakingText, setSpeakingText] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [studioError, setStudioError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const bufferSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const deviceTimerRef = useRef<number | null>(null);
  const clearTextTimerRef = useRef<number | null>(null);
  const audioCacheRef = useRef<Map<string, CachedAudio>>(new Map());
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const requestSeqRef = useRef(0);

  // Keep effective language synced synchronously with the app's chosen language
  const effectiveLanguage: VoiceLanguage = activeLanguage || settings.language;
  const effectiveLanguageRef = useRef<VoiceLanguage>(effectiveLanguage);
  effectiveLanguageRef.current = effectiveLanguage;

  useEffect(() => {
    if (activeLanguage && settings.language !== activeLanguage) {
      setSettings((prev) => ({ ...prev, language: activeLanguage }));
    }
  }, [activeLanguage, settings.language]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage failures
    }
  }, [settings]);

  // Preload installed device speech voices & refresh on voiceschanged
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      try {
        voicesRef.current = window.speechSynthesis.getVoices() || [];
      } catch {
        // ignore
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  // Unlock Web Audio + HTMLAudioElement on first user gesture so async / WebSocket TTS plays audibly
  const ensureAudioUnlocked = useCallback(async (): Promise<AudioContext | null> => {
    const Ctx = getAudioContextConstructor();
    if (!Ctx) return null;
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new Ctx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      if (ctx.state === 'running') {
        const silent = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      }
      return ctx;
    } catch {
      return audioCtxRef.current;
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      void ensureAudioUnlocked();
      if (!audioElRef.current) {
        try {
          const el = new Audio();
          el.preload = 'auto';
          el.setAttribute('playsinline', 'true');
          audioElRef.current = el;
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true, once: false });
    window.addEventListener('touchstart', unlock, { passive: true, once: false });
    window.addEventListener('keydown', unlock, { passive: true, once: false });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [ensureAudioUnlocked]);

  // Check if server Studio AI voice is configured
  useEffect(() => {
    let active = true;
    fetch('/api/voice/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { studioVoiceAvailable?: boolean } | null) => {
        if (!active || !data) return;
        setStudioAvailable(Boolean(data.studioVoiceAvailable));
      })
      .catch(() => {
        if (active) setStudioAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateSetting = useCallback(
    <K extends keyof VoiceSettings>(key: K, value: VoiceSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
      if (key === 'engineMode') setStudioError(null);
    },
    []
  );

  const revokeObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    requestSeqRef.current += 1;
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (deviceTimerRef.current) {
      window.clearTimeout(deviceTimerRef.current);
      deviceTimerRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (bufferSourceRef.current) {
      try {
        bufferSourceRef.current.onended = null;
        bufferSourceRef.current.stop();
        bufferSourceRef.current.disconnect();
      } catch {
        // already stopped
      }
      bufferSourceRef.current = null;
    }
    if (audioElRef.current) {
      try {
        audioElRef.current.pause();
        audioElRef.current.removeAttribute('src');
        audioElRef.current.load();
      } catch {
        // ignore
      }
    }
    revokeObjectUrl();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsLoading(false);
    setSpeakingRole(null);
  }, [revokeObjectUrl]);

  const scheduleSubtitleClear = useCallback((ms = 4200) => {
    if (clearTextTimerRef.current) window.clearTimeout(clearTextTimerRef.current);
    clearTextTimerRef.current = window.setTimeout(() => {
      setSpeakingText('');
      setSpeakingRole(null);
    }, ms);
  }, []);

  const speakWithDevice = useCallback(
    (
      text: string,
      role: VoiceRole,
      volume: number,
      language: VoiceLanguage,
      seq?: number,
      rateMultiplier = 1.0
    ) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        scheduleSubtitleClear(3500);
        return;
      }
      try {
        const synth = window.speechSynthesis;
        if (deviceTimerRef.current) {
          window.clearTimeout(deviceTimerRef.current);
          deviceTimerRef.current = null;
        }
        synth.cancel();
        if (synth.paused) {
          synth.resume();
        }
        // Tiny delay avoids Chrome/Android silently dropping speak() right after cancel()
        deviceTimerRef.current = window.setTimeout(() => {
          deviceTimerRef.current = null;
          if (seq !== undefined && seq !== requestSeqRef.current) return;
          try {
            const voices = voicesRef.current.length ? voicesRef.current : synth.getVoices() || [];
            voicesRef.current = voices;
            const matchedVoice = pickBestDeviceVoice(voices, language);
            const profile = VOICE_PROFILES[role];
            const utterance = new SpeechSynthesisUtterance(text);
            if (matchedVoice) {
              utterance.voice = matchedVoice;
              utterance.lang = matchedVoice.lang;
            } else {
              utterance.lang = language === 'ar-MA' ? 'ar' : language;
            }
            utterance.pitch = profile.devicePitch;
            // Apply user-configured offline speech rate multiplier directly to system TTS engine
            utterance.rate = clampSpeechRateLocal(profile.deviceRate * clampSpeechRateLocal(rateMultiplier));
            utterance.volume = Math.max(0.1, Math.min(1, volume));
            utterance.onstart = () => {
              if (seq === undefined || seq === requestSeqRef.current) {
                setSpeakingRole(role);
              }
            };
            utterance.onend = () => {
              if (seq === undefined || seq === requestSeqRef.current) {
                scheduleSubtitleClear(2200);
              }
            };
            utterance.onerror = () => {
              if (seq === undefined || seq === requestSeqRef.current) {
                scheduleSubtitleClear(1800);
              }
            };
            synth.speak(utterance);
            if (synth.paused) synth.resume();
          } catch {
            scheduleSubtitleClear(2200);
          }
        }, 40);
      } catch {
        scheduleSubtitleClear(2200);
      }
    },
    [scheduleSubtitleClear]
  );

  const playCachedAudio = useCallback(
    async (
      cached: CachedAudio,
      volume: number,
      seq: number,
      playbackRate = 1.0
    ): Promise<boolean> => {
      if (seq !== requestSeqRef.current) return true;
      const safeRate = clampSpeechRateLocal(playbackRate);

      // Preferred path: Web Audio API (stays unlocked inside iframes & across async WebSocket/timer updates)
      const ctx = await ensureAudioUnlocked();
      if (seq !== requestSeqRef.current) return true;
      if (ctx && ctx.state === 'running') {
        try {
          const copy = cached.bytes.slice().buffer;
          const decoded = await ctx.decodeAudioData(copy);
          if (seq !== requestSeqRef.current) return true;

          if (bufferSourceRef.current) {
            try {
              bufferSourceRef.current.stop();
              bufferSourceRef.current.disconnect();
            } catch {
              // ignore
            }
          }

          if (!gainNodeRef.current || gainNodeRef.current.context !== ctx) {
            gainNodeRef.current = ctx.createGain();
            gainNodeRef.current.connect(ctx.destination);
          }
          gainNodeRef.current.gain.value = Math.max(0, Math.min(1, volume));

          const src = ctx.createBufferSource();
          src.buffer = decoded;
          src.playbackRate.value = safeRate;
          src.connect(gainNodeRef.current);
          src.onended = () => {
            if (seq === requestSeqRef.current) {
              bufferSourceRef.current = null;
              scheduleSubtitleClear(2000);
            }
          };
          bufferSourceRef.current = src;
          src.start(0);
          return true;
        } catch {
          // fall through to HTMLAudioElement Blob fallback
        }
      }

      // Secondary path: HTMLAudioElement with Blob URL (more reliable than large data: URLs)
      try {
        revokeObjectUrl();
        const blob = new Blob([cached.bytes.slice().buffer], { type: cached.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;

        if (!audioElRef.current) {
          audioElRef.current = new Audio();
          audioElRef.current.setAttribute('playsinline', 'true');
        }
        const el = audioElRef.current;
        el.src = url;
        el.volume = Math.max(0, Math.min(1, volume));
        el.playbackRate = safeRate;
        el.onended = () => {
          if (seq === requestSeqRef.current) {
            revokeObjectUrl();
            scheduleSubtitleClear(2000);
          }
        };
        el.onerror = () => {
          if (seq === requestSeqRef.current) {
            revokeObjectUrl();
          }
        };
        await el.play();
        return true;
      } catch {
        revokeObjectUrl();
        return false;
      }
    },
    [ensureAudioUnlocked, revokeObjectUrl, scheduleSubtitleClear]
  );

  const speak = useCallback(
    async (text: string, role: VoiceRole = 'announcer', options: SpeakOptions = {}) => {
      const cleaned = text.trim();
      if (!cleaned) return;

      const {
        force = false,
        category = 'announcer',
        interrupt = true,
        rateOverride,
        onAriaAnnounce,
      } = options;
      const effectiveRate = clampSpeechRateLocal(rateOverride ?? settings.speechRate);

      // Always keep subtitle + screen-reader ARIA live text updated
      if (onAriaAnnounce) onAriaAnnounce(cleaned);

      if (!force) {
        if (!soundEnabled) return;
        if (category === 'announcer' && !settings.announcerEnabled) return;
        if (category === 'bot' && !settings.botVoicesEnabled) return;
        if (category === 'reaction' && !settings.reactionsEnabled) return;
      }

      if (interrupt) {
        stop();
      }

      const lang = effectiveLanguageRef.current;
      const seq = requestSeqRef.current + 1;
      requestSeqRef.current = seq;

      setSpeakingRole(role);
      setSpeakingText(cleaned);

      // Device voice mode (instant offline browser synthesis)
      if (settings.engineMode === 'device' || studioAvailable === false) {
        speakWithDevice(cleaned, role, settings.volume, lang, seq, effectiveRate);
        return;
      }

      // Studio AI voice mode (Gemini 3.8 Flash Lite TTS) with automatic device voice fallback
      const cacheKey = `${role}|${lang}|${cleaned}`;
      const cached = audioCacheRef.current.get(cacheKey);

      if (cached) {
        setStudioError(null);
        const played = await playCachedAudio(cached, settings.volume, seq, effectiveRate);
        if (!played && seq === requestSeqRef.current) {
          speakWithDevice(cleaned, role, settings.volume, lang, seq, effectiveRate);
        }
        return;
      }

      setIsLoading(true);
      const controller = new AbortController();
      abortRef.current = controller;
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => {
        controller.abort('timeout');
      }, STUDIO_FETCH_TIMEOUT_MS);

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleaned,
            role,
            language: lang,
          }),
          signal: controller.signal,
        });

        if (timeoutRef.current) {
          window.clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }

        if (!res.ok) {
          if (seq === requestSeqRef.current) {
            setIsLoading(false);
            // Fall back seamlessly to device speech in the user's chosen language
            speakWithDevice(cleaned, role, settings.volume, lang, seq, effectiveRate);
          }
          return;
        }

        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) {
          if (seq === requestSeqRef.current) {
            setIsLoading(false);
            speakWithDevice(cleaned, role, settings.volume, lang, seq, effectiveRate);
          }
          return;
        }

        const entry: CachedAudio = {
          bytes: base64ToUint8Array(data.audioBase64),
          mimeType: data.mimeType || 'audio/wav',
        };

        if (audioCacheRef.current.size >= MAX_CLIENT_AUDIO_CACHE) {
          const first = audioCacheRef.current.keys().next().value;
          if (first) audioCacheRef.current.delete(first);
        }
        audioCacheRef.current.set(cacheKey, entry);

        if (seq === requestSeqRef.current) {
          setStudioError(null);
          setIsLoading(false);
          const played = await playCachedAudio(entry, settings.volume, seq, effectiveRate);
          if (!played && seq === requestSeqRef.current) {
            speakWithDevice(cleaned, role, settings.volume, lang, seq, effectiveRate);
          }
        }
      } catch {
        if (timeoutRef.current) {
          window.clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        // Only fall back if this request is still the active one (not cancelled by a newer speak/stop)
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          speakWithDevice(cleaned, role, settings.volume, lang, seq, effectiveRate);
        }
      }
    },
    [
      playCachedAudio,
      settings.announcerEnabled,
      settings.botVoicesEnabled,
      settings.engineMode,
      settings.reactionsEnabled,
      settings.speechRate,
      settings.volume,
      soundEnabled,
      speakWithDevice,
      stop,
      studioAvailable,
    ]
  );

  const auditionRole = useCallback(
    (role: VoiceRole) => {
      const lang = effectiveLanguageRef.current;
      const sample = VOICE_PROFILES[role].samples[lang];
      void speak(sample, role, { force: true, category: 'reader', interrupt: true });
    },
    [speak]
  );

  const askAssistant = useCallback(
    async (transcript: string, gameContext: string, role: VoiceRole = 'announcer') => {
      const lang = effectiveLanguageRef.current;
      setIsLoading(true);
      setStudioError(null);
      try {
        const res = await fetch('/api/voice/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript,
            gameContext,
            role,
            language: lang,
          }),
        });
        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          const msg = errData.error || `Voice host failed (${res.status}).`;
          setStudioError(msg);
          setIsLoading(false);
          return null;
        }
        const data = (await res.json()) as { reply: string; role: VoiceRole };
        setIsLoading(false);
        await speak(data.reply, data.role, { force: true, category: 'assistant', interrupt: true });
        return data.reply;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Voice host unreachable.';
        setStudioError(msg);
        setIsLoading(false);
        return null;
      }
    },
    [speak]
  );

  useEffect(() => {
    return () => {
      if (clearTextTimerRef.current) window.clearTimeout(clearTextTimerRef.current);
      stop();
    };
  }, [stop]);

  return {
    settings: { ...settings, language: effectiveLanguage },
    studioAvailable,
    speakingRole,
    speakingText,
    isLoading,
    studioError,
    updateSetting,
    speak,
    auditionRole,
    askAssistant,
    stop,
    unlockAudio: ensureAudioUnlocked,
    clearError: () => setStudioError(null),
  };
}
