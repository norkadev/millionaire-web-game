import React from 'react';
import { Award, LogOut, Mic, MicOff, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import type { Language, ThemeMode } from '../game/types';
import { BrandMark } from './BrandMark';

interface GameHeaderProps {
  language: Language;
  theme: ThemeMode;
  muted: boolean;
  playerName: string;
  badgeCount: number;
  showLeave?: boolean;
  showLanguageToggle?: boolean;
  showVoiceToggle?: boolean;
  voiceEnabled?: boolean;
  onToggleVoice?: () => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onLeave?: () => void;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  language,
  theme,
  muted,
  playerName,
  badgeCount,
  showLeave = false,
  showLanguageToggle = true,
  showVoiceToggle = false,
  voiceEnabled = false,
  onToggleVoice,
  onToggleLanguage,
  onToggleTheme,
  onToggleMute,
  onLeave,
}) => {
  const initial = (playerName.trim()[0] || 'P').toUpperCase();

  return (
    <header className="w-full border-b border-slate-900/10 bg-white/75 backdrop-blur-sm dark:border-white/10 dark:bg-[#070f1e]/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <BrandMark className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" />
          <span className="font-display text-sm font-bold tracking-tight text-slate-900 sm:text-lg dark:text-slate-50 whitespace-nowrap">
            Interview Millionaire
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <div className="hidden items-center gap-4 pr-2 text-sm text-slate-600 md:flex dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums">
              <Award className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <strong className="font-semibold text-slate-900 dark:text-slate-100">{badgeCount}</strong>
              <span>{language === 'en' ? 'badges' : 'logros'}</span>
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-600/15 font-mono text-xs font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                {initial}
              </span>
              <span className="max-w-[120px] truncate font-medium text-slate-800 dark:text-slate-100">
                {playerName}
              </span>
            </span>
          </div>

          {showVoiceToggle && onToggleVoice && (
            <button
              type="button"
              onClick={onToggleVoice}
              aria-pressed={voiceEnabled}
              data-testid="voice-toggle"
              aria-label={
                voiceEnabled
                  ? language === 'en'
                    ? 'Mute Voice'
                    : 'Silenciar Voz'
                  : language === 'en'
                    ? 'Enable Voice'
                    : 'Activar Voz'
              }
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:h-9 sm:px-3 whitespace-nowrap ${
                voiceEnabled
                  ? 'border-amber-600 bg-amber-500 text-slate-950 hover:bg-amber-400 dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                  : 'border-slate-900/15 text-slate-700 hover:border-amber-600/50 hover:text-amber-700 dark:border-white/15 dark:text-slate-300 dark:hover:border-amber-400/50 dark:hover:text-amber-300'
              }`}
            >
              {voiceEnabled ? (
                <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <MicOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {voiceEnabled
                  ? language === 'en'
                    ? 'Mute Voice'
                    : 'Silenciar Voz'
                  : language === 'en'
                    ? 'Enable Voice'
                    : 'Activar Voz'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? (language === 'en' ? 'Unmute sound effects' : 'Activar sonido') : (language === 'en' ? 'Mute sound effects' : 'Silenciar sonido')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-900/12 text-slate-700 transition-colors hover:border-amber-600/50 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:h-9 sm:w-9 dark:border-white/12 dark:text-slate-300 dark:hover:border-amber-400/50 dark:hover:text-amber-300"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? (language === 'en' ? 'Switch to light mode' : 'Cambiar a modo claro') : (language === 'en' ? 'Switch to dark mode' : 'Cambiar a modo oscuro')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-900/12 text-slate-700 transition-colors hover:border-amber-600/50 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:h-9 sm:w-9 dark:border-white/12 dark:text-slate-300 dark:hover:border-amber-400/50 dark:hover:text-amber-300"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
          </button>

          {showLanguageToggle && (
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={language === 'en' ? 'Switch language to Spanish' : 'Cambiar idioma a inglés'}
              className="inline-flex h-8 items-center justify-center rounded-md border border-slate-900/12 px-2 font-mono text-[11px] font-semibold text-slate-800 transition-colors hover:border-amber-600/50 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:h-9 sm:px-2.5 sm:text-xs dark:border-white/12 dark:text-slate-200 dark:hover:border-amber-400/50 dark:hover:text-amber-300"
            >
              {language.toUpperCase()}
            </button>
          )}

          {showLeave && onLeave && (
            <button
              type="button"
              onClick={onLeave}
              aria-label={language === 'en' ? 'Leave game' : 'Salir'}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-900/15 px-2 text-xs font-semibold text-slate-700 transition-colors hover:border-red-500/50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:h-9 sm:px-3 dark:border-white/15 dark:text-slate-300 dark:hover:border-red-400/50 dark:hover:text-red-300 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{language === 'en' ? 'Leave game' : 'Salir'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
