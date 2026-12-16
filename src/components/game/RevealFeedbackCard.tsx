import React from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, XCircle } from 'lucide-react';
import { OPTION_LETTERS, formatPoints } from '../../game/engine';
import type { Language, QuestionItem } from '../../game/types';
import { getMessages } from '../../i18n/messages';
import { RichText } from '../RichText';

interface RevealFeedbackCardProps {
  question: QuestionItem;
  step: number;
  rungPoints: number;
  isCorrect: boolean;
  language: Language;
  onNextQuestion: () => void;
}

export const RevealFeedbackCard: React.FC<RevealFeedbackCardProps> = ({
  question,
  step,
  rungPoints,
  isCorrect,
  language,
  onNextQuestion,
}) => {
  const msg = getMessages(language).game;

  return (
    <div
      className={`rounded-md border p-5 sm:p-6 ${
        isCorrect
          ? 'border-emerald-500/40 bg-emerald-50/90 dark:border-emerald-400/35 dark:bg-emerald-950/30'
          : 'border-red-500/40 bg-red-50/90 dark:border-red-400/35 dark:bg-red-950/30'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-display text-lg font-bold">
          {isCorrect ? (
            <>
              <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
              <span className="text-emerald-900 dark:text-emerald-200">
                {msg.correctBanner(formatPoints(rungPoints))}
              </span>
            </>
          ) : (
            <>
              <XCircle className="h-5 w-5 text-red-700 dark:text-red-300" aria-hidden="true" />
              <span className="text-red-900 dark:text-red-200">
                {msg.incorrectBanner(OPTION_LETTERS[question.correctIndex])}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onNextQuestion}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-amber-500 px-4 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap"
        >
          <span>{isCorrect && step < 10 ? msg.nextQuestion : msg.viewSummary}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        <RichText text={question.explanation[language]} />
      </p>

      {question.codeSnippet && (
        <pre className="mt-3 overflow-x-auto rounded-md border border-slate-900/12 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100 sm:text-[13px] dark:border-white/10">
          <code>{question.codeSnippet}</code>
        </pre>
      )}

      <div className="mt-3 flex items-center gap-2 text-xs">
        {question.sourceUrl ? (
          <a
            href={question.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-slate-700 underline underline-offset-4 transition-colors hover:text-amber-700 dark:text-slate-300 dark:hover:text-amber-300"
          >
            <span>{question.sourceLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="font-medium text-slate-600 dark:text-slate-400">{question.sourceLabel}</span>
        )}
      </div>
    </div>
  );
};
