import React from 'react';
import { ArrowRight, Headphones, Moon, Plus, Square, Sun, Volume2, VolumeX } from 'lucide-react';
import { CATEGORIES, TOPICS } from '../game/questions';
import type { CategoryId, Language, ThemeMode, TopicId } from '../game/types';
import { BrandMark } from './BrandMark';
import { PrizeLadder } from './PrizeLadder';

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
  const visibleTopics = TOPICS.filter((topic) => topic.categoryId === selectedCategory);
  const placeholderByCategory: Record<CategoryId, string> = {
    languages: language === 'en' ? 'e.g. C#, Go, Rust' : 'ej. C#, Go, Rust',
    frameworks: language === 'en' ? 'e.g. Angular, Next.js, Django' : 'ej. Angular, Next.js, Django',
    databases: language === 'en' ? 'e.g. MongoDB, Cassandra, DynamoDB' : 'ej. MongoDB, Cassandra, DynamoDB',
    ai: language === 'en' ? 'e.g. LangChain, Fine-tuning, Agents' : 'ej. LangChain, Fine-tuning, Agentes',
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart();
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Compact minimal header bar */}
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <BrandMark className="h-9 w-9 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            Interview Millionaire
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="intro-audio-toggle"
            onClick={onToggleIntro}
            disabled={muted}
            aria-pressed={isPlayingIntro}
            aria-label={
              isPlayingIntro
                ? language === 'en'
                  ? 'Stop intro audio'
                  : 'Detener intro'
                : language === 'en'
                  ? 'Play intro audio'
                  : 'Escuchar intro'
            }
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
              {isPlayingIntro
                ? language === 'en'
                  ? 'Stop intro'
                  : 'Detener intro'
                : language === 'en'
                  ? 'Play intro'
                  : 'Escuchar intro'}
            </span>
            {isPlayingIntro && <Square className="h-2.5 w-2.5 shrink-0 fill-current sm:hidden" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? (language === 'en' ? 'Unmute sound effects' : 'Activar sonido') : (language === 'en' ? 'Mute sound effects' : 'Silenciar sonido')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-900/12 bg-white/70 text-slate-700 transition-colors hover:border-amber-600/60 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/15 dark:bg-[#091426]/70 dark:text-slate-300 dark:hover:border-amber-400/60 dark:hover:text-amber-300"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? (language === 'en' ? 'Switch to light mode' : 'Cambiar a modo claro') : (language === 'en' ? 'Switch to dark mode' : 'Cambiar a modo oscuro')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-900/12 bg-white/70 text-slate-700 transition-colors hover:border-amber-600/60 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/15 dark:bg-[#091426]/70 dark:text-slate-300 dark:hover:border-amber-400/60 dark:hover:text-amber-300"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={language === 'en' ? 'Switch language to Spanish' : 'Cambiar idioma a inglés'}
            className="inline-flex h-9 items-center justify-center rounded-md border border-slate-900/12 bg-white/70 px-3 font-mono text-xs font-semibold text-slate-800 transition-colors hover:border-amber-600/60 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/15 dark:bg-[#091426]/70 dark:text-slate-200 dark:hover:border-amber-400/60 dark:hover:text-amber-300"
          >
            {language.toUpperCase()}
          </button>
        </div>
      </header>

      {/* Main broadcast stage split */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
        <div className="grid w-full grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Hero + Setup Controls */}
          <div className="lg:col-span-8">
            <h1 className="font-display max-w-2xl text-4xl font-bold leading-[1.06] tracking-tight text-slate-950 [text-wrap:balance] sm:text-5xl lg:text-[3.5rem] dark:text-slate-50">
              {language === 'en'
                ? 'Every round raises the stakes.'
                : 'Cada ronda sube la apuesta.'}
            </h1>

            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {language === 'en'
                ? 'Test real engineering concepts with formatted code snippets, three classic lifelines, and documented explanations.'
                : 'Practica conceptos reales de ingeniería con código formateado, tres comodines clásicos y explicaciones con fuentes.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {/* Player name */}
              <div className="max-w-sm">
                <label
                  htmlFor="player-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  {language === 'en' ? 'Contestant name' : 'Nombre del participante'}
                </label>
                <input
                  id="player-name"
                  type="text"
                  maxLength={24}
                  value={playerName}
                  onChange={(e) => onNameChange(e.target.value)}
                  placeholder={language === 'en' ? 'Enter your name' : 'Escribe tu nombre'}
                  className="h-11 w-full rounded-md border border-slate-900/18 bg-white px-3.5 text-sm font-medium text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-500/25 dark:border-white/18 dark:bg-[#091426]/90 dark:text-slate-50 dark:focus:border-amber-400 dark:focus:ring-amber-400/25"
                />
              </div>

              {/* Step 1: Category selector tabs */}
              <div>
                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  {language === 'en' ? 'Category' : 'Categoría'}
                </p>
                <div
                  role="tablist"
                  aria-label={language === 'en' ? 'Interview category' : 'Categoría de entrevista'}
                  className="flex flex-wrap gap-2"
                >
                  {CATEGORIES.map((category) => {
                    const active = !isCustomCategory && selectedCategory === category.id;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onCategoryChange(category.id)}
                        className={`inline-flex h-10 items-center rounded-md border px-3.5 text-xs font-semibold transition-all sm:text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                          active
                            ? 'border-amber-600 bg-amber-500 text-slate-950 dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                            : 'border-slate-900/14 bg-white/80 text-slate-700 hover:border-amber-600/50 hover:text-slate-950 dark:border-white/14 dark:bg-[#091426]/85 dark:text-slate-300 dark:hover:border-amber-400/50 dark:hover:text-slate-100'
                        }`}
                      >
                        {category.label[language]}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isCustomCategory}
                    onClick={onSelectCustomCategory}
                    className={`inline-flex h-10 items-center gap-1.5 rounded-md border px-3.5 text-xs font-semibold transition-all sm:text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                      isCustomCategory
                        ? 'border-amber-600 bg-amber-500 text-slate-950 dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                        : 'border-dashed border-amber-700/45 bg-white/80 text-amber-800 hover:border-amber-600 hover:text-slate-950 dark:border-amber-400/40 dark:bg-[#091426]/85 dark:text-amber-300 dark:hover:border-amber-400 dark:hover:text-amber-200'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{language === 'en' ? 'Other category' : 'Otra categoría'}</span>
                  </button>
                </div>
              </div>

              {/* Step 2: Filtered Topic Cards OR Custom Category + Topic Fields */}
              {isCustomCategory ? (
                <div className="space-y-4">
                  <div className="bevel-option-mobile bg-amber-600/35 p-px dark:bg-amber-400/30">
                    <div className="bevel-option-mobile-inner grid grid-cols-1 gap-4 bg-white/95 p-4 sm:grid-cols-2 sm:p-5 dark:bg-[#091426]/95">
                      <div>
                        <label
                          htmlFor="custom-category-input"
                          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                        >
                          {language === 'en'
                            ? 'Category name (optional)'
                            : 'Nombre de la categoría (opcional)'}
                        </label>
                        <input
                          id="custom-category-input"
                          type="text"
                          maxLength={60}
                          autoFocus
                          value={customCategoryInput}
                          onChange={(e) => onCustomCategoryChange(e.target.value)}
                          placeholder={
                            language === 'en'
                              ? 'e.g. Cloud Computing, Mechanics, Cooking'
                              : 'ej. Cloud Computing, Mecánica, Cocina'
                          }
                          className="h-11 w-full rounded-md border border-slate-900/18 bg-white px-3.5 text-sm font-medium text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-500/25 dark:border-white/18 dark:bg-[#0d1c35] dark:text-slate-50 dark:focus:border-amber-400 dark:focus:ring-amber-400/25"
                        />
                        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                          {language === 'en'
                            ? 'Leave blank to use "General".'
                            : 'Si lo dejas vacío se usará "General".'}
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="custom-topic-input"
                          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                        >
                          {language === 'en' ? 'Topic name' : 'Nombre del tema'}
                        </label>
                        <input
                          id="custom-topic-input"
                          type="text"
                          maxLength={60}
                          value={customTopicInput}
                          onChange={(e) => onCustomTopicChange(e.target.value)}
                          placeholder={
                            language === 'en'
                              ? 'e.g. Kubernetes, Engines, Baking'
                              : 'ej. Kubernetes, Motores, Repostería'
                          }
                          aria-invalid={Boolean(customTopicError)}
                          aria-describedby={customTopicError ? 'custom-topic-error' : undefined}
                          className={`h-11 w-full rounded-md border bg-white px-3.5 text-sm font-medium text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:ring-2 dark:bg-[#0d1c35] dark:text-slate-50 ${
                            customTopicError
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/25'
                              : 'border-amber-600/50 focus:border-amber-600 focus:ring-amber-500/25 dark:border-amber-400/50 dark:focus:border-amber-400 dark:focus:ring-amber-400/25'
                          }`}
                        />
                        {customTopicError && (
                          <p
                            id="custom-topic-error"
                            role="alert"
                            className="mt-1.5 text-xs font-medium text-red-700 dark:text-red-300"
                          >
                            {customTopicError}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-4 pt-1 sm:flex-row sm:items-center">
                    <button
                      type="submit"
                      data-start="true"
                      className="inline-flex h-12 shrink-0 items-center justify-center gap-2.5 rounded-md bg-amber-500 px-6 font-display text-base font-bold text-slate-950 shadow-lg shadow-amber-900/15 transition-all hover:bg-amber-400 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap"
                    >
                      <span>
                        {language === 'en'
                          ? 'Generate & start game'
                          : 'Generar e iniciar partida'}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {bestScore > 0 && (
                      <span className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                        {language === 'en' ? 'Best score:' : 'Mejor puntaje:'}{' '}
                        <strong className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                          {bestScore.toLocaleString('en-US')} pts
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
              ) : (
              <>
              <div>
                <p className="mb-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                  {language === 'en' ? 'Topic' : 'Tema'}
                </p>
                <div
                  role="radiogroup"
                  aria-label={language === 'en' ? 'Interview topic' : 'Tema de entrevista'}
                  className={`grid grid-cols-1 gap-3 ${
                    visibleTopics.length === 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                  }`}
                >
                  {visibleTopics.map((topic) => {
                    const active = !isCustomTopic && selectedTopic === topic.id;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onTopicChange(topic.id)}
                        className={`bevel-option-mobile group p-px text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                          active
                            ? 'bg-amber-600 dark:bg-amber-400'
                            : 'bg-slate-900/15 hover:bg-amber-600/55 dark:bg-white/15 dark:hover:bg-amber-400/55'
                        }`}
                      >
                        <span
                          className={`bevel-option-mobile-inner flex min-h-[82px] items-start gap-3 p-3.5 transition-colors ${
                            active
                              ? 'bg-amber-50 text-slate-950 dark:bg-[#191914] dark:text-slate-50'
                              : 'bg-white/95 text-slate-800 dark:bg-[#091426] dark:text-slate-200'
                          }`}
                        >
                          <span
                            className={`mt-0.5 inline-flex h-9 w-11 shrink-0 items-center justify-center rounded-sm font-mono text-[11px] font-semibold tracking-wider ${
                              active
                                ? 'bg-amber-500 text-slate-950 dark:bg-amber-400 dark:text-slate-950'
                                : 'bg-slate-900/8 text-slate-700 dark:bg-white/10 dark:text-slate-300'
                            }`}
                          >
                            {topic.glyph}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-display text-sm font-semibold leading-snug sm:text-[0.95rem]">
                              {topic.label}
                            </span>
                            <span className="mt-0.5 block text-xs leading-snug text-slate-600 dark:text-slate-400">
                              {topic.shortDesc[language]}
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}

                  {/* Propose custom topic card */}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isCustomTopic}
                    onClick={onSelectCustomMode}
                    className={`bevel-option-mobile group p-px text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                      isCustomTopic
                        ? 'bg-amber-600 dark:bg-amber-400'
                        : 'bg-amber-700/35 hover:bg-amber-600/75 dark:bg-amber-400/30 dark:hover:bg-amber-400/70'
                    }`}
                  >
                    <span
                      className={`bevel-option-mobile-inner flex min-h-[82px] items-start gap-3 p-3.5 transition-colors ${
                        isCustomTopic
                          ? 'bg-amber-50 text-slate-950 dark:bg-[#191914] dark:text-slate-50'
                          : 'bg-white/95 text-slate-800 dark:bg-[#091426] dark:text-slate-200'
                      }`}
                    >
                      <span
                        className={`mt-0.5 inline-flex h-9 w-11 shrink-0 items-center justify-center rounded-sm ${
                          isCustomTopic
                            ? 'bg-amber-500 text-slate-950 dark:bg-amber-400 dark:text-slate-950'
                            : 'bg-amber-600/12 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300'
                        }`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-display text-sm font-semibold leading-snug sm:text-[0.95rem]">
                          {language === 'en' ? 'Propose a topic' : 'Proponer tema'}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-slate-600 dark:text-slate-400">
                          {language === 'en'
                            ? 'Generate 10 fresh questions on demand'
                            : 'Genera 10 preguntas a medida'}
                        </span>
                      </span>
                    </span>
                  </button>
                </div>
              </div>

              {/* Inline custom topic input (when active) + Primary CTA */}
              {isCustomTopic ? (
                <div className="space-y-3 pt-1">
                  <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
                    <div className="min-w-0 flex-1 max-w-md">
                      <label
                        htmlFor="custom-topic-input"
                        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        {language === 'en'
                          ? 'Custom topic name'
                          : 'Nombre del tema personalizado'}
                      </label>
                      <input
                        id="custom-topic-input"
                        type="text"
                        maxLength={60}
                        autoFocus
                        value={customTopicInput}
                        onChange={(e) => onCustomTopicChange(e.target.value)}
                        placeholder={placeholderByCategory[selectedCategory]}
                        aria-invalid={Boolean(customTopicError)}
                        aria-describedby={customTopicError ? 'custom-topic-error' : undefined}
                        className={`h-12 w-full rounded-md border bg-white px-3.5 text-sm font-medium text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:ring-2 dark:bg-[#091426]/95 dark:text-slate-50 ${
                          customTopicError
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/25'
                            : 'border-amber-600/50 focus:border-amber-600 focus:ring-amber-500/25 dark:border-amber-400/50 dark:focus:border-amber-400 dark:focus:ring-amber-400/25'
                        }`}
                      />
                    </div>
                    <button
                      type="submit"
                      data-start="true"
                      className="inline-flex h-12 shrink-0 items-center justify-center gap-2.5 rounded-md bg-amber-500 px-6 font-display text-base font-bold text-slate-950 shadow-lg shadow-amber-900/15 transition-all hover:bg-amber-400 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap"
                    >
                      <span>
                        {language === 'en'
                          ? 'Generate & start game'
                          : 'Generar e iniciar partida'}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  {customTopicError && (
                    <p id="custom-topic-error" role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">
                      {customTopicError}
                    </p>
                  )}
                  {bestScore > 0 && (
                    <span className="inline-block text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                      {language === 'en' ? 'Best score:' : 'Mejor puntaje:'}{' '}
                      <strong className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                        {bestScore.toLocaleString('en-US')} pts
                      </strong>
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-start gap-4 pt-1 sm:flex-row sm:items-center">
                  <button
                    type="submit"
                    data-start="true"
                    className="inline-flex h-12 items-center justify-center gap-2.5 rounded-md bg-amber-500 px-6 font-display text-base font-bold text-slate-950 shadow-lg shadow-amber-900/15 transition-all hover:bg-amber-400 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap"
                  >
                    <span>
                      {language === 'en'
                        ? 'Start 10-question game'
                        : 'Iniciar partida de 10 preguntas'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {bestScore > 0 && (
                    <span className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                      {language === 'en' ? 'Best score:' : 'Mejor puntaje:'}{' '}
                      <strong className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                        {bestScore.toLocaleString('en-US')} pts
                      </strong>
                    </span>
                  )}
                </div>
              )}
              </>
              )}

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'en'
                  ? 'Enter to start · A–D or 1–4 to lock in an answer · 50:50, Hint, and Audience available once per run.'
                  : 'Enter para iniciar · A–D o 1–4 para responder · 50:50, Pista y Público disponibles una vez por partida.'}
              </p>
            </form>
          </div>

          {/* Right Stage Preview: Iconic 10-rung Prize Ladder */}
          <aside className="lg:col-span-4">
            <PrizeLadder currentStep={0} language={language} preview />
          </aside>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-7xl border-t border-slate-900/8 px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8 dark:border-white/8 dark:text-slate-400">
        {language === 'en'
          ? (
            <>
              Interview Millionaire · Technical practice studio by{' '}
              <a className="underline underline-offset-2 hover:text-slate-700 dark:hover:text-slate-200" href="https://norkadev.github.io/norkadev/">
                norkadev
              </a>
            </>
          )
          : (
            <>
              Interview Millionaire · Estudio de práctica técnica por{' '}
              <a className="underline underline-offset-2 hover:text-slate-700 dark:hover:text-slate-200" href="https://norkadev.github.io/norkadev/">
                norkadev
              </a>
            </>
          )}
      </footer>
    </div>
  );
};
