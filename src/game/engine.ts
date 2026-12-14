import type { AudiencePollResult, LadderRung, QuestionItem } from './types';

export const PRIZE_LADDER: LadderRung[] = [
  { step: 1, points: 100, label: '100', milestone: false, tier: 'beginner' },
  { step: 2, points: 250, label: '250', milestone: false, tier: 'beginner' },
  { step: 3, points: 500, label: '500', milestone: false, tier: 'beginner' },
  { step: 4, points: 1000, label: '1,000', milestone: true, tier: 'intermediate' },
  { step: 5, points: 2500, label: '2,500', milestone: false, tier: 'intermediate' },
  { step: 6, points: 5000, label: '5,000', milestone: false, tier: 'intermediate' },
  { step: 7, points: 10000, label: '10,000', milestone: true, tier: 'intermediate' },
  { step: 8, points: 25000, label: '25,000', milestone: false, tier: 'senior' },
  { step: 9, points: 50000, label: '50,000', milestone: false, tier: 'senior' },
  { step: 10, points: 100000, label: '100,000', milestone: true, tier: 'senior' },
];

export const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export interface InlineToken {
  type: 'text' | 'code';
  value: string;
}

/**
 * Safely splits backtick-delimited inline code tokens without using raw HTML injection.
 */
export function parseInlineCode(input: string): InlineToken[] {
  const parts = input.split('`');
  const tokens: InlineToken[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;
    tokens.push({
      type: i % 2 === 1 ? 'code' : 'text',
      value: part,
    });
  }
  return tokens;
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Returns two distinct wrong option indices to eliminate via the 50:50 lifeline.
 */
export function computeEliminatedOptions(question: QuestionItem, salt = 'default'): number[] {
  const wrongIndices = [0, 1, 2, 3].filter((idx) => idx !== question.correctIndex);
  const seed = hashSeed(`${question.id}:${salt}`);
  const keepWrongIdx = wrongIndices[seed % wrongIndices.length];
  return wrongIndices.filter((idx) => idx !== keepWrongIdx);
}

/**
 * Builds deterministic audience poll percentages that always sum to 100
 * and give 0% to eliminated options.
 */
export function computeAudiencePoll(
  question: QuestionItem,
  eliminatedIndices: number[],
  salt = 'default'
): AudiencePollResult {
  const seed = hashSeed(`${question.id}:audience:${salt}`);
  const eliminatedSet = new Set(eliminatedIndices);
  const remaining = [0, 1, 2, 3].filter((idx) => !eliminatedSet.has(idx));

  const percentages: [number, number, number, number] = [0, 0, 0, 0];

  const baseCorrectByDifficulty: Record<QuestionItem['difficulty'], number> = {
    beginner: 72,
    intermediate: 58,
    senior: 46,
  };

  const correctTarget = Math.min(
    86,
    baseCorrectByDifficulty[question.difficulty] + (seed % 11) - 5 + (eliminatedIndices.length > 0 ? 12 : 0)
  );

  percentages[question.correctIndex] = correctTarget;
  let leftover = 100 - correctTarget;

  const wrongRemaining = remaining.filter((idx) => idx !== question.correctIndex);
  wrongRemaining.forEach((idx, pos) => {
    if (pos === wrongRemaining.length - 1) {
      percentages[idx] = leftover;
      leftover = 0;
    } else {
      const fraction = ((seed >> (pos * 3)) % 45 + 15) / 100;
      const slice = Math.max(2, Math.min(leftover - (wrongRemaining.length - 1 - pos) * 2, Math.round(leftover * fraction)));
      percentages[idx] = slice;
      leftover -= slice;
    }
  });

  return { percentages };
}

/**
 * Returns the safety milestone score guaranteed for a given number of cleared rungs.
 */
export function getGuaranteedScore(clearedSteps: number): number {
  let guaranteed = 0;
  for (const rung of PRIZE_LADDER) {
    if (rung.milestone && clearedSteps >= rung.step) {
      guaranteed = rung.points;
    }
  }
  return guaranteed;
}

/**
 * Returns the points earned when clearing the given 1-based step.
 */
export function getRungPoints(step: number): number {
  return PRIZE_LADDER[step - 1]?.points ?? 0;
}

export function formatPoints(points: number): string {
  return points.toLocaleString('en-US');
}

export interface BadgeEvaluationInput {
  correctCount: number;
  reachedStep: number;
  maxStreak: number;
  usedLifelines: number;
  completedRun: boolean;
  existingBadges: string[];
}

export function computeUnlockedBadges(input: BadgeEvaluationInput): string[] {
  const earned = new Set<string>(input.existingBadges);
  if (input.correctCount >= 1) earned.add('first_correct');
  if (input.correctCount >= 4) earned.add('safety_net');
  if (input.maxStreak >= 3) earned.add('streak_3');
  if (input.usedLifelines === 0 && input.correctCount >= 4) earned.add('purist');
  if (input.completedRun) earned.add('champion');
  return Array.from(earned);
}
