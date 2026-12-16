import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  PRIZE_LADDER,
  computeUnlockedBadges,
  getGuaranteedScore,
} from './game/engine';
import {
  playCorrectSound,
  playLifelineSound,
  playLockInSound,
  playWrongSound,
} from './game/audio';
import { buildTopicGlyph, resolveCustomCategoryLabel } from './game/customDeck';
import { CATEGORIES, TOPICS } from './game/questions';
import { buildHostQuestionScript, buildHostWrongFeedbackScript } from './game/voice';
import { getMessages, isPolicyErrorCode } from './i18n/messages';
import { useGameKeyboard } from './hooks/useGameKeyboard';
import { useGameSession } from './hooks/useGameSession';
import { useIntroAudio } from './hooks/useIntroAudio';
import { usePlayerProfile } from './hooks/usePlayerProfile';
import { useQuestionDeck } from './hooks/useQuestionDeck';
import { useVoiceInterviewer } from './hooks/useVoiceInterviewer';
import type {
  CategoryId,
  LocalizedText,
  QuestionItem,
  TopicId,
  TopicMeta,
} from './game/types';
import { GameHeader } from './components/GameHeader';
import { GameScreen } from './components/GameScreen';
import { StudioBackdrop } from './components/StudioBackdrop';
import { SummaryScreen } from './components/SummaryScreen';
import { TitleScreen } from './components/TitleScreen';

function fireCelebration(intensity: 'milestone' | 'victory'): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  confetti({
    particleCount: intensity === 'victory' ? 95 : 42,
    spread: intensity === 'victory' ? 75 : 55,
    origin: { y: 0.62 },
    colors: ['#f59e0b', '#fbbf24', '#fde68a', '#34d399'],
    disableForReducedMotion: true,
  });
}

function toTopicSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'custom'
  );
}

