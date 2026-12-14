import React from 'react';
import { Check, Shield } from 'lucide-react';
import { PRIZE_LADDER } from '../game/engine';
import type { Language } from '../game/types';

interface PrizeLadderProps {
  currentStep: number; // 1..10 during play, 0 in preview mode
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
  const reversed = [...PRIZE_LADDER].reverse();

  return (
    <div
      className="bevel-panel bg-slate-900/15 p-px dark:bg-amber-400/28"
      aria-label={language === 'en' ? 'Prize ladder' : 'Escalera de premios'}
    >
      <div className="bevel-panel-inner bg-white/95 p-4 dark:bg-[#091426]">
      <div className="mb-3 flex items-baseline justify-between border-b border-slate-900/10 pb-2.5 dark:border-white/10">
        <h2 className="font-display text-sm font-semibold tracking-wide text-slate-900 dark:text-slate-100">
          {preview
            ? language === 'en'
              ? '10-Round Prize Ladder'
              : 'Escalera de 10 Rondas'
            : language === 'en'
              ? 'Prize Ladder'
              : 'Escalera'}
        </h2>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {preview
            ? language === 'en'
              ? '3 checkpoints'
              : '3 seguros'
            : `${clearedSteps}/10`}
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
                <span className="text-[11px] opacity-70">pts</span>
              </span>
            </li>
          );
        })}
      </ol>

      <p className="mt-3 border-t border-slate-900/10 pt-2.5 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
        {language === 'en'
          ? 'Q4 (1,000) and Q7 (10,000) lock in guaranteed points.'
          : 'Q4 (1,000) y Q7 (10,000) aseguran puntos garantizados.'}
      </p>
      </div>
    </div>
  );
};
