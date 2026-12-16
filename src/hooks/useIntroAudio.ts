import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../game/types';

const INTRO_AUDIO_PATHS: Record<Language, string> = {
  es: '/audio/intro-es.wav',
  en: '/audio/intro-en.wav',
};

interface UseIntroAudioOptions {
  language: Language;
  muted: boolean;
}

export function useIntroAudio({ language, muted }: UseIntroAudioOptions) {
  const [isPlayingIntro, setIsPlayingIntro] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopIntro = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    setIsPlayingIntro(false);
  }, []);

  const toggleIntro = useCallback(() => {
    if (isPlayingIntro) {
      stopIntro();
      return;
    }
    if (muted) return;

    stopIntro();
    const audio = new Audio(INTRO_AUDIO_PATHS[language]);
    audio.preload = 'auto';
    audio.volume = 0.92;
    audioRef.current = audio;

    audio.onended = () => {
      audioRef.current = null;
      setIsPlayingIntro(false);
    };
    audio.onerror = () => {
      audioRef.current = null;
      setIsPlayingIntro(false);
    };

    setIsPlayingIntro(true);
    void audio.play().catch(() => {
      audioRef.current = null;
      setIsPlayingIntro(false);
    });
  }, [isPlayingIntro, language, muted, stopIntro]);

  // Stop intro automatically if user mutes or switches language
  useEffect(() => {
    if (muted && isPlayingIntro) {
      stopIntro();
    }
  }, [isPlayingIntro, muted, stopIntro]);

  useEffect(() => {
    stopIntro();
  }, [language, stopIntro]);

  useEffect(() => {
    return () => {
      stopIntro();
    };
  }, [stopIntro]);

  return {
    isPlayingIntro,
    toggleIntro,
    stopIntro,
  };
}
