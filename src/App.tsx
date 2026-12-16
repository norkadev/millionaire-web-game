import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  PRIZE_LADDER,
  computeAudiencePoll,
  computeEliminatedOptions,
  computeUnlockedBadges,
  getGuaranteedScore,
  getRungPoints,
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
import { useIntroAudio } from './hooks/useIntroAudio';
import { useVoiceInterviewer } from './hooks/useVoiceInterviewer';
import type {
  AnswerPhase,
  AudiencePollResult,
  CategoryId,
  GamePhase,
  Language,
  LifelineState,
  LocalizedText,
  PersistedProfile,
  QuestionItem,
  RunSummary,
  ThemeMode,
  TopicId,
  TopicMeta,
} from './game/types';
import { GameHeader } from './components/GameHeader';
import { GameScreen } from './components/GameScreen';
import { StudioBackdrop } from './components/StudioBackdrop';
import { SummaryScreen } from './components/SummaryScreen';
import { TitleScreen } from './components/TitleScreen';

const STORAGE_KEY = 'interview-millionaire-profile-v1';

const DEFAULT_PROFILE: PersistedProfile = {
  playerName: 'norkadev',
  bestScore: 0,
  totalGames: 0,
  unlockedBadges: [],
  language: 'en',
  theme: 'dark',
  muted: false,
};

