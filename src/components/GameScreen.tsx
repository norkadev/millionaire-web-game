import React, { useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import type { VoiceStatus } from '../hooks/useVoiceInterviewer';
import { OPTION_LETTERS, formatPoints, getRungPoints } from '../game/engine';
import type {
  AnswerPhase,
  AudiencePollResult,
  Language,
  LifelineState,
  QuestionItem,
  TopicMeta,
} from '../game/types';
import { DIFFICULTY_LABELS, getMessages } from '../i18n/messages';
import { PrizeLadder } from './PrizeLadder';
import { QuestionSkeleton } from './QuestionSkeleton';
import { RichText } from './RichText';
import { AnswerGrid } from './game/AnswerGrid';
import { GenerationErrorCard } from './game/GenerationErrorCard';
import { LifelineBar } from './game/LifelineBar';
import { RevealFeedbackCard } from './game/RevealFeedbackCard';
import { VoiceStatusBar } from './game/VoiceStatusBar';

interface GameScreenProps {
  topic: TopicMeta;
  question: QuestionItem | null;
  step: number;
  score: number;
  correctCount: number;
  streak: number;
  answerPhase: AnswerPhase;
  selectedIndex: number | null;
  eliminatedIndices: number[];
  lifelines: LifelineState;
  hintVisible: boolean;
  audiencePoll: AudiencePollResult | null;
  language: Language;
  isLoading?: boolean;
  loadError?: string | null;
  loadErrorCode?: string | null;
  canRetry?: boolean;
  voiceEnabled?: boolean;
  voiceStatus?: VoiceStatus;
  lastTranscript?: string;
  voiceNotice?: string | null;
  onToggleManualListen?: () => void;
  onReplayQuestion?: () => void;
  onRetry?: () => void;
  onBackToSetup?: () => void;
  onSelectOption: (index: number) => void;
  onNextQuestion: () => void;
  onUseFiftyFifty: () => void;
  onUseHint: () => void;
  onUseAudience: () => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  topic,
  question,
  step,
  score,
  correctCount,
  streak,
  answerPhase,
  selectedIndex,
  eliminatedIndices,
  lifelines,
  hintVisible,
  audiencePoll,
  language,
  isLoading = false,
  loadError = null,
  loadErrorCode = null,
  canRetry = true,
  voiceEnabled = false,
  voiceStatus = 'off',
  lastTranscript = '',
  voiceNotice = null,
  onToggleManualListen,
  onReplayQuestion,
  onRetry,
  onBackToSetup,
  onSelectOption,
  onNextQuestion,
  onUseFiftyFifty,
  onUseHint,
  onUseAudience,
}) => {
  const [mobileLadderOpen, setMobileLadderOpen] = useState(false);

  const msg = getMessages(language);
  const rungPoints = getRungPoints(step);
  const isRevealed = answerPhase === 'revealed' && question !== null;
  const isLocked = answerPhase === 'locked';
  const isCorrect = isRevealed && question !== null && selectedIndex === question.correctIndex;
  const isBlocked = isLoading || Boolean(loadError) || question === null;
  const controlsDisabled = isLocked || isRevealed || isBlocked;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-slate-900/12 bg-white/80 px-3.5 py-2.5 lg:hidden dark:border-white/12 dark:bg-[#091426]/85">
        <div className="flex items-center gap-3 text-sm tabular-nums">
          <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
            Q{step}/10
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {formatPoints(score)} {msg.common.pts}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileLadderOpen((prev) => !prev)}
          aria-expanded={mobileLadderOpen}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300"
        >
          <span>{msg.ladder.mobileToggle}</span>
          {mobileLadderOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {mobileLadderOpen && (
        <div className="mb-5 lg:hidden">
          <PrizeLadder currentStep={step} clearedSteps={correctCount} language={language} />
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <section className="space-y-5 lg:col-span-8 xl:col-span-9" aria-label={msg.game.activeQuestionAria}>
          {isLoading ? (
            <QuestionSkeleton
              categoryLabel={topic.category[language]}
              topicLabel={topic.label}
              language={language}
              onCancel={onBackToSetup}
            />
          ) : loadError ? (
            <GenerationErrorCard
              topicLabel={topic.label}
              loadError={loadError}
              loadErrorCode={loadErrorCode}
              canRetry={canRetry}
              language={language}
              onRetry={onRetry}
              onBackToSetup={onBackToSetup}
            />
          ) : question === null ? (
            <QuestionSkeleton
              categoryLabel={topic.category[language]}
              topicLabel={topic.label}
              language={language}
              onCancel={onBackToSetup}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className="hidden sm:inline">{topic.category[language]}</span>
                  <span className="hidden sm:inline" aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{topic.label}</span>
                  <span aria-hidden="true">·</span>
                  <span>{DIFFICULTY_LABELS[question.difficulty][language]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                    {formatPoints(rungPoints)} {msg.common.pts}
                  </span>
                </div>

                <div className="hidden items-center gap-3 font-mono text-xs text-slate-600 sm:flex dark:text-slate-300 tabular-nums">
                  <span>{msg.game.questionOf(step)}</span>
                  {streak >= 2 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-amber-700 dark:text-amber-300">
                        {msg.game.streakLabel(streak)}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatPoints(score)} {msg.common.pts}
                  </span>
                </div>
              </div>

              <VoiceStatusBar
                voiceEnabled={voiceEnabled}
                voiceStatus={voiceStatus}
                answerPhase={answerPhase}
                lastTranscript={lastTranscript}
                voiceNotice={voiceNotice}
                language={language}
                onToggleManualListen={onToggleManualListen}
                onReplayQuestion={onReplayQuestion}
              />

              <div className="bevel-panel bg-slate-900/16 p-px shadow-sm dark:bg-amber-400/32 dark:shadow-2xl dark:shadow-black/40">
                <div className="bevel-panel-inner bg-white/96 p-6 sm:p-8 dark:bg-[#091426]">
                  <h1 className="font-display text-xl font-semibold leading-snug tracking-tight text-slate-950 [text-wrap:balance] sm:text-2xl lg:text-[1.7rem] dark:text-slate-50">
                    <RichText text={question.prompt[language]} />
                  </h1>
                  {isLocked && (
                    <p className="mt-4 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {msg.game.answerLocked}
                    </p>
                  )}
                </div>
              </div>

              <AnswerGrid
                question={question}
                language={language}
                eliminatedIndices={eliminatedIndices}
                selectedIndex={selectedIndex}
                isLocked={isLocked}
                isRevealed={isRevealed}
                controlsDisabled={controlsDisabled}
                onSelectOption={onSelectOption}
              />

              <LifelineBar
                lifelines={lifelines}
                disabled={controlsDisabled}
                language={language}
                variant="mobile"
                onUseFiftyFifty={onUseFiftyFifty}
                onUseHint={onUseHint}
                onUseAudience={onUseAudience}
              />

              {hintVisible && !isRevealed && (
                <div className="rounded-md border border-amber-600/35 bg-amber-50/90 p-4 text-sm text-amber-950 dark:border-amber-400/35 dark:bg-amber-950/35 dark:text-amber-100">
                  <div className="mb-1 flex items-center gap-2 font-semibold">
                    <Lightbulb className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                    <span>{msg.game.hint}</span>
                  </div>
                  <p className="leading-relaxed">
                    <RichText text={question.hint[language]} />
                  </p>
                </div>
              )}

              {audiencePoll && !isRevealed && (
                <div className="rounded-md border border-slate-900/12 bg-white/90 p-4 dark:border-white/12 dark:bg-[#091426]/90">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <BarChart3 className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span>{msg.game.audiencePollTitle}</span>
                  </div>
                  <div className="space-y-2">
                    {OPTION_LETTERS.map((letter, idx) => {
                      const pct = audiencePoll.percentages[idx];
                      return (
                        <div key={letter} className="flex items-center gap-3 text-xs tabular-nums">
                          <span className="w-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                            {letter}
                          </span>
                          <div className="h-3 flex-1 overflow-hidden rounded-sm bg-slate-900/10 dark:bg-white/10">
                            <div
                              className="h-full bg-amber-500 transition-all duration-300 dark:bg-amber-400"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-9 text-right font-mono font-semibold text-slate-800 dark:text-slate-200">
                            {pct}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {isRevealed && (
                <RevealFeedbackCard
                  question={question}
                  step={step}
                  rungPoints={rungPoints}
                  isCorrect={isCorrect}
                  language={language}
                  onNextQuestion={onNextQuestion}
                />
              )}
            </>
          )}
        </section>

        <aside className="hidden space-y-5 lg:col-span-4 lg:block xl:col-span-3">
          <div className="space-y-2.5">
            <h2 className="font-display text-xs font-semibold tracking-wider text-slate-600 dark:text-slate-400">
              {msg.game.lifelinesHeading}
            </h2>
            <LifelineBar
              lifelines={lifelines}
              disabled={controlsDisabled}
              language={language}
              variant="desktop"
              onUseFiftyFifty={onUseFiftyFifty}
              onUseHint={onUseHint}
              onUseAudience={onUseAudience}
            />
          </div>

          <PrizeLadder currentStep={step} clearedSteps={correctCount} language={language} />
        </aside>
      </div>
    </main>
  );
};
