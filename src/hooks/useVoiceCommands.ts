import { useCallback, useEffect, useRef, useState } from 'react';
import type { VoiceLanguage } from '../shared/voice';

interface SpeechRecognitionResultEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
      isFinal: boolean;
    };
    length: number;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface UseVoiceCommandsOptions {
  language: VoiceLanguage;
  onCommand: (transcript: string) => void;
  onStartCue?: () => void;
  onStopCue?: () => void;
}

export function useVoiceCommands({
  language,
  onCommand,
  onStartCue,
  onStopCue,
}: UseVoiceCommandsOptions) {
  const [supported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const onCommandRef = useRef(onCommand);
  onCommandRef.current = onCommand;
  const onStartRef = useRef(onStartCue);
  onStartRef.current = onStartCue;
  const onStopRef = useRef(onStopCue);
  onStopRef.current = onStopCue;

  const stopListening = useCallback(() => {
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError('Voice commands are not supported in this browser. Try Chrome on Android or Desktop.');
      return;
    }

    if (recRef.current) {
      try {
        recRef.current.abort();
      } catch {
        // ignore
      }
    }

    setError(null);
    setInterimTranscript('');

    const rec = new Ctor();
    rec.lang = language === 'ar-MA' ? 'ar-MA' : language;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalSent = false;

    rec.onstart = () => {
      setIsListening(true);
      onStartRef.current?.();
    };

    rec.onresult = (event) => {
      let interim = '';
      let finalStr = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res?.[0]?.transcript || '';
        if (res.isFinal) finalStr += text;
        else interim += text;
      }
      if (interim) setInterimTranscript(interim.trim());
      if (finalStr.trim() && !finalSent) {
        finalSent = true;
        const cleaned = finalStr.trim();
        setLastTranscript(cleaned);
        setInterimTranscript('');
        onCommandRef.current(cleaned);
      }
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('Microphone permission denied. Allow microphone access to speak commands.');
      } else if (event.error === 'no-speech') {
        setError('No speech heard. Tap the mic and try again.');
      } else if (event.error !== 'aborted') {
        setError(`Voice input error: ${event.error}`);
      }
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
      onStopRef.current?.();
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start microphone.');
      setIsListening(false);
    }
  }, [language]);

  const toggleListening = useCallback(() => {
    if (isListening) stopListening();
    else startListening();
  }, [isListening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      if (recRef.current) {
        try {
          recRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    supported,
    isListening,
    interimTranscript,
    lastTranscript,
    error,
    startListening,
    stopListening,
    toggleListening,
    clearError: () => setError(null),
  };
}
