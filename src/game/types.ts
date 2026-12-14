export type Language = 'en' | 'es';
export type ThemeMode = 'dark' | 'light';
export type GamePhase = 'title' | 'playing' | 'summary';
export type AnswerPhase = 'idle' | 'locked' | 'revealed';
export type CategoryId = 'languages' | 'frameworks' | 'databases' | 'ai';
export type BuiltinTopicId =
  | 'java'
  | 'python'
  | 'typescript'
  | 'react'
  | 'spring'
  | 'sql'
  | 'redis'
  | 'rag'
  | 'llms';
export type TopicId = BuiltinTopicId | (string & {});
export type DifficultyLevel = 'beginner' | 'intermediate' | 'senior';

export interface LocalizedText {
  en: string;
  es: string;
}

export interface QuestionItem {
  id: string;
  topic: TopicId;
  difficulty: DifficultyLevel;
  prompt: LocalizedText;
  options: [LocalizedText, LocalizedText, LocalizedText, LocalizedText];
  correctIndex: 0 | 1 | 2 | 3;
  hint: LocalizedText;
  explanation: LocalizedText;
  codeSnippet?: string;
  sourceLabel: string;
  sourceUrl: string;
}

export interface CategoryMeta {
  id: CategoryId;
  label: LocalizedText;
}

export interface TopicMeta {
  id: TopicId;
  categoryId: CategoryId | 'custom';
  category: LocalizedText;
  label: string;
  shortDesc: LocalizedText;
  glyph: string;
}

export interface LadderRung {
  step: number; // 1..10
  points: number;
  label: string;
  milestone: boolean;
  tier: DifficultyLevel;
}

export interface LifelineState {
  fiftyFifty: boolean; // true = already used
  hint: boolean;
  audience: boolean;
}

export interface AudiencePollResult {
  percentages: [number, number, number, number];
}

export interface AnswerRecord {
  questionId: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  pointsEarned: number;
}

export interface BadgeMeta {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface RunSummary {
  topic: TopicId;
  topicLabel?: string;
  playerName: string;
  score: number;
  guaranteedScore: number;
  correctCount: number;
  totalQuestions: number;
  maxStreak: number;
  usedLifelines: number;
  reachedStep: number;
  completedRun: boolean;
  newlyUnlockedBadges: string[];
}

export interface PersistedProfile {
  playerName: string;
  bestScore: number;
  totalGames: number;
  unlockedBadges: string[];
  language: Language;
  theme: ThemeMode;
  muted: boolean;
}
