import React, { useEffect, useState } from 'react';
import { OPTION_LETTERS } from '../game/engine';
import type { Language } from '../game/types';
import { getMessages } from '../i18n/messages';

interface QuestionSkeletonProps {
  categoryLabel: string;
  topicLabel: string;
  language: Language;
  onCancel?: () => void;
}

/**
 * 1:1 beveled skeleton matching the active Question panel and 2x2 Answer Grid
 * while a live question deck is being generated.
 */
export const QuestionSkeleton: React.FC<QuestionSkeletonProps> = ({
  categoryLabel,
  topicLabel,
  language,
  onCancel,
}) => {
  const [msgIndex, setMsgIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const msg = getMessages(language).skeleton;

  useEffect(() => {
    const msgTimer = window.setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % msg.messages.length);
    }, 2200);
    const clockTimer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => {
      window.clearInterval(msgTimer);
      window.clearInterval(clockTimer);
    };
  }, [msg.messages.length]);

  const statusText = msg.messages[msgIndex % msg.messages.length];

  return (
    <div
      className="space-y-5"
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid="question-skeleton"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="hidden sm:inline">{categoryLabel}</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">{topicLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
            {statusText}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {elapsedSec}s
          </span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-xs font-semibold text-slate-600 underline underline-offset-4 transition-colors hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-slate-300 dark:hover:text-amber-300"
            >
              {msg.cancel}
            </button>
          )}
        </div>
      </div>

      <div className="bevel-panel bg-slate-900/14 p-px dark:bg-amber-400/24">
        <div className="bevel-panel-inner bg-white/95 p-6 sm:p-8 dark:bg-[#091426]">
          <div className="animate-pulse space-y-3">
            <div className="h-6 w-11/12 rounded bg-slate-900/10 sm:h-7 dark:bg-white/10" />
            <div className="h-6 w-2/3 rounded bg-slate-900/10 sm:h-7 dark:bg-white/10" />
          </div>
          <p className="mt-5 font-mono text-xs text-slate-500 dark:text-slate-400">
            {elapsedSec >= 10 ? msg.stillGenerating(topicLabel) : msg.preparing(topicLabel)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2" aria-hidden="true">
        {OPTION_LETTERS.map((letter) => (
          <div
            key={letter}
            className="bevel-option-mobile md:bevel-option bg-slate-900/12 p-px dark:bg-white/14"
          >
            <div className="bevel-option-mobile-inner md:bevel-option-inner flex min-h-[72px] items-center gap-3.5 bg-white/90 px-4 py-3.5 dark:bg-[#0d1c35]">
              <span className="ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-slate-900/8 font-mono text-xs font-semibold text-amber-800/50 dark:bg-white/10 dark:text-amber-300/50">
                {letter}
              </span>
              <div className="flex-1 animate-pulse space-y-2">
                <div className="h-3.5 w-4/5 rounded bg-slate-900/10 dark:bg-white/10" />
                <div className="h-3.5 w-1/2 rounded bg-slate-900/8 dark:bg-white/8" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
