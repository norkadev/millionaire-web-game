import { useCallback, useEffect, useRef, useState } from 'react';
import {
  OPTION_LABELS,
  TTS_COOLDOWN_STORAGE_KEY,
  getVoiceCooldownDurationMs,
  isVoiceCooldownActive,
  parseVoiceAnswer,
} from '../game/voice';
import type { Language } from '../game/types';

export type VoiceStatus =
  | 'off'
  | 'loading'
  | 'speaking'
  | 'listening'
  | 'paused'
  | 'error';

interface BrowserSpeechAlternative {
  transcript: string;
}

interface BrowserSpeechResult {
  readonly length: number;
  [index: number]: BrowserSpeechAlternative;
}

interface BrowserSpeechEvent {
  results: {
    readonly length: number;
    [index: number]: BrowserSpeechResult;
  };
}

interface BrowserSpeechErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((ev: BrowserSpeechEvent) => void) | null;
  onerror: ((ev: BrowserSpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function loadStoredCooldownUntil(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TTS_COOLDOWN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    if (isVoiceCooldownActive(parsed)) {
      return parsed;
    }
    window.localStorage.removeItem(TTS_COOLDOWN_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

function saveStoredCooldownUntil(until: number | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (until === null) {
      window.localStorage.removeItem(TTS_COOLDOWN_STORAGE_KEY);
    } else {
      window.localStorage.setItem(TTS_COOLDOWN_STORAGE_KEY, String(until));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

interface UseVoiceInterviewerOptions {
  language: Language;
  canListen: boolean;
  eliminatedIndices: number[];
  onAnswerRecognized: (optionIndex: 0 | 1 | 2 | 3, transcript: string) => void;
}

export function useVoiceInterviewer({
  language,
  canListen,
  eliminatedIndices,
  onAnswerRecognized,
}: UseVoiceInterviewerOptions) {
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('off');
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(() => loadStoredCooldownUntil());
  const [lastTranscript, setLastTranscript] = useState('');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const isVoiceUnavailable = isVoiceCooldownActive(cooldownUntil);
  const speechRecognitionSupported = Boolean(getSpeechRecognitionCtor());

  const voiceEnabledRef = useRef(voiceEnabled);
  const cooldownUntilRef = useRef(cooldownUntil);
  const canListenRef = useRef(canListen);
  const eliminatedRef = useRef(eliminatedIndices);
  const onAnswerRef = useRef(onAnswerRecognized);
  const languageRef = useRef(language);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const runIdRef = useRef(0);
  const shouldKeepListeningRef = useRef(false);

  voiceEnabledRef.current = voiceEnabled;
  cooldownUntilRef.current = cooldownUntil;
  canListenRef.current = canListen;
  eliminatedRef.current = eliminatedIndices;
  onAnswerRef.current = onAnswerRecognized;
  languageRef.current = language;

  const stopAudioOnly = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const stopRecognitionOnly = useCallback(() => {
    shouldKeepListeningRef.current = false;
    if (recognitionRef.current) {
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore if already stopped
      }
      recognitionRef.current = null;
    }
  }, []);

  const stopAll = useCallback(() => {
    runIdRef.current += 1;
    stopAudioOnly();
    stopRecognitionOnly();
    setVoiceStatus(voiceEnabledRef.current ? 'paused' : 'off');
  }, [stopAudioOnly, stopRecognitionOnly]);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNotice(
        languageRef.current === 'es'
          ? 'Tu navegador no soporta reconocimiento de voz. Puedes elegir la opción con clic o teclado (A–D).'
          : 'Your browser does not support speech recognition. Use click or keys A–D.'
      );
      setVoiceStatus('paused');
      return;
    }
    if (!canListenRef.current) return;

    stopRecognitionOnly();
    shouldKeepListeningRef.current = true;
    setVoiceNotice(null);

    try {
      const rec = new Ctor();
      // User brief specifies es-ES for Spanish Speech-to-Text
      rec.lang = languageRef.current === 'es' ? 'es-ES' : 'en-US';
      rec.interimResults = false;
      rec.continuous = false;
      rec.maxAlternatives = 3;

      rec.onresult = (ev: BrowserSpeechEvent) => {
        if (!canListenRef.current) return;
        const result = ev.results?.[0];
        if (!result) return;

        let chosenIndex: 0 | 1 | 2 | 3 | null = null;
        let matchedTranscript = '';

        for (let i = 0; i < result.length; i++) {
          const text = result[i]?.transcript ?? '';
          if (i === 0) matchedTranscript = text;
          const parsed = parseVoiceAnswer(text);
          if (parsed !== null) {
            chosenIndex = parsed;
            matchedTranscript = text;
            break;
          }
        }

        setLastTranscript(matchedTranscript.trim());

        if (chosenIndex === null) {
          setVoiceNotice(
            languageRef.current === 'es'
              ? `No reconocí una opción en "${matchedTranscript.trim()}". Di "Opción A", "La B", "C" o "D".`
              : `Did not catch an option in "${matchedTranscript.trim()}". Say "Option A", "B", "C", or "D".`
          );
          return;
        }

        if (eliminatedRef.current.includes(chosenIndex)) {
          setVoiceNotice(
            languageRef.current === 'es'
              ? `La opción ${OPTION_LABELS[chosenIndex]} ya fue eliminada con 50:50. Elige otra.`
              : `Option ${OPTION_LABELS[chosenIndex]} was eliminated by 50:50. Choose another.`
          );
          return;
        }

        shouldKeepListeningRef.current = false;
        setVoiceNotice(null);
        setVoiceStatus('paused');
        onAnswerRef.current(chosenIndex, matchedTranscript.trim());
      };

      rec.onerror = (ev: BrowserSpeechErrorEvent) => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          shouldKeepListeningRef.current = false;
          setVoiceNotice(
            languageRef.current === 'es'
              ? 'Permiso de micrófono denegado. Habilítalo en tu navegador o responde con clic/teclado.'
              : 'Microphone permission denied. Enable it in your browser or answer with click/keyboard.'
          );
          setVoiceStatus('error');
          return;
        }
        if (ev.error === 'aborted') {
          return;
        }
        if (ev.error === 'no-speech') {
          // Stay gentle; onend will restart if player hasn't answered yet
          return;
        }
        setVoiceNotice(
          languageRef.current === 'es'
            ? 'No se pudo escuchar el micrófono. Pulsa el ícono del micrófono para reintentar.'
            : 'Could not listen to the microphone. Tap the mic icon to retry.'
        );
      };

      rec.onend = () => {
        recognitionRef.current = null;
        if (shouldKeepListeningRef.current && voiceEnabledRef.current && canListenRef.current) {
          // Brief pause before re-arming mic so browser doesn't spin tightly
          window.setTimeout(() => {
            if (shouldKeepListeningRef.current && voiceEnabledRef.current && canListenRef.current) {
              startListening();
            }
          }, 280);
        } else if (voiceEnabledRef.current) {
          setVoiceStatus((prev) => (prev === 'listening' ? 'paused' : prev));
        }
      };

      recognitionRef.current = rec;
      setVoiceStatus('listening');
      rec.start();
    } catch {
      shouldKeepListeningRef.current = false;
      setVoiceStatus('error');
      setVoiceNotice(
        languageRef.current === 'es'
          ? 'No se pudo iniciar el micrófono. Pulsa el botón de micrófono para intentarlo.'
          : 'Could not start the microphone. Tap the mic button to try again.'
      );
    }
  }, [stopRecognitionOnly]);

  const clearVoiceNotice = useCallback(() => {
    setVoiceNotice(null);
  }, []);

  // Automatically reveal the voice toggle when the stored cooldown expires
  useEffect(() => {
    if (cooldownUntil === null) return;
    const remainingMs = cooldownUntil - Date.now();
    if (remainingMs <= 0) {
      saveStoredCooldownUntil(null);
      cooldownUntilRef.current = null;
      setCooldownUntil(null);
      return;
    }
    const timer = window.setTimeout(() => {
      saveStoredCooldownUntil(null);
      cooldownUntilRef.current = null;
      setCooldownUntil(null);
    }, Math.min(remainingMs, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [cooldownUntil]);

  const handleCooldownShutoff = useCallback(
    (status: number, durationMs: number) => {
      const nextUntil = Date.now() + durationMs;
      saveStoredCooldownUntil(nextUntil);
      cooldownUntilRef.current = nextUntil;
      setCooldownUntil(nextUntil);

      runIdRef.current += 1;
      stopAudioOnly();
      stopRecognitionOnly();
      voiceEnabledRef.current = false;
      setVoiceEnabled(false);
      setVoiceStatus('off');
      setLastTranscript('');
      setVoiceNotice(
        languageRef.current === 'es'
          ? 'La voz de la presentadora no está disponible por ahora; puedes seguir jugando normalmente.'
          : 'Host voice is unavailable right now; you can keep playing normally.'
      );

      console.info('[tts] silenciado por límite/clave (cooldown activo)', {
        status,
        cooldownMinutes: Math.round(durationMs / 60_000),
        cooldownUntil: new Date(nextUntil).toISOString(),
      });
    },
    [stopAudioOnly, stopRecognitionOnly]
  );

  const handleTransientSilence = useCallback(
    (runId: number, shouldListenAfter: boolean, reason: string) => {
      if (runId !== runIdRef.current) return;
      console.info('[tts] voz no disponible temporalmente', { reason });
      setVoiceNotice(
        languageRef.current === 'es'
          ? 'No se pudo reproducir la voz en este momento.'
          : 'Could not play voice right now.'
      );
      if (shouldListenAfter && voiceEnabledRef.current && canListenRef.current) {
        startListening();
      } else {
        setVoiceStatus(voiceEnabledRef.current ? 'paused' : 'off');
      }
    },
    [startListening]
  );

  const speakAndMaybeListen = useCallback(
    async (text: string, kind: 'question' | 'feedback', shouldListenAfter: boolean) => {
      if (!voiceEnabledRef.current || isVoiceCooldownActive(cooldownUntilRef.current)) return;

      const myRunId = runIdRef.current + 1;
      runIdRef.current = myRunId;

      stopAudioOnly();
      stopRecognitionOnly();
      setVoiceNotice(null);
      setLastTranscript('');
      setVoiceStatus('loading');

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            kind,
            language: languageRef.current,
            voice: 'Kore',
          }),
          signal: controller.signal,
        });

        if (myRunId !== runIdRef.current || !voiceEnabledRef.current) return;

        if (!res.ok) {
          const cooldownMs = getVoiceCooldownDurationMs(res.status);
          if (cooldownMs > 0) {
            handleCooldownShutoff(res.status, cooldownMs);
            return;
          }
          handleTransientSilence(myRunId, shouldListenAfter, `http-${res.status}`);
          return;
        }

        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          voice?: string;
          model?: string;
        };
        if (!data.audioBase64) {
          handleTransientSilence(myRunId, shouldListenAfter, 'missing-audio');
          return;
        }

        console.info('[tts] proveedor activo (gemini-tts)', {
          provider: 'gemini-tts',
          model: data.model ?? 'gemini-2.5-flash-preview-tts',
          voice: data.voice ?? 'Kore',
          usedFallback: false,
        });

        const url = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
        objectUrlRef.current = url;
        const audio = new Audio(url);
        audioRef.current = audio;

        audio.onended = () => {
          if (myRunId !== runIdRef.current) return;
          if (shouldListenAfter && voiceEnabledRef.current && canListenRef.current) {
            startListening();
          } else {
            setVoiceStatus(voiceEnabledRef.current ? 'paused' : 'off');
          }
        };

        audio.onerror = () => {
          handleTransientSilence(myRunId, shouldListenAfter, 'audio-error');
        };

        setVoiceStatus('speaking');
        await audio.play();
      } catch (err) {
        if (controller.signal.aborted || myRunId !== runIdRef.current || !voiceEnabledRef.current) {
          return;
        }
        void err;
        handleTransientSilence(myRunId, shouldListenAfter, 'network-or-playback');
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [handleCooldownShutoff, handleTransientSilence, startListening, stopAudioOnly, stopRecognitionOnly]
  );

  const toggleVoice = useCallback(() => {
    if (isVoiceCooldownActive(cooldownUntilRef.current)) return;
    setVoiceEnabled((prev) => {
      const next = !prev;
      voiceEnabledRef.current = next;
      if (!next) {
        runIdRef.current += 1;
        stopAudioOnly();
        stopRecognitionOnly();
        setVoiceNotice(null);
        setLastTranscript('');
        setVoiceStatus('off');
      } else {
        setVoiceStatus('paused');
        setVoiceNotice(null);
      }
      return next;
    });
  }, [stopAudioOnly, stopRecognitionOnly]);

  const toggleManualListen = useCallback(() => {
    if (isVoiceCooldownActive(cooldownUntilRef.current)) return;
    if (!voiceEnabledRef.current) {
      setVoiceEnabled(true);
      voiceEnabledRef.current = true;
    }
    if (recognitionRef.current) {
      stopRecognitionOnly();
      setVoiceStatus('paused');
      return;
    }
    // Interrupt host voice immediately so the player can answer right away
    runIdRef.current += 1;
    stopAudioOnly();
    startListening();
  }, [startListening, stopAudioOnly, stopRecognitionOnly]);

  // Ensure all audio and mic handles release on unmount
  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      stopAudioOnly();
      stopRecognitionOnly();
    };
  }, [stopAudioOnly, stopRecognitionOnly]);

  return {
    voiceEnabled,
    voiceStatus,
    isSpeaking: voiceStatus === 'speaking',
    isListening: voiceStatus === 'listening',
    isVoiceUnavailable,
    cooldownUntil,
    lastTranscript,
    voiceNotice,
    clearVoiceNotice,
    speechRecognitionSupported,
    toggleVoice,
    toggleManualListen,
    speakAndMaybeListen,
    stopAll,
  };
}
