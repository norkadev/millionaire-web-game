import React from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { TOPICS } from '../../game/questions';
import type { CategoryId, Language, TopicId } from '../../game/types';
import { getMessages } from '../../i18n/messages';

interface BestScoreBadgeProps {
  bestScore: number;
  language: Language;
  className?: string;
}

const BestScoreBadge: React.FC<BestScoreBadgeProps> = ({ bestScore, language, className = '' }) => {
  if (bestScore <= 0) return null;
  const msg = getMessages(language);
  return (
    <span className={`text-sm text-slate-600 dark:text-slate-300 tabular-nums ${className}`}>
      {msg.title.bestScore}{' '}
      <strong className="font-mono font-semibold text-amber-700 dark:text-amber-300">
        {bestScore.toLocaleString('en-US')} {msg.common.pts}
      </strong>
    </span>
  );
};

interface TopicSelectorProps {
  selectedCategory: CategoryId;
  selectedTopic: TopicId;
  isCustomCategory: boolean;
  customCategoryInput: string;
  isCustomTopic: boolean;
  customTopicInput: string;
  customTopicError: string | null;
  bestScore: number;
  language: Language;
  onCustomCategoryChange: (value: string) => void;
  onTopicChange: (topic: TopicId) => void;
  onSelectCustomMode: () => void;
  onCustomTopicChange: (value: string) => void;
}

export const TopicSelector: React.FC<TopicSelectorProps> = ({
  selectedCategory,
  selectedTopic,
  isCustomCategory,
  customCategoryInput,
  isCustomTopic,
  customTopicInput,
  customTopicError,
  bestScore,
  language,
  onCustomCategoryChange,
  onTopicChange,
  onSelectCustomMode,
  onCustomTopicChange,
}) => {
  const msg = getMessages(language).title;
  const visibleTopics = TOPICS.filter((topic) => topic.categoryId === selectedCategory);

  if (isCustomCategory) {
    return (
      <div className="space-y-4">
        <div className="bevel-option-mobile bg-amber-600/35 p-px dark:bg-amber-400/30">
          <div className="bevel-option-mobile-inner grid grid-cols-1 gap-4 bg-white/95 p-4 sm:grid-cols-2 sm:p-5 dark:bg-[#091426]/95">
            <div>
              <label
                htmlFor="custom-category-input"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {msg.customCategoryLabel}
              </label>
              <input
                id="custom-category-input"
                type="text"
                maxLength={60}
                autoFocus
                value={customCategoryInput}
                onChange={(e) => onCustomCategoryChange(e.target.value)}
                placeholder={msg.customCategoryPlaceholder}
                className="h-11 w-full rounded-md border border-slate-900/18 bg-white px-3.5 text-sm font-medium text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-500/25 dark:border-white/18 dark:bg-[#0d1c35] dark:text-slate-50 dark:focus:border-amber-400 dark:focus:ring-amber-400/25"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {msg.customCategoryHelp}
              </p>
            </div>

            <div>
              <label
                htmlFor="custom-topic-input"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {msg.customTopicLabel}
              </label>
              <input
                id="custom-topic-input"
                type="text"
                maxLength={60}
                value={customTopicInput}
                onChange={(e) => onCustomTopicChange(e.target.value)}
                placeholder={msg.customTopicPlaceholder}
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
            <span>{msg.generateAndStart}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <BestScoreBadge bestScore={bestScore} language={language} />
        </div>
      </div>
    );
  }

  return (
    <>
      <div>
        <p className="mb-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
          {msg.topicLabel}
        </p>
        <div
          role="radiogroup"
          aria-label={msg.topicGroupAria}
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
                  {msg.proposeTopic}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-slate-600 dark:text-slate-400">
                  {msg.proposeTopicDesc}
                </span>
              </span>
            </span>
          </button>
        </div>
      </div>

      {isCustomTopic ? (
        <div className="space-y-3 pt-1">
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 max-w-md flex-1">
              <label
                htmlFor="custom-topic-input"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {msg.customTopicAltLabel}
              </label>
              <input
                id="custom-topic-input"
                type="text"
                maxLength={60}
                autoFocus
                value={customTopicInput}
                onChange={(e) => onCustomTopicChange(e.target.value)}
                placeholder={msg.categoryPlaceholders[selectedCategory]}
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
              <span>{msg.generateAndStart}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {customTopicError && (
            <p id="custom-topic-error" role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">
              {customTopicError}
            </p>
          )}
          <BestScoreBadge bestScore={bestScore} language={language} className="inline-block" />
        </div>
      ) : (
        <div className="flex flex-col items-start gap-4 pt-1 sm:flex-row sm:items-center">
          <button
            type="submit"
            data-start="true"
            className="inline-flex h-12 items-center justify-center gap-2.5 rounded-md bg-amber-500 px-6 font-display text-base font-bold text-slate-950 shadow-lg shadow-amber-900/15 transition-all hover:bg-amber-400 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap"
          >
            <span>{msg.startGame}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <BestScoreBadge bestScore={bestScore} language={language} />
        </div>
      )}
    </>
  );
};
