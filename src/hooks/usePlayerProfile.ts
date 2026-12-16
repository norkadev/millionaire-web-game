import { useCallback, useEffect, useState } from 'react';
import type { PersistedProfile, ThemeMode } from '../game/types';

const STORAGE_KEY = 'interview-millionaire-profile-v1';

const DEFAULT_PROFILE: PersistedProfile = {
  playerName: 'norkadev',
  bestScore: 0,
  totalGames: 0,
  unlockedBadges: [],
  language: 'en',
  theme: 'dark',
  muted: false,
};

function loadProfile(): PersistedProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PersistedProfile>;
    return {
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim()
          ? parsed.playerName
          : DEFAULT_PROFILE.playerName,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      totalGames: typeof parsed.totalGames === 'number' ? parsed.totalGames : 0,
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
      language: parsed.language === 'es' ? 'es' : 'en',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      muted: Boolean(parsed.muted),
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function saveProfile(profile: PersistedProfile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

/**
 * Manages persisted player preferences (language, theme, mute) and career stats.
 * Keeps `<html>` dark class and `localStorage` in sync.
 */
export function usePlayerProfile() {
  const [profile, setProfile] = useState<PersistedProfile>(() => loadProfile());

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', profile.theme === 'dark');
    saveProfile(profile);
  }, [profile]);

  const setPlayerName = useCallback((playerName: string) => {
    setProfile((prev) => ({ ...prev, playerName }));
  }, []);

  const ensureSafePlayerName = useCallback((): string => {
    const safeName = profile.playerName.trim() || DEFAULT_PROFILE.playerName;
    if (safeName !== profile.playerName) {
      setProfile((prev) => ({ ...prev, playerName: safeName }));
    }
    return safeName;
  }, [profile.playerName]);

  const toggleLanguage = useCallback(() => {
    setProfile((prev) => ({ ...prev, language: prev.language === 'en' ? 'es' : 'en' }));
  }, []);

  const toggleTheme = useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      theme: (prev.theme === 'dark' ? 'light' : 'dark') as ThemeMode,
    }));
  }, []);

  const toggleMute = useCallback(() => {
    setProfile((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const recordRunCompletion = useCallback((finalScore: number, updatedBadges: string[]) => {
    setProfile((prev) => ({
      ...prev,
      bestScore: Math.max(prev.bestScore, finalScore),
      totalGames: prev.totalGames + 1,
      unlockedBadges: updatedBadges,
    }));
  }, []);

  return {
    profile,
    setPlayerName,
    ensureSafePlayerName,
    toggleLanguage,
    toggleTheme,
    toggleMute,
    recordRunCompletion,
  };
}
