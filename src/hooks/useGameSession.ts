import { useCallback, useEffect, useReducer, useRef } from 'react';
import {
  PRIZE_LADDER,
  computeAudiencePoll,
  computeEliminatedOptions,
  getRungPoints,
} from '../game/engine';
import type {
  AnswerPhase,
  AudiencePollResult,
  GamePhase,
  LifelineState,
  QuestionItem,
  RunSummary,
} from '../game/types';

export interface GameSessionState {
  phase: GamePhase;
  step: number;
  score: number;
  correctCount: number;
  streak: number;
  maxStreak: number;
  answerPhase: AnswerPhase;
  selectedIndex: number | null;
  eliminatedIndices: number[];
  lifelines: LifelineState;
  hintVisible: boolean;
  audiencePoll: AudiencePollResult | null;
  runSalt: string;
  summary: RunSummary | null;
}

type GameSessionAction =
  | { type: 'START_RUN'; runSalt: string }
  | { type: 'LOCK_ANSWER'; optionIndex: number }
  | { type: 'REVEAL_ANSWER'; isCorrect: boolean }
  | { type: 'NEXT_QUESTION' }
  | { type: 'USE_FIFTY_FIFTY'; eliminatedIndices: number[] }
  | { type: 'USE_HINT' }
  | { type: 'USE_AUDIENCE'; poll: AudiencePollResult }
  | { type: 'FINISH_RUN'; summary: RunSummary }
  | { type: 'LEAVE_GAME' };

const INITIAL_LIFELINES: LifelineState = {
  fiftyFifty: false,
  hint: false,
  audience: false,
};

export const INITIAL_SESSION_STATE: GameSessionState = {
  phase: 'title',
  step: 1,
  score: 0,
  correctCount: 0,
  streak: 0,
  maxStreak: 0,
  answerPhase: 'idle',
  selectedIndex: null,
  eliminatedIndices: [],
  lifelines: INITIAL_LIFELINES,
  hintVisible: false,
  audiencePoll: null,
  runSalt: 'initial',
  summary: null,
};

function resetRoundFields(state: GameSessionState): GameSessionState {
  return {
    ...state,
    answerPhase: 'idle',
    selectedIndex: null,
    eliminatedIndices: [],
    hintVisible: false,
    audiencePoll: null,
  };
}

export function gameSessionReducer(
  state: GameSessionState,
  action: GameSessionAction
): GameSessionState {
  switch (action.type) {
    case 'START_RUN':
      return {
        ...INITIAL_SESSION_STATE,
        phase: 'playing',
        runSalt: action.runSalt,
      };
    case 'LOCK_ANSWER':
      return {
        ...state,
        selectedIndex: action.optionIndex,
        answerPhase: 'locked',
      };
    case 'REVEAL_ANSWER': {
      if (!action.isCorrect) {
        return {
          ...state,
          answerPhase: 'revealed',
          streak: 0,
        };
      }
      const nextStreak = state.streak + 1;
      return {
        ...state,
        answerPhase: 'revealed',
        score: getRungPoints(state.step),
        correctCount: state.correctCount + 1,
        streak: nextStreak,
        maxStreak: Math.max(state.maxStreak, nextStreak),
      };
    }
    case 'NEXT_QUESTION':
      return {
        ...resetRoundFields(state),
        step: state.step + 1,
      };
    case 'USE_FIFTY_FIFTY':
      return {
        ...state,
        lifelines: { ...state.lifelines, fiftyFifty: true },
        eliminatedIndices: action.eliminatedIndices,
      };
    case 'USE_HINT':
      return {
        ...state,
        lifelines: { ...state.lifelines, hint: true },
        hintVisible: true,
      };
    case 'USE_AUDIENCE':
      return {
        ...state,
        lifelines: { ...state.lifelines, audience: true },
        audiencePoll: action.poll,
      };
    case 'FINISH_RUN':
      return {
        ...state,
        phase: 'summary',
        summary: action.summary,
      };
    case 'LEAVE_GAME':
      return {
        ...resetRoundFields(state),
        phase: 'title',
      };
    default:
      return state;
  }
}

/**
 * Manages the active quiz-show session state machine via `useReducer` and
 * coordinates the suspense lock-in timer cleanly.
 */
export function useGameSession() {
  const [session, dispatch] = useReducer(gameSessionReducer, INITIAL_SESSION_STATE);
  const lockTimerRef = useRef<number | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (lockTimerRef.current !== null) {
      window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingTimer, [clearPendingTimer]);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = session.phase === 'summary' ? 'gameover' : session.phase;
  }, [session.phase]);

  const startRun = useCallback(() => {
    clearPendingTimer();
    dispatch({ type: 'START_RUN', runSalt: `${Date.now()}` });
  }, [clearPendingTimer]);

  const lockAndRevealAnswer = useCallback(
    (
      optionIndex: number,
      question: QuestionItem,
      onReveal: (isCorrect: boolean, isMilestone: boolean) => void
    ) => {
      clearPendingTimer();
      dispatch({ type: 'LOCK_ANSWER', optionIndex });

      const stepSnapshot = session.step;
      lockTimerRef.current = window.setTimeout(() => {
        const isCorrect = optionIndex === question.correctIndex;
        const rung = PRIZE_LADDER[stepSnapshot - 1];
        dispatch({ type: 'REVEAL_ANSWER', isCorrect });
        onReveal(isCorrect, Boolean(rung?.milestone));
        lockTimerRef.current = null;
      }, 480);
    },
    [clearPendingTimer, session.step]
  );

  const advanceQuestion = useCallback(() => {
    dispatch({ type: 'NEXT_QUESTION' });
  }, []);

  const useFiftyFifty = useCallback(
    (question: QuestionItem) => {
      const eliminated = computeEliminatedOptions(question, session.runSalt);
      dispatch({ type: 'USE_FIFTY_FIFTY', eliminatedIndices: eliminated });
    },
    [session.runSalt]
  );

  const useHint = useCallback(() => {
    dispatch({ type: 'USE_HINT' });
  }, []);

  const useAudience = useCallback(
    (question: QuestionItem) => {
      const poll = computeAudiencePoll(question, session.eliminatedIndices, session.runSalt);
      dispatch({ type: 'USE_AUDIENCE', poll });
    },
    [session.eliminatedIndices, session.runSalt]
  );

  const finishRun = useCallback((summary: RunSummary) => {
    clearPendingTimer();
    dispatch({ type: 'FINISH_RUN', summary });
  }, [clearPendingTimer]);

  const leaveGame = useCallback(() => {
    clearPendingTimer();
    dispatch({ type: 'LEAVE_GAME' });
  }, [clearPendingTimer]);

  return {
    session,
    startRun,
    lockAndRevealAnswer,
    advanceQuestion,
    useFiftyFifty,
    useHint,
    useAudience,
    finishRun,
    leaveGame,
    clearPendingTimer,
  };
}
