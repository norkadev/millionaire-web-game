import React from 'react';
import { Headphones, Square } from 'lucide-react';
import type { CategoryId, Language, ThemeMode, TopicId } from '../game/types';
import { getMessages } from '../i18n/messages';
import { BrandMark } from './BrandMark';
import { PrizeLadder } from './PrizeLadder';
import {
  LanguageToggleButton,
  MuteButton,
  ThemeToggleButton,
} from './shared/HeaderControls';
import { CategoryTabs } from './title/CategoryTabs';
import { TopicSelector } from './title/TopicSelector';

interface TitleScreenProps {
  playerName: string;
  selectedCategory: CategoryId;
  selectedTopic: TopicId;
  isCustomCategory: boolean;
  customCategoryInput: string;
  isCustomTopic: boolean;
  customTopicInput: string;
  customTopicError: string | null;
  bestScore: number;
  language: Language;
  theme: ThemeMode;
  muted: boolean;
  isPlayingIntro: boolean;
  onNameChange: (name: string) => void;
  onCategoryChange: (category: CategoryId) => void;
  onSelectCustomCategory: () => void;
  onCustomCategoryChange: (value: string) => void;
  onTopicChange: (topic: TopicId) => void;
  onSelectCustomMode: () => void;
  onCustomTopicChange: (value: string) => void;
  onStart: () => void;
  onToggleIntro: () => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  selectedCategory,
  selectedTopic,
  isCustomCategory,
  customCategoryInput,
  isCustomTopic,
  customTopicInput,
  customTopicError,
  bestScore,
  language,
  theme,
  muted,
  isPlayingIntro,
  onNameChange,
  onCategoryChange,
  onSelectCustomCategory,
  onCustomCategoryChange,
  onTopicChange,
  onSelectCustomMode,
  onCustomTopicChange,
  onStart,
  onToggleIntro,
  onToggleLanguage,
  onToggleTheme,
  onToggleMute,
}) => {
  const msg = getMessages(language);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <BrandMark className="h-9 w-9 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            {msg.common.brand}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="intro-audio-toggle"
            onClick={onToggleIntro}
            disabled={muted}
            aria-pressed={isPlayingIntro}
            aria-label={isPlayingIntro ? msg.title.stopIntroAria : msg.title.playIntroAria}
            className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap ${
              isPlayingIntro
                ? 'border-amber-500 bg-amber-500 text-slate-950 dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                : 'border-slate-900/12 bg-white/70 text-slate-700 hover:border-amber-600/60 hover:text-amber-700 dark:border-white/15 dark:bg-[#091426]/70 dark:text-slate-200 dark:hover:border-amber-400/60 dark:hover:text-amber-300'
            }`}
          >
            {isPlayingIntro ? (
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-slate-950/60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-slate-950" />
              </span>
            ) : (
              <Headphones className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {isPlayingIntro ? msg.title.stopIntro : msg.title.playIntro}
            </span>
            {isPlayingIntro && (
              <Square className="h-2.5 w-2.5 shrink-0 fill-current sm:hidden" aria-hidden="true" />
            )}
          </button>

          <MuteButton language={language} muted={muted} variant="title" onToggle={onToggleMute} />
          <ThemeToggleButton language={language} theme={theme} variant="title" onToggle={onToggleTheme} />
          <LanguageToggleButton language={language} variant="title" onToggle={onToggleLanguage} />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
        <div className="grid w-full grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-8">
            <h1 className="font-display max-w-2xl text-4xl font-bold leading-[1.06] tracking-tight text-slate-950 [text-wrap:balance] sm:text-5xl lg:text-[3.5rem] dark:text-slate-50">
              {msg.title.headline}
            </h1>

            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {msg.title.subtitle}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="max-w-sm">
                <label
                  htmlFor="player-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  {msg.title.playerNameLabel}
                </label>
                <input
                  id="player-name"
                  type="text"
                  maxLength={24}
                  value={playerName}
                  onChange={(e) => onNameChange(e.target.value)}
                  placeholder={msg.title.playerNamePlaceholder}
                  className="h-11 w-full rounded-md border border-slate-900/18 bg-white px-3.5 text-sm font-medium text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-500/25 dark:border-white/18 dark:bg-[#091426]/90 dark:text-slate-50 dark:focus:border-amber-400 dark:focus:ring-amber-400/25"
                />
              </div>

              <CategoryTabs
                selectedCategory={selectedCategory}
                isCustomCategory={isCustomCategory}
                language={language}
                onCategoryChange={onCategoryChange}
                onSelectCustomCategory={onSelectCustomCategory}
              />

              <TopicSelector
                selectedCategory={selectedCategory}
                selectedTopic={selectedTopic}
                isCustomCategory={isCustomCategory}
                customCategoryInput={customCategoryInput}
                isCustomTopic={isCustomTopic}
                customTopicInput={customTopicInput}
                customTopicError={customTopicError}
                bestScore={bestScore}
                language={language}
                onCustomCategoryChange={onCustomCategoryChange}
                onTopicChange={onTopicChange}
                onSelectCustomMode={onSelectCustomMode}
                onCustomTopicChange={onCustomTopicChange}
              />

              <p className="text-xs text-slate-500 dark:text-slate-400">{msg.title.shortcutsHint}</p>
            </form>
          </div>

          <aside className="lg:col-span-4">
            <PrizeLadder currentStep={0} language={language} preview />
          </aside>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-7xl border-t border-slate-900/8 px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8 dark:border-white/8 dark:text-slate-400">
        {msg.common.footerPrefix}
        <a
          className="underline underline-offset-2 hover:text-slate-700 dark:hover:text-slate-200"
          href="https://norkadev.github.io/norkadev/"
        >
          norkadev
        </a>
      </footer>
    </div>
  );
};