function loadProfile(): PersistedProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PersistedProfile>;
    return {
      playerName: typeof parsed.playerName === 'string' && parsed.playerName.trim() ? parsed.playerName : DEFAULT_PROFILE.playerName,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      totalGames: typeof parsed.totalGames === 'number' ? parsed.totalGames : 0,
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
      language: parsed.language === 'es' ? 'es' : 'en',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      muted: Boolean(parsed.muted),
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function saveProfile(profile: PersistedProfile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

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

function localizeGenerationError(
  code: string | undefined,
  serverMessage: string,
  language: Language
): string {
  switch (code) {
    case 'MISSING_API_KEY':
      return language === 'en'
        ? 'The question service is not configured yet. Please add an API key on the server.'
        : 'El servicio de preguntas aún no está configurado. Agrega una clave de API en el servidor.';
    case 'API_KEY_INVALID':
      return language === 'en'
        ? 'Configured API keys were rejected. Please verify your server environment variables.'
        : 'Las claves de API configuradas fueron rechazadas. Verifica tus variables de entorno en el servidor.';
    case 'QUOTA_EXCEEDED':
      return language === 'en'
        ? 'Rate limit or quota reached across available providers. Please wait a moment and try again.'
        : 'Se alcanzó el límite de solicitudes o cuota en los proveedores disponibles. Espera un momento e inténtalo de nuevo.';
    case 'UNSAFE_TOPIC':
      return (
        serverMessage ||
        (language === 'en'
          ? 'This topic is not allowed because it may affect human safety or wellbeing. Please choose a safe technical or practical topic.'
          : 'Este tema no está permitido porque puede atentar contra la seguridad o el bienestar de las personas. Elige un tema técnico o práctico seguro.')
      );
    case 'INVALID_TOPIC':
      return (
        serverMessage ||
        (language === 'en'
          ? 'Please enter a valid technical or practical topic name.'
          : 'Por favor ingresa un tema técnico o práctico válido.')
      );
    case 'INVALID_CATEGORY':
      return (
        serverMessage ||
        (language === 'en'
          ? 'Please enter a valid category.'
          : 'Por favor ingresa una categoría válida.')
      );
    case 'TIMEOUT':
      return language === 'en'
        ? 'Generating this topic took too long. Please try again.'
        : 'La generación tardó demasiado. Inténtalo de nuevo.';
    case 'GENERATION_FAILED':
      return language === 'en'
        ? 'Could not generate questions right now. Please try again.'
        : 'No se pudieron generar las preguntas en este momento. Inténtalo de nuevo.';
    default:
      return serverMessage;
  }
}

function isPolicyErrorCode(code: string | null): boolean {
  return code === 'UNSAFE_TOPIC' || code === 'INVALID_TOPIC' || code === 'INVALID_CATEGORY';
}

export default function App() {
  const [profile, setProfile] = useState<PersistedProfile>(() => loadProfile());
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('languages');
  const [selectedTopic, setSelectedTopic] = useState<TopicId>('java');
  const [isCustomCategory, setIsCustomCategory] = useState<boolean>(false);
  const [customCategoryInput, setCustomCategoryInput] = useState<string>('');
  const [isCustomTopic, setIsCustomTopic] = useState<boolean>(false);
  const [customTopicInput, setCustomTopicInput] = useState<string>('');
  const [customTopicError, setCustomTopicError] = useState<string | null>(null);
  const [customTopicMeta, setCustomTopicMeta] = useState<TopicMeta | null>(null);
  const [activeQuestions, setActiveQuestions] = useState<QuestionItem[] | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generationErrorCode, setGenerationErrorCode] = useState<string | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [step, setStep] = useState<number>(1);
  const [score, setScore] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [answerPhase, setAnswerPhase] = useState<AnswerPhase>('idle');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [lifelines, setLifelines] = useState<LifelineState>({
    fiftyFifty: false,
    hint: false,
    audience: false,
  });
  const [hintVisible, setHintVisible] = useState<boolean>(false);
  const [audiencePoll, setAudiencePoll] = useState<AudiencePollResult | null>(null);
  const [runSalt, setRunSalt] = useState<string>('initial');
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const lockTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const autostartDoneRef = useRef<boolean>(false);

  const introAudio = useIntroAudio({
    language: profile.language,
    muted: profile.muted,
  });

  const currentQuestion: QuestionItem | null =
    activeQuestions && activeQuestions.length > 0 ? (activeQuestions[step - 1] ?? activeQuestions[0]) : null;
  const currentTopicMeta = useMemo(() => {
    if (customTopicMeta) {
      return customTopicMeta;
    }
    return TOPICS.find((t) => t.id === selectedTopic) ?? TOPICS[0];
  }, [customTopicMeta, selectedTopic]);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveProfile(profile);
  }, [profile]);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = phase === 'summary' ? 'gameover' : phase;
  }, [phase]);

  // Cleanup timer and pending request on unmount
  useEffect(() => {
    return () => {
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
      }
      abortRef.current?.abort();
    };
  }, []);

  const clearPendingTimer = useCallback(() => {
    if (lockTimerRef.current !== null) {
      window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
  }, []);

  const abortPendingGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const resetRunState = useCallback(() => {
    setRunSalt(`${Date.now()}`);
    setStep(1);
    setScore(0);
    setCorrectCount(0);
    setStreak(0);
    setMaxStreak(0);
    setAnswerPhase('idle');
    setSelectedIndex(null);
    setEliminatedIndices([]);
    setLifelines({ fiftyFifty: false, hint: false, audience: false });
    setHintVisible(false);
    setAudiencePoll(null);
    setSummary(null);
  }, []);

  const requestGeneratedDeck = useCallback(
    async (
      categoryMeta: { id: CategoryId | 'custom'; label: LocalizedText },
      topicName: string,
      overrideTopicMeta?: TopicMeta
    ) => {
      clearPendingTimer();
      abortPendingGeneration();

      const slug = toTopicSlug(topicName);
      const nextMeta: TopicMeta = overrideTopicMeta ?? {
        id: `custom-${slug}`,
        categoryId: categoryMeta.id,
        category: categoryMeta.label,
        label: topicName,
        shortDesc: {
          en: 'Generated fresh for this game',
          es: 'Generado en vivo para esta partida',
        },
        glyph: buildTopicGlyph(topicName),
      };

      resetRunState();
      setCustomTopicMeta(nextMeta);
      setActiveQuestions(null);
      setGenerationError(null);
      setGenerationErrorCode(null);
      setIsGenerating(true);
      setPhase('playing');

      const controller = new AbortController();
      abortRef.current = controller;
      let timedOut = false;
      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 35_000);

      try {
        const response = await fetch('/api/questions/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: categoryMeta.label.en,
            topic: topicName,
            language: profile.language,
          }),
          signal: controller.signal,
        });

        const payload = (await response.json().catch(() => ({}))) as {
          questions?: QuestionItem[];
          provider?: string;
          model?: string;
          usedFallback?: boolean;
          fallbackFrom?: string | null;
          error?: string;
          code?: string;
        };

        if (controller.signal.aborted) return;

        if (!response.ok || !Array.isArray(payload.questions) || payload.questions.length === 0) {
          const fallbackMsg =
            payload.error ||
            (profile.language === 'en'
              ? 'Could not generate questions right now. Please try again.'
              : 'No se pudieron generar las preguntas en este momento. Inténtalo de nuevo.');
          setGenerationErrorCode(payload.code ?? 'GENERATION_FAILED');
          setGenerationError(localizeGenerationError(payload.code, fallbackMsg, profile.language));
          setIsGenerating(false);
          return;
        }

        if (payload.provider) {
          const label = payload.usedFallback
            ? `[questions] fallback activo (${payload.fallbackFrom ?? 'primary'} -> ${payload.provider})`
            : `[questions] proveedor activo (${payload.provider})`;
          console.info(label, {
            provider: payload.provider,
            model: payload.model,
            usedFallback: Boolean(payload.usedFallback),
            fallbackFrom: payload.fallbackFrom ?? null,
          });
        }

        setActiveQuestions(payload.questions);
        setIsGenerating(false);
      } catch (err) {
        if (timedOut) {
          setGenerationErrorCode('TIMEOUT');
          setGenerationError(localizeGenerationError('TIMEOUT', '', profile.language));
          setIsGenerating(false);
          return;
        }
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (controller.signal.aborted) return;
        setGenerationErrorCode('NETWORK_ERROR');
        setGenerationError(
          profile.language === 'en'
            ? 'Network error while generating questions. Please check your connection and try again.'
            : 'Error de red al generar las preguntas. Revisa tu conexión e inténtalo de nuevo.'
        );
        setIsGenerating(false);
      } finally {
        window.clearTimeout(timeoutId);
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [abortPendingGeneration, clearPendingTimer, profile.language, resetRunState]
  );

  const startGame = useCallback(() => {
    clearPendingTimer();
    introAudio.stopIntro();
    const safeName = profile.playerName.trim() || 'norkadev';
    if (safeName !== profile.playerName) {
      setProfile((prev) => ({ ...prev, playerName: safeName }));
    }

    const usesCustom = isCustomCategory || isCustomTopic;
    if (usesCustom) {
      const trimmedTopic = customTopicInput.trim();
      if (!trimmedTopic) {
        setCustomTopicError(
          isCustomCategory
            ? profile.language === 'en'
              ? 'Enter a topic name, for example Kubernetes, Engines, or Cooking.'
              : 'Escribe un tema, por ejemplo Kubernetes, Motores o Cocina.'
            : profile.language === 'en'
              ? 'Enter a topic name, for example C# or MongoDB.'
              : 'Escribe un tema, por ejemplo C# o MongoDB.'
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
      void requestGeneratedDeck(categoryMeta, trimmedTopic);
      return;
    }

    // Built-in topic: also generate live with Gemini so every run is randomized
    const topicMeta = TOPICS.find((t) => t.id === selectedTopic) ?? TOPICS[0];
    const categoryMeta = CATEGORIES.find((c) => c.id === topicMeta.categoryId) ?? CATEGORIES[0];
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    void requestGeneratedDeck(categoryMeta, topicMeta.label, topicMeta);
  }, [
    clearPendingTimer,
    customCategoryInput,
    customTopicInput,
    introAudio.stopIntro,
    isCustomCategory,
    isCustomTopic,
    profile.language,
    profile.playerName,
    requestGeneratedDeck,
    selectedCategory,
    selectedTopic,
  ]);

  const handlePlayAgain = useCallback(() => {
    // Always fetch a fresh random set of 10 questions from Gemini
    startGame();
  }, [startGame]);

  const handleRetryGeneration = useCallback(() => {
    if (customTopicMeta) {
      void requestGeneratedDeck(
        { id: customTopicMeta.categoryId, label: customTopicMeta.category },
        customTopicMeta.label,
        customTopicMeta
      );
      return;
    }
    startGame();
  }, [customTopicMeta, requestGeneratedDeck, startGame]);

  // Support `?autostart=1` query param
  useEffect(() => {
    if (autostartDoneRef.current) return;
    autostartDoneRef.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startGame();
    }
  }, [startGame]);

  const finishRun = useCallback(
    (finalScore: number, finalCorrect: number, finalMaxStreak: number, completed: boolean) => {
      const usedLifelines =
        (lifelines.fiftyFifty ? 1 : 0) + (lifelines.hint ? 1 : 0) + (lifelines.audience ? 1 : 0);
      const guaranteedScore = getGuaranteedScore(finalCorrect);
      const prevBadges = profile.unlockedBadges;
      const updatedBadges = computeUnlockedBadges({
        correctCount: finalCorrect,
        reachedStep: step,
        maxStreak: finalMaxStreak,
        usedLifelines,
        completedRun: completed,
        existingBadges: prevBadges,
      });
      const newlyUnlocked = updatedBadges.filter((id) => !prevBadges.includes(id));

      setProfile((prev) => ({
        ...prev,
        bestScore: Math.max(prev.bestScore, finalScore),
        totalGames: prev.totalGames + 1,
        unlockedBadges: updatedBadges,
      }));

      setSummary({
        topic: isCustomTopic && customTopicMeta ? customTopicMeta.id : selectedTopic,
        topicLabel: isCustomTopic ? customTopicMeta?.label : undefined,
        playerName: profile.playerName.trim() || 'norkadev',
        score: finalScore,
        guaranteedScore,
        correctCount: finalCorrect,
        totalQuestions: PRIZE_LADDER.length,
        maxStreak: finalMaxStreak,
        usedLifelines,
        reachedStep: step,
        completedRun: completed,
        newlyUnlockedBadges: newlyUnlocked,
      });

      setPhase('summary');
      if (completed) {
        fireCelebration('victory');
      }
    },
    [customTopicMeta, isCustomTopic, lifelines, profile.playerName, profile.unlockedBadges, selectedTopic, step]
  );

  const selectOptionRef = useRef<(index: number) => void>(() => {});
  const lastSpokenQuestionRef = useRef<string | null>(null);
  const lastSpokenWrongRef = useRef<string | null>(null);

  const canListenByVoice =
    phase === 'playing' && answerPhase === 'idle' && !isGenerating && !generationError && currentQuestion !== null;

  const voice = useVoiceInterviewer({
    language: profile.language,
    canListen: canListenByVoice,
    eliminatedIndices,
    onAnswerRecognized: (optionIndex) => {
      selectOptionRef.current(optionIndex);
    },
  });

  const handleSelectOption = useCallback(
    (index: number) => {
      if (phase !== 'playing' || answerPhase !== 'idle' || isGenerating || generationError || !currentQuestion) return;
      if (eliminatedIndices.includes(index)) return;

      voice.stopAll();
      setSelectedIndex(index);
      setAnswerPhase('locked');
      playLockInSound(profile.muted);

      lockTimerRef.current = window.setTimeout(() => {
        const isCorrect = index === currentQuestion.correctIndex;
        const rung = PRIZE_LADDER[step - 1];
        setAnswerPhase('revealed');

        if (isCorrect) {
          const nextScore = getRungPoints(step);
          const nextStreak = streak + 1;
          setScore(nextScore);
          setCorrectCount((c) => c + 1);
          setStreak(nextStreak);
          setMaxStreak((m) => Math.max(m, nextStreak));
          playCorrectSound(profile.muted, rung?.milestone);
          if (rung?.milestone && step < 10) {
            fireCelebration('milestone');
          }
        } else {
          setStreak(0);
          playWrongSound(profile.muted);
        }
        lockTimerRef.current = null;
      }, 480);
    },
    [answerPhase, currentQuestion, eliminatedIndices, generationError, isGenerating, phase, profile.muted, step, streak, voice]
  );

  selectOptionRef.current = handleSelectOption;

  const handleNextQuestion = useCallback(() => {
    if (phase !== 'playing' || answerPhase !== 'revealed' || !currentQuestion) return;
    const wasCorrect = selectedIndex === currentQuestion.correctIndex;

    if (!wasCorrect) {
      finishRun(score, correctCount, maxStreak, false);
      return;
    }

    if (step >= PRIZE_LADDER.length) {
      finishRun(score, correctCount, maxStreak, true);
      return;
    }

    setStep((s) => s + 1);
    setAnswerPhase('idle');
    setSelectedIndex(null);
    setEliminatedIndices([]);
    setHintVisible(false);
    setAudiencePoll(null);
  }, [answerPhase, correctCount, currentQuestion, finishRun, maxStreak, phase, score, selectedIndex, step]);

  const handleUseFiftyFifty = useCallback(() => {
    if (phase !== 'playing' || answerPhase !== 'idle' || lifelines.fiftyFifty || !currentQuestion) return;
    playLifelineSound(profile.muted);
    setLifelines((prev) => ({ ...prev, fiftyFifty: true }));
    setEliminatedIndices(computeEliminatedOptions(currentQuestion, runSalt));
  }, [answerPhase, currentQuestion, lifelines.fiftyFifty, phase, profile.muted, runSalt]);

  const handleUseHint = useCallback(() => {
    if (phase !== 'playing' || answerPhase !== 'idle' || lifelines.hint || !currentQuestion) return;
    playLifelineSound(profile.muted);
    setLifelines((prev) => ({ ...prev, hint: true }));
    setHintVisible(true);
  }, [answerPhase, currentQuestion, lifelines.hint, phase, profile.muted]);

  const handleUseAudience = useCallback(() => {
    if (phase !== 'playing' || answerPhase !== 'idle' || lifelines.audience || !currentQuestion) return;
    playLifelineSound(profile.muted);
    setLifelines((prev) => ({ ...prev, audience: true }));
    setAudiencePoll(computeAudiencePoll(currentQuestion, eliminatedIndices, runSalt));
  }, [answerPhase, currentQuestion, eliminatedIndices, lifelines.audience, phase, profile.muted, runSalt]);

  const handleLeaveGame = useCallback(() => {
    clearPendingTimer();
    abortPendingGeneration();
    voice.stopAll();
    voice.clearVoiceNotice();
    lastSpokenQuestionRef.current = null;
    lastSpokenWrongRef.current = null;
    setIsGenerating(false);
    setGenerationError(null);
    setGenerationErrorCode(null);
    setPhase('title');
    setAnswerPhase('idle');
    setSelectedIndex(null);
  }, [abortPendingGeneration, clearPendingTimer, voice]);

  // Reset spoken tracking whenever voice mode is turned off or player leaves playing
  useEffect(() => {
    if (!voice.voiceEnabled || phase !== 'playing') {
      lastSpokenQuestionRef.current = null;
      lastSpokenWrongRef.current = null;
    }
    if (phase !== 'playing') {
      voice.stopAll();
    }
  }, [phase, voice.voiceEnabled, voice.stopAll]);

  // Auto-read each new question + options A-D, then listen for the player's answer
  useEffect(() => {
    if (
      !voice.voiceEnabled ||
      phase !== 'playing' ||
      isGenerating ||
      generationError ||
      !currentQuestion ||
      answerPhase !== 'idle'
    ) {
      return;
    }
    const key = `${runSalt}-${step}`;
    if (lastSpokenQuestionRef.current === key) return;
    lastSpokenQuestionRef.current = key;
    const script = buildHostQuestionScript(currentQuestion, step, profile.language, eliminatedIndices);
    void voice.speakAndMaybeListen(script, 'question', true);
  }, [
    answerPhase,
    currentQuestion,
    eliminatedIndices,
    generationError,
    isGenerating,
    phase,
    profile.language,
    runSalt,
    step,
    voice.speakAndMaybeListen,
    voice.voiceEnabled,
  ]);

  // Auto-read dramatic technical feedback when the player misses a question
  useEffect(() => {
    if (
      !voice.voiceEnabled ||
      phase !== 'playing' ||
      !currentQuestion ||
      answerPhase !== 'revealed' ||
      selectedIndex === null ||
      selectedIndex === currentQuestion.correctIndex
    ) {
      return;
    }
    const wrongKey = `${runSalt}-${step}-wrong`;
    if (lastSpokenWrongRef.current === wrongKey) return;
    lastSpokenWrongRef.current = wrongKey;
    const script = buildHostWrongFeedbackScript(currentQuestion, profile.language);
    void voice.speakAndMaybeListen(script, 'feedback', false);
  }, [
    answerPhase,
    currentQuestion,
    phase,
    profile.language,
    runSalt,
    selectedIndex,
    step,
    voice.speakAndMaybeListen,
    voice.voiceEnabled,
  ]);

  const handleReplayQuestion = useCallback(() => {
    if (!currentQuestion || !voice.voiceEnabled) return;
    const script = buildHostQuestionScript(currentQuestion, step, profile.language, eliminatedIndices);
    void voice.speakAndMaybeListen(script, 'question', true);
  }, [currentQuestion, eliminatedIndices, profile.language, step, voice]);

  const toggleLanguage = useCallback(() => {
    setProfile((prev) => ({ ...prev, language: prev.language === 'en' ? 'es' : 'en' }));
  }, []);

  const toggleTheme = useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      theme: (prev.theme === 'dark' ? 'light' : 'dark') as ThemeMode,
    }));
  }, []);

  const toggleMute = useCallback(() => {
    setProfile((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleNameChange = useCallback((name: string) => {
    setProfile((prev) => ({ ...prev, playerName: name }));
  }, []);

  const handleCategoryChange = useCallback((category: CategoryId) => {
    setSelectedCategory(category);
    setIsCustomCategory(false);
    setCustomTopicError(null);
    const matching = TOPICS.filter((t) => t.categoryId === category);
    if (matching.length > 0) {
      setSelectedTopic((prev) => (matching.some((t) => t.id === prev) ? prev : matching[0].id));
    }
  }, []);

  const handleSelectCustomCategory = useCallback(() => {
    setIsCustomCategory(true);
    setIsCustomTopic(true);
    setCustomTopicError(null);
  }, []);

  const handleCustomCategoryChange = useCallback((value: string) => {
    setCustomCategoryInput(value);
  }, []);

  const handleTopicChange = useCallback((topic: TopicId) => {
    setIsCustomCategory(false);
    setIsCustomTopic(false);
    setCustomTopicError(null);
    setSelectedTopic(topic);
  }, []);

  const handleSelectCustomMode = useCallback(() => {
    setIsCustomTopic(true);
    setCustomTopicError(null);
  }, []);

  const handleCustomTopicChange = useCallback((value: string) => {
    setCustomTopicInput(value);
    setCustomTopicError(null);
  }, []);

  // Keyboard shortcuts across screens
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (inInput) return;

      if (phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
        return;
      }

      if (phase === 'playing' && !isGenerating && !generationError) {
        const upper = e.key.toUpperCase();
        if (answerPhase === 'idle') {
          if (upper === 'A' || e.key === '1') handleSelectOption(0);
          else if (upper === 'B' || e.key === '2') handleSelectOption(1);
          else if (upper === 'C' || e.key === '3') handleSelectOption(2);
          else if (upper === 'D' || e.key === '4') handleSelectOption(3);
        } else if (answerPhase === 'revealed' && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleNextQuestion();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answerPhase, generationError, handleNextQuestion, handleSelectOption, isGenerating, phase, startGame]);

  return (
    <div className="relative flex min-h-screen flex-col">
      <StudioBackdrop />

      {phase === 'title' && (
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
          onNameChange={handleNameChange}
          onCategoryChange={handleCategoryChange}
          onSelectCustomCategory={handleSelectCustomCategory}
          onCustomCategoryChange={handleCustomCategoryChange}
          onTopicChange={handleTopicChange}
          onSelectCustomMode={handleSelectCustomMode}
          onCustomTopicChange={handleCustomTopicChange}
          onStart={startGame}
          onToggleIntro={introAudio.toggleIntro}
          onToggleLanguage={toggleLanguage}
          onToggleTheme={toggleTheme}
          onToggleMute={toggleMute}
        />
      )}

      {phase !== 'title' && (
        <>
          <GameHeader
            language={profile.language as Language}
            theme={profile.theme}
            muted={profile.muted}
            playerName={profile.playerName.trim() || 'norkadev'}
            badgeCount={profile.unlockedBadges.length}
            showLeave={phase === 'playing'}
            showLanguageToggle={phase !== 'playing'}
            showVoiceToggle={phase === 'playing' && !voice.isVoiceUnavailable}
            voiceEnabled={voice.voiceEnabled}
            onToggleVoice={voice.toggleVoice}
            onToggleLanguage={toggleLanguage}
            onToggleTheme={toggleTheme}
            onToggleMute={toggleMute}
            onLeave={handleLeaveGame}
          />

          {phase === 'playing' && (
            <GameScreen
              topic={currentTopicMeta}
              question={currentQuestion}
              step={step}
              score={score}
              correctCount={correctCount}
              streak={streak}
              answerPhase={answerPhase}
              selectedIndex={selectedIndex}
              eliminatedIndices={eliminatedIndices}
              lifelines={lifelines}
              hintVisible={hintVisible}
              audiencePoll={audiencePoll}
              language={profile.language}
              isLoading={isGenerating}
              loadError={generationError}
              loadErrorCode={generationErrorCode}
              canRetry={!isPolicyErrorCode(generationErrorCode)}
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

          {phase === 'summary' && summary && (
            <SummaryScreen
              summary={summary}
              bestScore={profile.bestScore}
              language={profile.language}
              onPlayAgain={handlePlayAgain}
              onChangeTopic={handleLeaveGame}
            />
          )}

          <footer className="mx-auto w-full max-w-7xl border-t border-slate-900/8 px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8 dark:border-white/8 dark:text-slate-400">
            {profile.language === 'en'
              ? 'Interview Millionaire · Technical practice studio by norkadev'
              : 'Interview Millionaire · Estudio de práctica técnica por norkadev'}
          </footer>
        </>
      )}
    </div>
  );
}
