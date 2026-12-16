import { useEffect } from 'react';
import type { AnswerPhase, GamePhase } from '../game/types';

interface UseGameKeyboardOptions {
  phase: GamePhase;
  answerPhase: AnswerPhase;
  isBlocked: boolean;
  onStart: () => void;
  onSelectOption: (index: number) => void;
  onNextQuestion: () => void;
}

const OPTION_KEYS: Record<string, number> = {
  A: 0,
  '1': 0,
  B: 1,
  '2': 1,
  C: 2,
  '3': 2,
  D: 3,
  '4': 3,
};

/**
 * Registers global keyboard shortcuts for starting the game, locking in A-D/1-4
 * answers, and advancing after reveal while ignoring active form inputs.
 */
export function useGameKeyboard({
  phase,
  answerPhase,
  isBlocked,
  onStart,
  onSelectOption,
  onNextQuestion,
}: UseGameKeyboardOptions): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (inInput) return;

      if (phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onStart();
        return;
      }

      if (phase !== 'playing' || isBlocked) return;

      if (answerPhase === 'idle') {
        const idx = OPTION_KEYS[e.key.toUpperCase()];
        if (idx !== undefined) {
          onSelectOption(idx);
        }
      } else if (answerPhase === 'revealed' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onNextQuestion();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answerPhase, isBlocked, onNextQuestion, onSelectOption, onStart, phase]);
}
