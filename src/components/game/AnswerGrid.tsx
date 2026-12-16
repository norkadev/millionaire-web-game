import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { OPTION_LETTERS } from '../../game/engine';
import type { Language, QuestionItem } from '../../game/types';
import { getMessages } from '../../i18n/messages';
import { RichText } from '../RichText';

interface AnswerGridProps {
  question: QuestionItem;
  language: Language;
  eliminatedIndices: number[];
  selectedIndex: number | null;
  isLocked: boolean;
  isRevealed: boolean;
  controlsDisabled: boolean;
  onSelectOption: (index: number) => void;
}

export const AnswerGrid: React.FC<AnswerGridProps> = ({
  question,
  language,
  eliminatedIndices,
  selectedIndex,
  isLocked,
  isRevealed,
  controlsDisabled,
  onSelectOption,
}) => {
  const msg = getMessages(language).game;
  const eliminatedSet = new Set(eliminatedIndices);

  return (
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2" role="group" aria-label={msg.answerChoicesAria}>
      {question.options.map((opt, idx) => {
        const letter = OPTION_LETTERS[idx];
        const isEliminated = eliminatedSet.has(idx);
        const isSelected = selectedIndex === idx;
        const isRightOption = idx === question.correctIndex;

        let outerClasses =
          'bevel-option-mobile md:bevel-option group relative w-full p-px text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ';
        let innerClasses =
          'bevel-option-mobile-inner md:bevel-option-inner flex min-h-[72px] w-full items-center gap-3.5 px-4 py-3.5 transition-colors ';

        if (isEliminated) {
          outerClasses += 'cursor-not-allowed opacity-38 bg-slate-900/12 dark:bg-white/10';
          innerClasses += 'bg-slate-200/70 text-slate-400 dark:bg-[#081120] dark:text-slate-500';
        } else if (isRevealed && isRightOption) {
          outerClasses += 'bg-emerald-600 dark:bg-emerald-400';
          innerClasses += 'bg-emerald-50 text-emerald-950 dark:bg-[#0a261f] dark:text-emerald-50';
        } else if (isRevealed && isSelected && !isRightOption) {
          outerClasses += 'bg-red-600 dark:bg-red-400';
          innerClasses += 'bg-red-50 text-red-950 dark:bg-[#2a1219] dark:text-red-50';
        } else if (isLocked && isSelected) {
          outerClasses += 'scale-[1.01] bg-amber-600 dark:bg-amber-300';
          innerClasses += 'bg-amber-400 text-slate-950 dark:bg-amber-400 dark:text-slate-950';
        } else if (controlsDisabled) {
          outerClasses += 'cursor-default bg-slate-900/12 dark:bg-white/10';
          innerClasses += 'bg-white/75 text-slate-500 dark:bg-[#091426] dark:text-slate-400';
        } else {
          outerClasses +=
            'cursor-pointer bg-slate-900/18 hover:bg-amber-600 dark:bg-white/20 dark:hover:bg-amber-400';
          innerClasses +=
            'bg-white/95 text-slate-900 group-hover:bg-amber-50 dark:bg-[#0d1c35] dark:text-slate-100 dark:group-hover:bg-[#132747]';
        }

        const keyCapClasses =
          isLocked && isSelected
            ? 'bg-slate-950 text-amber-300'
            : isRevealed && isRightOption
              ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950'
              : isRevealed && isSelected && !isRightOption
                ? 'bg-red-600 text-white dark:bg-red-400 dark:text-slate-950'
                : 'bg-slate-900/8 text-amber-800 dark:bg-white/10 dark:text-amber-300';

        return (
          <button
            key={letter}
            type="button"
            disabled={controlsDisabled || isEliminated}
            onClick={() => onSelectOption(idx)}
            className={outerClasses}
            aria-label={`${letter}: ${opt[language].replace(/`/g, '')}`}
          >
            <span className={innerClasses}>
              <span
                className={`ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm font-mono text-xs font-semibold ${keyCapClasses}`}
              >
                {letter}
              </span>

              <span className="min-w-0 flex-1 text-sm font-medium leading-snug sm:text-[0.95rem]">
                <RichText
                  text={opt[language]}
                  codeClassName={`px-1 py-0.5 rounded font-mono text-[0.9em] ${
                    isLocked && isSelected
                      ? 'bg-slate-950/15 text-slate-950'
                      : 'bg-slate-900/8 text-amber-800 dark:bg-amber-300/12 dark:text-amber-300'
                  }`}
                />
              </span>

              {isRevealed && isRightOption && (
                <CheckCircle2
                  className="mr-1 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300"
                  aria-label={msg.correctAnswerAria}
                />
              )}
              {isRevealed && isSelected && !isRightOption && (
                <XCircle
                  className="mr-1 h-5 w-5 shrink-0 text-red-700 dark:text-red-300"
                  aria-label={msg.incorrectAnswerAria}
                />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};