export default function App() {
  const {
    profile,
    setPlayerName,
    ensureSafePlayerName,
    toggleLanguage,
    toggleTheme,
    toggleMute,
    recordRunCompletion,
  } = usePlayerProfile();

  const {
    session,
    startRun,
    lockAndRevealAnswer,
    advanceQuestion,
    useFiftyFifty,
    useHint,
    useAudience,
    finishRun,
    leaveGame,
  } = useGameSession();

  const deck = useQuestionDeck(profile.language);
  const introAudio = useIntroAudio({
    language: profile.language,
    muted: profile.muted,
  });

  // Title-screen setup form state
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('languages');
  const [selectedTopic, setSelectedTopic] = useState<TopicId>('java');
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [isCustomTopic, setIsCustomTopic] = useState(false);
  const [customTopicInput, setCustomTopicInput] = useState('');
  const [customTopicError, setCustomTopicError] = useState<string | null>(null);
  const [customTopicMeta, setCustomTopicMeta] = useState<TopicMeta | null>(null);

  const autostartDoneRef = useRef(false);
  const selectOptionRef = useRef<(index: number) => void>(() => {});
  const lastSpokenQuestionRef = useRef<string | null>(null);
  const lastSpokenWrongRef = useRef<string | null>(null);

  const currentQuestion: QuestionItem | null =
    deck.questions && deck.questions.length > 0
      ? (deck.questions[session.step - 1] ?? deck.questions[0])
      : null;

  const currentTopicMeta = useMemo(() => {
    if (customTopicMeta) return customTopicMeta;
    return TOPICS.find((t) => t.id === selectedTopic) ?? TOPICS[0];
  }, [customTopicMeta, selectedTopic]);

  const canListenByVoice =
    session.phase === 'playing' &&
    session.answerPhase === 'idle' &&
    !deck.isGenerating &&
    !deck.generationError &&
    currentQuestion !== null;

  const voice = useVoiceInterviewer({
    language: profile.language,
    canListen: canListenByVoice,
    eliminatedIndices: session.eliminatedIndices,
    onAnswerRecognized: (optionIndex) => {
      selectOptionRef.current(optionIndex);
    },
  });

  const launchDeck = useCallback(
    (
      categoryMeta: { id: CategoryId | 'custom'; label: LocalizedText },
      topicName: string,
      overrideTopicMeta?: TopicMeta
    ) => {
      const nextMeta: TopicMeta = overrideTopicMeta ?? {
        id: `custom-${toTopicSlug(topicName)}`,
        categoryId: categoryMeta.id,
        category: categoryMeta.label,
        label: topicName,
        shortDesc: {
          en: 'Generated fresh for this game',
          es: 'Generado en vivo para esta partida',
        },
        glyph: buildTopicGlyph(topicName),
      };

      setCustomTopicMeta(nextMeta);
      startRun();
      void deck.requestDeck(categoryMeta.label, topicName);
    },
    [deck, startRun]
  );

  const startGame = useCallback(() => {
    introAudio.stopIntro();
    ensureSafePlayerName();

    const msg = getMessages(profile.language).title;
    const usesCustom = isCustomCategory || isCustomTopic;

    if (usesCustom) {
      const trimmedTopic = customTopicInput.trim();
      if (!trimmedTopic) {
        setCustomTopicError(
          isCustomCategory ? msg.customCategoryMissingTopic : msg.customTopicMissing
        );
        document.getElementById('custom-topic-input')?.focus();
        return;
      }
      setCustomTopicError(null);
      setIsCustomTopic(true);

      const categoryMeta: { id: CategoryId | 'custom'; label: LocalizedText } = isCustomCategory
        ? (() => {
            const label = resolveCustomCategoryLabel(customCategoryInput);
            return { id: 'custom' as const, label: { en: label, es: label } };
          })()
        : (CATEGORIES.find((c) => c.id === selectedCategory) ?? CATEGORIES[0]);

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      launchDeck(categoryMeta, trimmedTopic);
      return;
    }

    const topicMeta = TOPICS.find((t) => t.id === selectedTopic) ?? TOPICS[0];
    const categoryMeta = CATEGORIES.find((c) => c.id === topicMeta.categoryId) ?? CATEGORIES[0];
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    launchDeck(categoryMeta, topicMeta.label, topicMeta);
  }, [
    customCategoryInput,
    customTopicInput,
    ensureSafePlayerName,
    introAudio,
    isCustomCategory,
    isCustomTopic,
    launchDeck,
    profile.language,
    selectedCategory,
    selectedTopic,
  ]);

  const handleRetryGeneration = useCallback(() => {
    if (customTopicMeta) {
      launchDeck(
        { id: customTopicMeta.categoryId, label: customTopicMeta.category },
        customTopicMeta.label,
        customTopicMeta
      );
      return;
    }
    startGame();
  }, [customTopicMeta, launchDeck, startGame]);

  const completeCurrentRun = useCallback(
    (completed: boolean) => {
      const usedLifelines =
        (session.lifelines.fiftyFifty ? 1 : 0) +
        (session.lifelines.hint ? 1 : 0) +
        (session.lifelines.audience ? 1 : 0);
      const guaranteedScore = getGuaranteedScore(session.correctCount);
      const prevBadges = profile.unlockedBadges;
      const updatedBadges = computeUnlockedBadges({
        correctCount: session.correctCount,
        reachedStep: session.step,
        maxStreak: session.maxStreak,
        usedLifelines,
        completedRun: completed,
        existingBadges: prevBadges,
      });

      recordRunCompletion(session.score, updatedBadges);
      finishRun({
        topic: isCustomTopic && customTopicMeta ? customTopicMeta.id : selectedTopic,
        topicLabel: isCustomTopic ? customTopicMeta?.label : undefined,
        playerName: profile.playerName.trim() || 'norkadev',
        score: session.score,
        guaranteedScore,
        correctCount: session.correctCount,
        totalQuestions: PRIZE_LADDER.length,
        maxStreak: session.maxStreak,
        usedLifelines,
        reachedStep: session.step,
        completedRun: completed,
        newlyUnlockedBadges: updatedBadges.filter((id) => !prevBadges.includes(id)),
      });

      if (completed) {
        fireCelebration('victory');
      }
    },
    [
      customTopicMeta,
      finishRun,
      isCustomTopic,
      profile.playerName,
      profile.unlockedBadges,
      recordRunCompletion,
      selectedTopic,
      session,
    ]
  );

  const handleSelectOption = useCallback(
    (index: number) => {
      if (
        session.phase !== 'playing' ||
        session.answerPhase !== 'idle' ||
        deck.isGenerating ||
        deck.generationError ||
        !currentQuestion
      ) {
        return;
      }
      if (session.eliminatedIndices.includes(index)) return;

      voice.stopAll();
      playLockInSound(profile.muted);
      lockAndRevealAnswer(index, currentQuestion, (isCorrect, isMilestone) => {
        if (isCorrect) {
          playCorrectSound(profile.muted, isMilestone);
          if (isMilestone && session.step < PRIZE_LADDER.length) {
            fireCelebration('milestone');
          }
        } else {
          playWrongSound(profile.muted);
        }
      });
    },
    [currentQuestion, deck.generationError, deck.isGenerating, lockAndRevealAnswer, profile.muted, session, voice]
  );

  selectOptionRef.current = handleSelectOption;

  const handleNextQuestion = useCallback(() => {
    if (session.phase !== 'playing' || session.answerPhase !== 'revealed' || !currentQuestion) {
      return;
    }
    const wasCorrect = session.selectedIndex === currentQuestion.correctIndex;
    if (!wasCorrect) {
      completeCurrentRun(false);
      return;
    }
    if (session.step >= PRIZE_LADDER.length) {
      completeCurrentRun(true);
      return;
    }
    advanceQuestion();
  }, [advanceQuestion, completeCurrentRun, currentQuestion, session]);

  const handleUseFiftyFifty = useCallback(() => {
    if (session.phase !== 'playing' || session.answerPhase !== 'idle' || session.lifelines.fiftyFifty || !currentQuestion) {
      return;
    }
    playLifelineSound(profile.muted);
    useFiftyFifty(currentQuestion);
  }, [currentQuestion, profile.muted, session, useFiftyFifty]);

  const handleUseHint = useCallback(() => {
    if (session.phase !== 'playing' || session.answerPhase !== 'idle' || session.lifelines.hint || !currentQuestion) {
      return;
    }
    playLifelineSound(profile.muted);
    useHint();
  }, [currentQuestion, profile.muted, session, useHint]);

  const handleUseAudience = useCallback(() => {
    if (session.phase !== 'playing' || session.answerPhase !== 'idle' || session.lifelines.audience || !currentQuestion) {
      return;
    }
    playLifelineSound(profile.muted);
    useAudience(currentQuestion);
  }, [currentQuestion, profile.muted, session, useAudience]);

  const handleLeaveGame = useCallback(() => {
    deck.resetDeckState();
    voice.stopAll();
    voice.clearVoiceNotice();
    lastSpokenQuestionRef.current = null;
    lastSpokenWrongRef.current = null;
    leaveGame();
  }, [deck, leaveGame, voice]);

  const handleCategoryChange = useCallback((category: CategoryId) => {
    setSelectedCategory(category);
    setIsCustomCategory(false);
    setCustomTopicError(null);
    const matching = TOPICS.filter((t) => t.categoryId === category);
    if (matching.length > 0) {
      setSelectedTopic((prev) => (matching.some((t) => t.id === prev) ? prev : matching[0].id));
    }
  }, []);

  const handleTopicChange = useCallback((topic: TopicId) => {
    setIsCustomCategory(false);
    setIsCustomTopic(false);
    setCustomTopicError(null);
    setSelectedTopic(topic);
  }, []);

  const handleReplayQuestion = useCallback(() => {
    if (!currentQuestion || !voice.voiceEnabled) return;
    const script = buildHostQuestionScript(
      currentQuestion,
      session.step,
      profile.language,
      session.eliminatedIndices
    );
    void voice.speakAndMaybeListen(script, 'question', true);
  }, [currentQuestion, profile.language, session.eliminatedIndices, session.step, voice]);

  // Support `?autostart=1` query param
  useEffect(() => {
    if (autostartDoneRef.current) return;
    autostartDoneRef.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startGame();
    }
  }, [startGame]);

  // Reset spoken tracking whenever voice turns off or player leaves gameplay
  useEffect(() => {
    if (!voice.voiceEnabled || session.phase !== 'playing') {
      lastSpokenQuestionRef.current = null;
      lastSpokenWrongRef.current = null;
    }
    if (session.phase !== 'playing') {
      voice.stopAll();
    }
  }, [session.phase, voice.stopAll, voice.voiceEnabled]);

  // Auto-read each new question + options A-D, then listen for spoken answer
  useEffect(() => {
    if (
      !voice.voiceEnabled ||
      session.phase !== 'playing' ||
      deck.isGenerating ||
      deck.generationError ||
      !currentQuestion ||
      session.answerPhase !== 'idle'
    ) {
      return;
    }
    const key = `${session.runSalt}-${session.step}`;
    if (lastSpokenQuestionRef.current === key) return;
    lastSpokenQuestionRef.current = key;
    const script = buildHostQuestionScript(
      currentQuestion,
      session.step,
      profile.language,
      session.eliminatedIndices
    );
    void voice.speakAndMaybeListen(script, 'question', true);
  }, [
    currentQuestion,
    deck.generationError,
    deck.isGenerating,
    profile.language,
    session.answerPhase,
    session.eliminatedIndices,
    session.phase,
    session.runSalt,
    session.step,
    voice.speakAndMaybeListen,
    voice.voiceEnabled,
  ]);

  // Auto-read technical feedback when the player misses a question
  useEffect(() => {
    if (
      !voice.voiceEnabled ||
      session.phase !== 'playing' ||
      !currentQuestion ||
      session.answerPhase !== 'revealed' ||
      session.selectedIndex === null ||
      session.selectedIndex === currentQuestion.correctIndex
    ) {
      return;
    }
    const wrongKey = `${session.runSalt}-${session.step}-wrong`;
    if (lastSpokenWrongRef.current === wrongKey) return;
    lastSpokenWrongRef.current = wrongKey;
    const script = buildHostWrongFeedbackScript(currentQuestion, profile.language);
    void voice.speakAndMaybeListen(script, 'feedback', false);
  }, [
    currentQuestion,
    profile.language,
    session.answerPhase,
    session.phase,
    session.runSalt,
    session.selectedIndex,
    session.step,
    voice.speakAndMaybeListen,
    voice.voiceEnabled,
  ]);

  useGameKeyboard({
    phase: session.phase,
    answerPhase: session.answerPhase,
    isBlocked: deck.isGenerating || Boolean(deck.generationError),
    onStart: startGame,
    onSelectOption: handleSelectOption,
    onNextQuestion: handleNextQuestion,
  });

  const footerText = getMessages(profile.language).common.footer;

  return (
    <div className="relative flex min-h-screen flex-col">
      <StudioBackdrop />

      {session.phase === 'title' ? (
        <TitleScreen
          playerName={profile.playerName}
          selectedCategory={selectedCategory}
          selectedTopic={selectedTopic}
          isCustomCategory={isCustomCategory}
          customCategoryInput={customCategoryInput}
          isCustomTopic={isCustomTopic}
          customTopicInput={customTopicInput}
          customTopicError={customTopicError}
          bestScore={profile.bestScore}
          language={profile.language}
          theme={profile.theme}
          muted={profile.muted}
          isPlayingIntro={introAudio.isPlayingIntro}
          onNameChange={setPlayerName}
          onCategoryChange={handleCategoryChange}
          onSelectCustomCategory={() => {
            setIsCustomCategory(true);
            setIsCustomTopic(true);
            setCustomTopicError(null);
          }}
          onCustomCategoryChange={setCustomCategoryInput}
          onTopicChange={handleTopicChange}
          onSelectCustomMode={() => {
            setIsCustomTopic(true);
            setCustomTopicError(null);
          }}
          onCustomTopicChange={(value) => {
            setCustomTopicInput(value);
            setCustomTopicError(null);
          }}
          onStart={startGame}
          onToggleIntro={introAudio.toggleIntro}
          onToggleLanguage={toggleLanguage}
          onToggleTheme={toggleTheme}
          onToggleMute={toggleMute}
        />
      ) : (
        <>
          <GameHeader
            language={profile.language}
            theme={profile.theme}
            muted={profile.muted}
            playerName={profile.playerName.trim() || 'norkadev'}
            badgeCount={profile.unlockedBadges.length}
            showLeave={session.phase === 'playing'}
            showLanguageToggle={session.phase !== 'playing'}
            showVoiceToggle={session.phase === 'playing' && !voice.isVoiceUnavailable}
            voiceEnabled={voice.voiceEnabled}
            onToggleVoice={voice.toggleVoice}
            onToggleLanguage={toggleLanguage}
            onToggleTheme={toggleTheme}
            onToggleMute={toggleMute}
            onLeave={handleLeaveGame}
          />

          {session.phase === 'playing' && (
            <GameScreen
              topic={currentTopicMeta}
              question={currentQuestion}
              step={session.step}
              score={session.score}
              correctCount={session.correctCount}
              streak={session.streak}
              answerPhase={session.answerPhase}
              selectedIndex={session.selectedIndex}
              eliminatedIndices={session.eliminatedIndices}
              lifelines={session.lifelines}
              hintVisible={session.hintVisible}
              audiencePoll={session.audiencePoll}
              language={profile.language}
              isLoading={deck.isGenerating}
              loadError={deck.generationError}
              loadErrorCode={deck.generationErrorCode}
              canRetry={!isPolicyErrorCode(deck.generationErrorCode)}
              voiceEnabled={voice.voiceEnabled}
              voiceStatus={voice.voiceStatus}
              lastTranscript={voice.lastTranscript}
              voiceNotice={voice.voiceNotice}
              onToggleManualListen={voice.toggleManualListen}
              onReplayQuestion={handleReplayQuestion}
              onRetry={handleRetryGeneration}
              onBackToSetup={handleLeaveGame}
              onSelectOption={handleSelectOption}
              onNextQuestion={handleNextQuestion}
              onUseFiftyFifty={handleUseFiftyFifty}
              onUseHint={handleUseHint}
              onUseAudience={handleUseAudience}
            />
          )}

          {session.phase === 'summary' && session.summary && (
            <SummaryScreen
              summary={session.summary}
              bestScore={profile.bestScore}
              language={profile.language}
              onPlayAgain={startGame}
              onChangeTopic={handleLeaveGame}
            />
          )}

          <footer className="mx-auto w-full max-w-7xl border-t border-slate-900/8 px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8 dark:border-white/8 dark:text-slate-400">
            {footerText}
          </footer>
        </>
      )}
    </div>
  );
}
