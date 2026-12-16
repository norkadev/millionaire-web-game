import React from 'react';
import { Check, Shield } from 'lucide-react';
import { PRIZE_LADDER } from '../game/engine';
import type { Language } from '../game/types';
import { getMessages } from '../i18n/messages';

interface PrizeLadderProps {
  currentStep: number;
  clearedSteps?: number;
  language: Language;
  preview?: boolean;
}

export const PrizeLadder: React.FC<PrizeLadderProps> = ({
  currentStep,
  clearedSteps = 0,
  language,
  preview = false,
}) => {
  const msg = getMessages(language);
  const reversed = [...PRIZE_LADDER].reverse();

  return (
    <div
      className="bevel-panel bg-slate-900/15 p-px dark:bg-amber-400/28"
      aria-label={msg.ladder.ariaLabel}
    >
      <div className="bevel-panel-inner bg-white/95 p-4 dark:bg-[#091426]">
        <div className="mb-3 flex items-baseline justify-between border-b border-slate-900/10 pb-2.5 dark:border-white/10">
          <h2 className="font-display text-sm font-semibold tracking-wide text-slate-900 dark:text-slate-100">
            {preview ? msg.ladder.previewTitle : msg.ladder.activeTitle}
          </h2>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {preview ? msg.ladder.checkpoints : `${clearedSteps}/10`}
          </span>
        </div>

        <ol className="space-y-1">
          {reversed.map((rung) => {
            const isCurrent = !preview && rung.step === currentStep;
            const isCleared = !preview && rung.step <= clearedSteps;

            let rowClass =
              'flex items-center justify-between rounded-sm px-2.5 py-1.5 text-sm transition-colors tabular-nums ';
            if (isCurrent) {
              rowClass +=
                'bg-amber-500 font-semibold text-slate-950 shadow-sm dark:bg-amber-400 dark:text-slate-950';
            } else if (isCleared) {
              rowClass +=
                'bg-emerald-600/10 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300';
            } else if (rung.milestone) {
              rowClass +=
                'bg-slate-900/5 font-semibold text-amber-800 dark:bg-white/6 dark:text-amber-300';
            } else {
              rowClass += 'text-slate-600 dark:text-slate-300';
            }

            return (
              <li
                key={rung.step}
                className={rowClass}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span className="flex items-center gap-2 font-mono text-xs">
                  <span className="w-5 text-right opacity-75">{rung.step}</span>
                  {isCleared ? (
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : rung.milestone ? (
                    <Shield
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isCurrent ? 'text-slate-950' : 'text-amber-600 dark:text-amber-400'
                      }`}
                      aria-hidden="true"
                    />
                  ) : (
                    <span className="inline-block h-1 w-3 rounded-full bg-current opacity-20" aria-hidden="true" />
                  )}
                </span>

                <span className="flex items-center gap-1.5 font-mono text-xs sm:text-sm">
                  <span>{rung.label}</span>
                  <span className="text-[11px] opacity-70">{msg.common.pts}</span>
                </span>
              </li>
            );
          })}
        </ol>

        <p className="mt-3 border-t border-slate-900/10 pt-2.5 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
          {msg.ladder.footnote}
        </p>
      </div>
    </div>
  );
};
