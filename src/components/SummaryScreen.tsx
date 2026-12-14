import React from 'react';
import { Award, RotateCcw, SlidersHorizontal, Trophy } from 'lucide-react';
import { BADGES, TOPICS } from '../game/questions';
import { formatPoints } from '../game/engine';
import type { Language, RunSummary } from '../game/types';

interface SummaryScreenProps {
  summary: RunSummary;
  bestScore: number;
  language: Language;
  onPlayAgain: () => void;
  onChangeTopic: () => void;
}

export const SummaryScreen: React.FC<SummaryScreenProps> = ({
  summary,
  bestScore,
  language,
  onPlayAgain,
  onChangeTopic,
}) => {
  const topicMeta = TOPICS.find((t) => t.id === summary.topic);
  const displayTopic = summary.topicLabel || topicMeta?.label || summary.topic;
  const newBadges = BADGES.filter((b) => summary.newlyUnlockedBadges.includes(b.id));
  const headline = summary.completedRun
    ? language === 'en'
      ? 'Full Ladder Cleared.'
      : 'Escalera Completa.'
    : language === 'en'
      ? 'Round Complete.'
      : 'Partida Finalizada.';

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="bevel-panel w-full bg-slate-900/16 p-px shadow-sm dark:bg-amber-400/32 dark:shadow-2xl dark:shadow-black/40">
        <div className="bevel-panel-inner w-full bg-white/96 p-7 sm:p-10 dark:bg-[#091426]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-900/10 pb-6 dark:border-white/10">
          <div>
            <p className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
              {displayTopic} · {summary.playerName}
            </p>
            <h1 className="font-display mt-1.5 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-slate-50">
              {headline}
            </h1>
          </div>
          <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
            <Trophy className="h-6 w-6" aria-hidden="true" />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatTile
            label={language === 'en' ? 'Final score' : 'Puntaje final'}
            value={`${formatPoints(summary.score)}`}
            accent
          />
          <StatTile
            label={language === 'en' ? 'Guaranteed' : 'Asegurado'}
            value={`${formatPoints(summary.guaranteedScore)}`}
          />
          <StatTile
            label={language === 'en' ? 'Correct' : 'Aciertos'}
            value={`${summary.correctCount}/${summary.totalQuestions}`}
          />
          <StatTile
            label={language === 'en' ? 'Best record' : 'Récord'}
            value={`${formatPoints(bestScore)}`}
          />
        </div>

        {newBadges.length > 0 && (
          <div className="mt-6 border-t border-slate-900/10 pt-5 dark:border-white/10">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Award className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>{language === 'en' ? 'Badges unlocked this run' : 'Logros desbloqueados'}</span>
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {newBadges.map((badge) => (
                <div
                  key={badge.id}
                  className="rounded-md border border-amber-600/25 bg-amber-50/70 px-3.5 py-2.5 dark:border-amber-400/25 dark:bg-amber-400/10"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-amber-200">
                    {badge.title[language]}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    {badge.description[language]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-amber-500 px-6 font-display text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{language === 'en' ? 'Play again' : 'Jugar de nuevo'}</span>
          </button>

          <button
            type="button"
            onClick={onChangeTopic}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-slate-900/18 px-5 text-sm font-semibold text-slate-800 transition-colors hover:border-amber-600 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/18 dark:text-slate-200 dark:hover:border-amber-400 dark:hover:text-amber-300 whitespace-nowrap"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>{language === 'en' ? 'Change track' : 'Cambiar tema'}</span>
          </button>
        </div>
        </div>
      </div>
    </main>
  );
};

interface StatTileProps {
  label: string;
  value: string;
  accent?: boolean;
}

const StatTile: React.FC<StatTileProps> = ({ label, value, accent = false }) => (
  <div className="rounded-md border border-slate-900/10 bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-white/5">
    <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    <p
      className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
        accent ? 'text-amber-700 dark:text-amber-300' : 'text-slate-950 dark:text-slate-50'
      }`}
    >
      {value}
    </p>
  </div>
);
