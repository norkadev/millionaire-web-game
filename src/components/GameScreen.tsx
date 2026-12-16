import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Lightbulb,
  Loader2,
  Mic,
  Percent,
  RotateCcw,
  Users,
  Volume2,
  XCircle,
} from 'lucide-react';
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
import { PrizeLadder } from './PrizeLadder';
import { QuestionSkeleton } from './QuestionSkeleton';
import { RichText } from './RichText';

interface GameScreenProps {
  topic: TopicMeta;
  question: QuestionItem | null;
  step: number; // 1..10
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

const DIFFICULTY_LABEL = {
  beginner: { en: 'Beginner', es: 'Básico' },
  intermediate: { en: 'Intermediate', es: 'Intermedio' },
  senior: { en: 'Senior', es: 'Avanzado' },
} as const;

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

  const rungPoints = getRungPoints(step);
  const isRevealed = answerPhase === 'revealed' && question !== null;
  const isLocked = answerPhase === 'locked';
  const isCorrect = isRevealed && question !== null && selectedIndex === question.correctIndex;
  const eliminatedSet = new Set(eliminatedIndices);
  const isBlocked = isLoading || Boolean(loadError) || question === null;
  const controlsDisabled = isLocked || isRevealed || isBlocked;
  const isPolicyError =
    loadErrorCode === 'UNSAFE_TOPIC' ||
    loadErrorCode === 'INVALID_TOPIC' ||
    loadErrorCode === 'INVALID_CATEGORY';

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Mobile compact score + ladder toggle */}
      <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-slate-900/12 bg-white/80 px-3.5 py-2.5 lg:hidden dark:border-white/12 dark:bg-[#091426]/85">
        <div className="flex items-center gap-3 text-sm tabular-nums">
          <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
            Q{step}/10
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {formatPoints(score)} pts
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileLadderOpen((prev) => !prev)}
          aria-expanded={mobileLadderOpen}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300"
        >
          <span>{language === 'en' ? 'Prize ladder' : 'Escalera'}</span>
          {mobileLadderOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {mobileLadderOpen && (
        <div className="mb-5 lg:hidden">
          <PrizeLadder currentStep={step} clearedSteps={correctCount} language={language} />
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Main Gameplay Stage */}
        <section className="space-y-5 lg:col-span-8 xl:col-span-9" aria-label={language === 'en' ? 'Active question' : 'Pregunta activa'}>
          {isLoading ? (
            <QuestionSkeleton
              categoryLabel={topic.category[language]}
              topicLabel={topic.label}
              language={language}
              onCancel={onBackToSetup}
            />
          ) : loadError ? (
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
                    <h1 className="font-display text-xl font-bold text-slate-950 dark:text-slate-50">
                      {loadErrorCode === 'UNSAFE_TOPIC'
                        ? language === 'en'
                          ? 'Topic not allowed'
                          : 'Tema no permitido'
                        : isPolicyError
                          ? language === 'en'
                            ? 'Topic not suitable'
                            : 'Tema no válido'
                          : language === 'en'
                            ? `Could not prepare "${topic.label}"`
                            : `No se pudo preparar "${topic.label}"`}
                    </h1>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {loadError}
                    </p>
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
                      <span>{language === 'en' ? 'Retry' : 'Reintentar'}</span>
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
                      <span>
                        {isPolicyError
                          ? language === 'en'
                            ? 'Choose another topic'
                            : 'Elegir otro tema'
                          : language === 'en'
                            ? 'Back to setup'
                            : 'Volver al inicio'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : question === null ? (
            <QuestionSkeleton
              categoryLabel={topic.category[language]}
              topicLabel={topic.label}
              language={language}
              onCancel={onBackToSetup}
            />
          ) : (
            <>
          {/* Quiet unboxed metadata line (no pill sandwich) */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="hidden sm:inline">{topic.category[language]}</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">{topic.label}</span>
              <span aria-hidden="true">·</span>
              <span>{DIFFICULTY_LABEL[question.difficulty][language]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                {formatPoints(rungPoints)} pts
              </span>
            </div>

            <div className="hidden items-center gap-3 font-mono text-xs text-slate-600 sm:flex dark:text-slate-300 tabular-nums">
              <span>
                {language === 'en' ? `Question ${step} of 10` : `Pregunta ${step} de 10`}
              </span>
              {streak >= 2 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    {language === 'en' ? `Streak ${streak}` : `Racha ${streak}`}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {formatPoints(score)} pts
              </span>
            </div>
          </div>

          {/* Voice Interviewer Status Bar (active only when Voice Mode is enabled) */}
          {voiceEnabled ? (
            <div
              data-testid="voice-status-bar"
              data-voice-status={voiceStatus}
              className={`rounded-md border px-3.5 py-2.5 text-xs transition-colors ${
                voiceStatus === 'listening'
                  ? 'border-emerald-500/50 bg-emerald-50/90 text-emerald-950 dark:border-emerald-400/45 dark:bg-emerald-950/35 dark:text-emerald-100'
                  : 'border-amber-600/30 bg-amber-50/75 text-slate-800 dark:border-amber-400/30 dark:bg-[#0c1a30]/90 dark:text-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  {voiceStatus === 'listening' ? (
                    <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
                      <span
                        className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/55 dark:bg-emerald-400/50"
                        aria-hidden="true"
                      />
                      <span className="relative inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950">
                        <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </span>
                  ) : voiceStatus === 'loading' ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-700 dark:text-amber-300" aria-hidden="true" />
                  ) : voiceStatus === 'speaking' ? (
                    <Volume2 className="h-4 w-4 shrink-0 animate-pulse text-amber-700 dark:text-amber-300" aria-hidden="true" />
                  ) : (
                    <Mic className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                  )}

                  <span className="min-w-0 truncate font-medium">
                    {voiceStatus === 'listening'
                      ? language === 'en'
                        ? 'Listening… say "Option A", "B", "C", or "D"'
                        : 'Escuchando… di "Opción A", "La B", "C" o "D"'
                      : voiceStatus === 'loading'
                        ? language === 'en'
                          ? 'Preparing host voice…'
                          : 'Preparando voz de la presentadora…'
                        : voiceStatus === 'speaking'
                          ? language === 'en'
                            ? 'Host is reading the question…'
                            : 'La presentadora está leyendo…'
                          : language === 'en'
                            ? 'Voice interviewer ready'
                            : 'Entrevistador por voz listo'}
                  </span>

                  {lastTranscript && (
                    <span className="hidden max-w-[160px] truncate font-mono text-[11px] text-slate-600 md:inline dark:text-slate-300">
                      “{lastTranscript}”
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {answerPhase === 'idle' && onToggleManualListen && (
                    <button
                      type="button"
                      onClick={onToggleManualListen}
                      className={`inline-flex h-7 items-center gap-1.5 rounded-sm border px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                        voiceStatus === 'listening'
                          ? 'border-emerald-700/40 bg-emerald-600 text-white hover:bg-emerald-500 dark:border-emerald-400/50 dark:bg-emerald-400 dark:text-slate-950'
                          : 'border-slate-900/18 bg-white text-slate-800 hover:border-amber-600 dark:border-white/18 dark:bg-[#091426] dark:text-slate-100 dark:hover:border-amber-400'
                      }`}
                    >
                      <Mic className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {voiceStatus === 'listening'
                          ? language === 'en'
                            ? 'Stop'
                            : 'Detener'
                          : language === 'en'
                            ? 'Answer'
                            : 'Hablar'}
                      </span>
                    </button>
                  )}

                  {answerPhase === 'idle' && onReplayQuestion && (
                    <button
                      type="button"
                      onClick={onReplayQuestion}
                      className="inline-flex h-7 items-center gap-1 rounded-sm border border-slate-900/18 bg-white px-2 text-[11px] font-semibold text-slate-700 transition-colors hover:border-amber-600 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/18 dark:bg-[#091426] dark:text-slate-200 dark:hover:border-amber-400 dark:hover:text-amber-300"
                    >
                      <Volume2 className="h-3 w-3" aria-hidden="true" />
                      <span>{language === 'en' ? 'Replay' : 'Repetir'}</span>
                    </button>
                  )}
                </div>
              </div>

              {voiceNotice && (
                <p className="mt-1.5 text-[11px] font-medium text-amber-900 dark:text-amber-200" role="status">
                  {voiceNotice}
                </p>
              )}
            </div>
          ) : voiceNotice ? (
            <div
              data-testid="voice-notice-banner"
              role="status"
              className="rounded-md border border-amber-600/30 bg-amber-50/75 px-3.5 py-2 text-xs font-medium text-amber-900 dark:border-amber-400/30 dark:bg-[#0c1a30]/90 dark:text-amber-200"
            >
              {voiceNotice}
            </div>
          ) : null}

          {/* Question Beveled Panel with continuous 1px stroke */}
          <div className="bevel-panel bg-slate-900/16 p-px shadow-sm dark:bg-amber-400/32 dark:shadow-2xl dark:shadow-black/40">
            <div className="bevel-panel-inner bg-white/96 p-6 sm:p-8 dark:bg-[#091426]">
              <h1 className="font-display text-xl font-semibold leading-snug tracking-tight text-slate-950 [text-wrap:balance] sm:text-2xl lg:text-[1.7rem] dark:text-slate-50">
                <RichText text={question.prompt[language]} />
              </h1>

              {/* Subtle inline status cue during suspense or lock */}
              {isLocked && (
                <p className="mt-4 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                  {language === 'en' ? 'Answer locked in…' : 'Respuesta fijada…'}
                </p>
              )}
            </div>
          </div>

          {/* 2x2 Beveled Answer Grid (sentence case + high contrast + continuous strokes) */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2" role="group" aria-label={language === 'en' ? 'Answer choices' : 'Opciones de respuesta'}>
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
                        aria-label={language === 'en' ? 'Correct answer' : 'Respuesta correcta'}
                      />
                    )}
                    {isRevealed && isSelected && !isRightOption && (
                      <XCircle
                        className="mr-1 h-5 w-5 shrink-0 text-red-700 dark:text-red-300"
                        aria-label={language === 'en' ? 'Incorrect answer' : 'Respuesta incorrecta'}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Lifelines Bar on Mobile / Compact Viewpoints */}
          <div className="grid grid-cols-3 gap-2.5 lg:hidden">
            <LifelineButton
              label="50:50"
              icon={<Percent className="h-4 w-4" />}
              used={lifelines.fiftyFifty}
              disabled={controlsDisabled}
              onClick={onUseFiftyFifty}
            />
            <LifelineButton
              label={language === 'en' ? 'Hint' : 'Pista'}
              icon={<Lightbulb className="h-4 w-4" />}
              used={lifelines.hint}
              disabled={controlsDisabled}
              onClick={onUseHint}
            />
            <LifelineButton
              label={language === 'en' ? 'Audience' : 'Público'}
              icon={<Users className="h-4 w-4" />}
              used={lifelines.audience}
              disabled={controlsDisabled}
              onClick={onUseAudience}
            />
          </div>

          {/* Active Hint Panel */}
          {hintVisible && !isRevealed && (
            <div className="rounded-md border border-amber-600/35 bg-amber-50/90 p-4 text-sm text-amber-950 dark:border-amber-400/35 dark:bg-amber-950/35 dark:text-amber-100">
              <div className="mb-1 flex items-center gap-2 font-semibold">
                <Lightbulb className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                <span>{language === 'en' ? 'Hint' : 'Pista'}</span>
              </div>
              <p className="leading-relaxed">
                <RichText text={question.hint[language]} />
              </p>
            </div>
          )}

          {/* Audience Poll Chart */}
          {audiencePoll && !isRevealed && (
            <div className="rounded-md border border-slate-900/12 bg-white/90 p-4 dark:border-white/12 dark:bg-[#091426]/90">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <BarChart3 className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>{language === 'en' ? 'Audience poll' : 'Votación del público'}</span>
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

          {/* Explanation & Code Example Drawer after reveal */}
          {isRevealed && (
            <div
              className={`rounded-md border p-5 sm:p-6 ${
                isCorrect
                  ? 'border-emerald-500/40 bg-emerald-50/90 dark:border-emerald-400/35 dark:bg-emerald-950/30'
                  : 'border-red-500/40 bg-red-50/90 dark:border-red-400/35 dark:bg-red-950/30'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-display text-lg font-bold">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
                      <span className="text-emerald-900 dark:text-emerald-200">
                        {language === 'en'
                          ? `Correct · +${formatPoints(rungPoints)} pts`
                          : `Correcto · +${formatPoints(rungPoints)} pts`}
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-red-700 dark:text-red-300" aria-hidden="true" />
                      <span className="text-red-900 dark:text-red-200">
                        {language === 'en'
                          ? `Incorrect · Answer was ${OPTION_LETTERS[question.correctIndex]}`
                          : `Incorrecto · La respuesta era ${OPTION_LETTERS[question.correctIndex]}`}
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onNextQuestion}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-amber-500 px-4 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap"
                >
                  <span>
                    {isCorrect && step < 10
                      ? language === 'en'
                        ? 'Next question'
                        : 'Siguiente pregunta'
                      : language === 'en'
                        ? 'View summary'
                        : 'Ver resumen'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                <RichText text={question.explanation[language]} />
              </p>

              {question.codeSnippet && (
                <pre className="mt-3 overflow-x-auto rounded-md border border-slate-900/12 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100 sm:text-[13px] dark:border-white/10">
                  <code>{question.codeSnippet}</code>
                </pre>
              )}

              <div className="mt-3 flex items-center gap-2 text-xs">
                {question.sourceUrl ? (
                  <a
                    href={question.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-slate-700 underline underline-offset-4 transition-colors hover:text-amber-700 dark:text-slate-300 dark:hover:text-amber-300"
                  >
                    <span>{question.sourceLabel}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="font-medium text-slate-600 dark:text-slate-400">
                    {question.sourceLabel}
                  </span>
                )}
              </div>
            </div>
          )}
            </>
          )}
        </section>

        {/* Right Docked Studio Sidebar: Lifelines + 10-rung Prize Ladder */}
        <aside className="hidden space-y-5 lg:col-span-4 lg:block xl:col-span-3">
          <div className="space-y-2.5">
            <h2 className="font-display text-xs font-semibold tracking-wider text-slate-600 dark:text-slate-400">
              {language === 'en' ? 'Lifelines' : 'Comodines'}
            </h2>
            <div className="grid grid-cols-3 gap-2">
              <LifelineButton
                label="50:50"
                icon={<Percent className="h-4 w-4" />}
                used={lifelines.fiftyFifty}
                disabled={controlsDisabled}
                onClick={onUseFiftyFifty}
              />
              <LifelineButton
                label={language === 'en' ? 'Hint' : 'Pista'}
                icon={<Lightbulb className="h-4 w-4" />}
                used={lifelines.hint}
                disabled={controlsDisabled}
                onClick={onUseHint}
              />
              <LifelineButton
                label={language === 'en' ? 'Poll' : 'Público'}
                icon={<Users className="h-4 w-4" />}
                used={lifelines.audience}
                disabled={controlsDisabled}
                onClick={onUseAudience}
              />
            </div>
          </div>

          <PrizeLadder currentStep={step} clearedSteps={correctCount} language={language} />
        </aside>
      </div>
    </main>
  );
};

interface LifelineButtonProps {
  label: string;
  icon: React.ReactNode;
  used: boolean;
  disabled: boolean;
  onClick: () => void;
}

const LifelineButton: React.FC<LifelineButtonProps> = ({
  label,
  icon,
  used,
  disabled,
  onClick,
}) => {
  return (
    <button
      type="button"
      disabled={used || disabled}
      onClick={onClick}
      aria-pressed={used}
      className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-md border px-2 py-2 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
        used
          ? 'cursor-not-allowed border-dashed border-slate-900/12 bg-slate-200/50 text-slate-400 line-through dark:border-white/12 dark:bg-slate-900/40 dark:text-slate-600'
          : disabled
            ? 'cursor-default border-slate-900/10 bg-white/55 text-slate-500 dark:border-white/10 dark:bg-[#091426]/60 dark:text-slate-500'
            : 'cursor-pointer border-amber-600/35 bg-white/90 text-slate-900 hover:border-amber-600 hover:bg-amber-50 dark:border-amber-400/35 dark:bg-[#0c1a30]/90 dark:text-amber-200 dark:hover:border-amber-400 dark:hover:bg-amber-400/15'
      }`}
    >
      {icon}
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
};
