import React from 'react';
import { AlertCircle, ArrowLeft, RotateCcw } from 'lucide-react';
import type { Language } from '../../game/types';
import { getMessages, isPolicyErrorCode } from '../../i18n/messages';

interface GenerationErrorCardProps {
  topicLabel: string;
  loadError: string;
  loadErrorCode: string | null;
  canRetry: boolean;
  language: Language;
  onRetry?: () => void;
  onBackToSetup?: () => void;
}

export const GenerationErrorCard: React.FC<GenerationErrorCardProps> = ({
  topicLabel,
  loadError,
  loadErrorCode,
  canRetry,
  language,
  onRetry,
  onBackToSetup,
}) => {
  const msg = getMessages(language).game;
  const isPolicyError = isPolicyErrorCode(loadErrorCode);
  const title =
    loadErrorCode === 'UNSAFE_TOPIC'
      ? msg.errorUnsafeTitle
      : isPolicyError
        ? msg.errorInvalidTitle
        : msg.errorDefaultTitle(topicLabel);

  return (
    <div
      role="alert"
      data-testid="generation-error"
      data-error-code={loadErrorCode ?? undefined}
      className="bevel-panel bg-red-600/35 p-px dark:bg-red-400/40"
    >
      <div className="bevel-panel-inner space-y-5 bg-white/96 p-6 sm:p-8 dark:bg-[#091426]">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold text-slate-950 dark:text-slate-50">{title}</h1>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{loadError}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {canRetry && !isPolicyError && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-amber-500 px-4 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{msg.retry}</span>
            </button>
          )}
          {onBackToSetup && (
            <button
              type="button"
              onClick={onBackToSetup}
              className={
                canRetry && !isPolicyError
                  ? 'inline-flex h-10 items-center gap-2 rounded-md border border-slate-900/18 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:border-amber-600/60 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/18 dark:bg-[#0d1c35] dark:text-slate-200 dark:hover:border-amber-400/60'
                  : 'inline-flex h-10 items-center gap-2 rounded-md bg-amber-500 px-4 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400'
              }
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{isPolicyError ? msg.chooseAnotherTopic : msg.backToSetup}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
