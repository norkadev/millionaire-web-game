import React from 'react';
import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import type { Language, ThemeMode } from '../../game/types';
import { getMessages } from '../../i18n/messages';

export type HeaderControlVariant = 'title' | 'game';

function getIconButtonClass(variant: HeaderControlVariant): string {
  const base =
    'inline-flex items-center justify-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500';
  if (variant === 'title') {
    return `${base} h-9 w-9 border-slate-900/12 bg-white/70 text-slate-700 hover:border-amber-600/60 hover:text-amber-700 dark:border-white/15 dark:bg-[#091426]/70 dark:text-slate-300 dark:hover:border-amber-400/60 dark:hover:text-amber-300`;
  }
  return `${base} h-8 w-8 border-slate-900/12 text-slate-700 hover:border-amber-600/50 hover:text-amber-700 sm:h-9 sm:w-9 dark:border-white/12 dark:text-slate-300 dark:hover:border-amber-400/50 dark:hover:text-amber-300`;
}

function getLangButtonClass(variant: HeaderControlVariant): string {
  const base =
    'inline-flex items-center justify-center rounded-md border font-mono font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500';
  if (variant === 'title') {
    return `${base} h-9 border-slate-900/12 bg-white/70 px-3 text-xs text-slate-800 hover:border-amber-600/60 hover:text-amber-700 dark:border-white/15 dark:bg-[#091426]/70 dark:text-slate-200 dark:hover:border-amber-400/60 dark:hover:text-amber-300`;
  }
  return `${base} h-8 border-slate-900/12 px-2 text-[11px] text-slate-800 hover:border-amber-600/50 hover:text-amber-700 sm:h-9 sm:px-2.5 sm:text-xs dark:border-white/12 dark:text-slate-200 dark:hover:border-amber-400/50 dark:hover:text-amber-300`;
}

interface MuteButtonProps {
  language: Language;
  muted: boolean;
  variant: HeaderControlVariant;
  onToggle: () => void;
}

export const MuteButton: React.FC<MuteButtonProps> = ({ language, muted, variant, onToggle }) => {
  const msg = getMessages(language).common;
  const iconClass = variant === 'title' ? 'h-4 w-4' : 'h-3.5 w-3.5 sm:h-4 sm:w-4';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={muted ? msg.unmute : msg.mute}
      className={getIconButtonClass(variant)}
    >
      {muted ? <VolumeX className={iconClass} /> : <Volume2 className={iconClass} />}
    </button>
  );
};

interface ThemeToggleButtonProps {
  language: Language;
  theme: ThemeMode;
  variant: HeaderControlVariant;
  onToggle: () => void;
}

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({
  language,
  theme,
  variant,
  onToggle,
}) => {
  const msg = getMessages(language).common;
  const iconClass = variant === 'title' ? 'h-4 w-4' : 'h-3.5 w-3.5 sm:h-4 sm:w-4';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={theme === 'dark' ? msg.toLightMode : msg.toDarkMode}
      className={getIconButtonClass(variant)}
    >
      {theme === 'dark' ? <Sun className={iconClass} /> : <Moon className={iconClass} />}
    </button>
  );
};

interface LanguageToggleButtonProps {
  language: Language;
  variant: HeaderControlVariant;
  onToggle: () => void;
}

export const LanguageToggleButton: React.FC<LanguageToggleButtonProps> = ({
  language,
  variant,
  onToggle,
}) => {
  const msg = getMessages(language).common;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={msg.switchLanguage}
      className={getLangButtonClass(variant)}
    >
      {language.toUpperCase()}
    </button>
  );
};
