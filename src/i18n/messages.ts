import type { CategoryId, DifficultyLevel, Language } from '../game/types';

export const DIFFICULTY_LABELS: Record<DifficultyLevel, Record<Language, string>> = {
  beginner: { en: 'Beginner', es: 'Básico' },
  intermediate: { en: 'Intermediate', es: 'Intermedio' },
  senior: { en: 'Senior', es: 'Avanzado' },
};

const EN = {
  common: {
    brand: 'Interview Millionaire',
    footer: 'Interview Millionaire · Technical practice studio by norkadev',
    footerPrefix: 'Interview Millionaire · Technical practice studio by ',
    unmute: 'Unmute sound effects',
    mute: 'Mute sound effects',
    toLightMode: 'Switch to light mode',
    toDarkMode: 'Switch to dark mode',
    switchLanguage: 'Switch language to Spanish',
    pts: 'pts',
  },
  title: {
    stopIntroAria: 'Stop intro audio',
    playIntroAria: 'Play intro audio',
    stopIntro: 'Stop intro',
    playIntro: 'Play intro',
    headline: 'Every round raises the stakes.',
    subtitle:
      'Test real engineering concepts with formatted code snippets, three classic lifelines, and documented explanations.',
    playerNameLabel: 'Contestant name',
    playerNamePlaceholder: 'Enter your name',
    categoryLabel: 'Category',
    categoryGroupAria: 'Interview category',
    otherCategory: 'Other category',
    customCategoryLabel: 'Category name (optional)',
    customCategoryPlaceholder: 'e.g. Cloud Computing, Mechanics, Cooking',
    customCategoryHelp: 'Leave blank to use "General".',
    customTopicLabel: 'Topic name',
    customTopicAltLabel: 'Custom topic name',
    customTopicPlaceholder: 'e.g. Kubernetes, Engines, Baking',
    topicLabel: 'Topic',
    topicGroupAria: 'Interview topic',
    proposeTopic: 'Propose a topic',
    proposeTopicDesc: 'Generate 10 fresh questions on demand',
    generateAndStart: 'Generate & start game',
    startGame: 'Start 10-question game',
    bestScore: 'Best score:',
    shortcutsHint:
      'Enter to start · A–D or 1–4 to lock in an answer · 50:50, Hint, and Audience available once per run.',
    categoryPlaceholders: {
      languages: 'e.g. C#, Go, Rust',
      frameworks: 'e.g. Angular, Next.js, Django',
      databases: 'e.g. MongoDB, Cassandra, DynamoDB',
      ai: 'e.g. LangChain, Fine-tuning, Agents',
    } as Record<CategoryId, string>,
    customCategoryMissingTopic: 'Enter a topic name, for example Kubernetes, Engines, or Cooking.',
    customTopicMissing: 'Enter a topic name, for example C# or MongoDB.',
  },
  header: {
    badges: 'badges',
    muteVoice: 'Mute Voice',
    enableVoice: 'Enable Voice',
    leaveGame: 'Leave game',
  },
  ladder: {
    ariaLabel: 'Prize ladder',
    previewTitle: '10-Round Prize Ladder',
    activeTitle: 'Prize Ladder',
    checkpoints: '3 checkpoints',
    mobileToggle: 'Prize ladder',
    footnote: 'Q4 (1,000) and Q7 (10,000) lock in guaranteed points.',
  },
  skeleton: {
    messages: [
      'Checking topic & generating 10 fresh questions…',
      'Writing answer choices, hints, and explanations…',
      'Balancing difficulty from Beginner to Senior…',
    ],
    cancel: 'Cancel',
    stillGenerating: (topic: string) =>
      `Still generating "${topic}". You can wait a moment longer or cancel to go back.`,
    preparing: (topic: string) =>
      `Preparing custom deck for "${topic}". This usually takes a few seconds.`,
  },
  game: {
    activeQuestionAria: 'Active question',
    answerChoicesAria: 'Answer choices',
    answerLocked: 'Answer locked in…',
    questionOf: (step: number) => `Question ${step} of 10`,
    streakLabel: (streak: number) => `Streak ${streak}`,
    correctAnswerAria: 'Correct answer',
    incorrectAnswerAria: 'Incorrect answer',
    lifelinesHeading: 'Lifelines',
    hint: 'Hint',
    audienceMobile: 'Audience',
    audienceDesktop: 'Poll',
    audiencePollTitle: 'Audience poll',
    correctBanner: (pts: string) => `Correct · +${pts} pts`,
    incorrectBanner: (letter: string) => `Incorrect · Answer was ${letter}`,
    nextQuestion: 'Next question',
    viewSummary: 'View summary',
    errorUnsafeTitle: 'Topic not allowed',
    errorInvalidTitle: 'Topic not suitable',
    errorDefaultTitle: (topic: string) => `Could not prepare "${topic}"`,
    retry: 'Retry',
    chooseAnotherTopic: 'Choose another topic',
    backToSetup: 'Back to setup',
  },
  voice: {
    listening: 'Listening… say "Option A", "B", "C", or "D"',
    loading: 'Preparing host voice…',
    speaking: 'Host is reading the question…',
    ready: 'Voice interviewer ready',
    stop: 'Stop',
    answer: 'Answer',
    replay: 'Replay',
    unsupportedRecognition:
      'Your browser does not support speech recognition. Use click or keys A–D.',
    unrecognizedOption: (transcript: string) =>
      `Did not catch an option in "${transcript}". Say "Option A", "B", "C", or "D".`,
    eliminatedOption: (letter: string) =>
      `Option ${letter} was eliminated by 50:50. Choose another.`,
    micDenied:
      'Microphone permission denied. Enable it in your browser or answer with click/keyboard.',
    micListenError: 'Could not listen to the microphone. Tap the mic icon to retry.',
    micStartError: 'Could not start the microphone. Tap the mic button to try again.',
    cooldownNotice: 'Host voice is unavailable right now; you can keep playing normally.',
    transientNotice: 'Could not play voice right now.',
  },
  summary: {
    victoryHeadline: 'Full Ladder Cleared.',
    roundCompleteHeadline: 'Round Complete.',
    finalScore: 'Final score',
    guaranteed: 'Guaranteed',
    correct: 'Correct',
    bestRecord: 'Best record',
    badgesUnlocked: 'Badges unlocked this run',
    playAgain: 'Play again',
    changeTopic: 'Change track',
  },
  errors: {
    missingApiKey:
      'The question service is not configured yet. Please add an API key on the server.',
    invalidApiKey:
      'Configured API keys were rejected. Please verify your server environment variables.',
    quotaExceeded:
      'Rate limit or quota reached across available providers. Please wait a moment and try again.',
    unsafeTopic:
      'This topic is not allowed because it may affect human safety or wellbeing. Please choose a safe technical or practical topic.',
    invalidTopic: 'Please enter a valid technical or practical topic name.',
    invalidCategory: 'Please enter a valid category.',
    timeout: 'Generating this topic took too long. Please try again.',
    generationFailed: 'Could not generate questions right now. Please try again.',
    networkError:
      'Network error while generating questions. Please check your connection and try again.',
  },
};

export type AppMessages = typeof EN;

const ES: AppMessages = {
  common: {
    brand: 'Interview Millionaire',
    footer: 'Interview Millionaire · Estudio de práctica técnica por norkadev',
    footerPrefix: 'Interview Millionaire · Estudio de práctica técnica por ',
    unmute: 'Activar sonido',
    mute: 'Silenciar sonido',
    toLightMode: 'Cambiar a modo claro',
    toDarkMode: 'Cambiar a modo oscuro',
    switchLanguage: 'Cambiar idioma a inglés',
    pts: 'pts',
  },
  title: {
    stopIntroAria: 'Detener intro',
    playIntroAria: 'Escuchar intro',
    stopIntro: 'Detener intro',
    playIntro: 'Escuchar intro',
    headline: 'Cada ronda sube la apuesta.',
    subtitle:
      'Practica conceptos reales de ingeniería con código formateado, tres comodines clásicos y explicaciones con fuentes.',
    playerNameLabel: 'Nombre del participante',
    playerNamePlaceholder: 'Escribe tu nombre',
    categoryLabel: 'Categoría',
    categoryGroupAria: 'Categoría de entrevista',
    otherCategory: 'Otra categoría',
    customCategoryLabel: 'Nombre de la categoría (opcional)',
    customCategoryPlaceholder: 'ej. Cloud Computing, Mecánica, Cocina',
    customCategoryHelp: 'Si lo dejas vacío se usará "General".',
    customTopicLabel: 'Nombre del tema',
    customTopicAltLabel: 'Nombre del tema personalizado',
    customTopicPlaceholder: 'ej. Kubernetes, Motores, Repostería',
    topicLabel: 'Tema',
    topicGroupAria: 'Tema de entrevista',
    proposeTopic: 'Proponer tema',
    proposeTopicDesc: 'Genera 10 preguntas a medida',
    generateAndStart: 'Generar e iniciar partida',
    startGame: 'Iniciar partida de 10 preguntas',
    bestScore: 'Mejor puntaje:',
    shortcutsHint:
      'Enter para iniciar · A–D o 1–4 para responder · 50:50, Pista y Público disponibles una vez por partida.',
    categoryPlaceholders: {
      languages: 'ej. C#, Go, Rust',
      frameworks: 'ej. Angular, Next.js, Django',
      databases: 'ej. MongoDB, Cassandra, DynamoDB',
      ai: 'ej. LangChain, Fine-tuning, Agentes',
    },
    customCategoryMissingTopic: 'Escribe un tema, por ejemplo Kubernetes, Motores o Cocina.',
    customTopicMissing: 'Escribe un tema, por ejemplo C# o MongoDB.',
  },
  header: {
    badges: 'logros',
    muteVoice: 'Silenciar Voz',
    enableVoice: 'Activar Voz',
    leaveGame: 'Salir',
  },
  ladder: {
    ariaLabel: 'Escalera de premios',
    previewTitle: 'Escalera de 10 Rondas',
    activeTitle: 'Escalera',
    checkpoints: '3 seguros',
    mobileToggle: 'Escalera',
    footnote: 'Q4 (1,000) y Q7 (10,000) aseguran puntos garantizados.',
  },
  skeleton: {
    messages: [
      'Validando el tema y generando 10 preguntas nuevas…',
      'Redactando opciones, pistas y explicaciones…',
      'Ajustando dificultad de Básico a Avanzado…',
    ],
    cancel: 'Cancelar',
    stillGenerating: (topic: string) =>
      `Seguimos generando "${topic}". Puedes esperar un poco más o cancelar para volver.`,
    preparing: (topic: string) =>
      `Preparando preguntas personalizadas para "${topic}". Suele tardar unos segundos.`,
  },
  game: {
    activeQuestionAria: 'Pregunta activa',
    answerChoicesAria: 'Opciones de respuesta',
    answerLocked: 'Respuesta fijada…',
    questionOf: (step: number) => `Pregunta ${step} de 10`,
    streakLabel: (streak: number) => `Racha ${streak}`,
    correctAnswerAria: 'Respuesta correcta',
    incorrectAnswerAria: 'Respuesta incorrecta',
    lifelinesHeading: 'Comodines',
    hint: 'Pista',
    audienceMobile: 'Público',
    audienceDesktop: 'Público',
    audiencePollTitle: 'Votación del público',
    correctBanner: (pts: string) => `Correcto · +${pts} pts`,
    incorrectBanner: (letter: string) => `Incorrecto · La respuesta era ${letter}`,
    nextQuestion: 'Siguiente pregunta',
    viewSummary: 'Ver resumen',
    errorUnsafeTitle: 'Tema no permitido',
    errorInvalidTitle: 'Tema no válido',
    errorDefaultTitle: (topic: string) => `No se pudo preparar "${topic}"`,
    retry: 'Reintentar',
    chooseAnotherTopic: 'Elegir otro tema',
    backToSetup: 'Volver al inicio',
  },
  voice: {
    listening: 'Escuchando… di "Opción A", "La B", "C" o "D"',
    loading: 'Preparando voz de la presentadora…',
    speaking: 'La presentadora está leyendo…',
    ready: 'Entrevistador por voz listo',
    stop: 'Detener',
    answer: 'Hablar',
    replay: 'Repetir',
    unsupportedRecognition:
      'Tu navegador no soporta reconocimiento de voz. Puedes elegir la opción con clic o teclado (A–D).',
    unrecognizedOption: (transcript: string) =>
      `No reconocí una opción en "${transcript}". Di "Opción A", "La B", "C" o "D".`,
    eliminatedOption: (letter: string) =>
      `La opción ${letter} ya fue eliminada con 50:50. Elige otra.`,
    micDenied:
      'Permiso de micrófono denegado. Habilítalo en tu navegador o responde con clic/teclado.',
    micListenError: 'No se pudo escuchar el micrófono. Pulsa el ícono del micrófono para reintentar.',
    micStartError: 'No se pudo iniciar el micrófono. Pulsa el botón de micrófono para intentarlo.',
    cooldownNotice:
      'La voz de la presentadora no está disponible por ahora; puedes seguir jugando normalmente.',
    transientNotice: 'No se pudo reproducir la voz en este momento.',
  },
  summary: {
    victoryHeadline: 'Escalera Completa.',
    roundCompleteHeadline: 'Partida Finalizada.',
    finalScore: 'Puntaje final',
    guaranteed: 'Asegurado',
    correct: 'Aciertos',
    bestRecord: 'Récord',
    badgesUnlocked: 'Logros desbloqueados',
    playAgain: 'Jugar de nuevo',
    changeTopic: 'Cambiar tema',
  },
  errors: {
    missingApiKey:
      'El servicio de preguntas aún no está configurado. Agrega una clave de API en el servidor.',
    invalidApiKey:
      'Las claves de API configuradas fueron rechazadas. Verifica tus variables de entorno en el servidor.',
    quotaExceeded:
      'Se alcanzó el límite de solicitudes o cuota en los proveedores disponibles. Espera un momento e inténtalo de nuevo.',
    unsafeTopic:
      'Este tema no está permitido porque puede atentar contra la seguridad o el bienestar de las personas. Elige un tema técnico o práctico seguro.',
    invalidTopic: 'Por favor ingresa un tema técnico o práctico válido.',
    invalidCategory: 'Por favor ingresa una categoría válida.',
    timeout: 'La generación tardó demasiado. Inténtalo de nuevo.',
    generationFailed: 'No se pudieron generar las preguntas en este momento. Inténtalo de nuevo.',
    networkError:
      'Error de red al generar las preguntas. Revisa tu conexión e inténtalo de nuevo.',
  },
};

export const MESSAGES: Record<Language, AppMessages> = {
  en: EN,
  es: ES,
};

export function getMessages(language: Language): AppMessages {
  return MESSAGES[language];
}

export function localizeGenerationError(
  code: string | undefined,
  serverMessage: string,
  language: Language
): string {
  const { errors } = getMessages(language);
  switch (code) {
    case 'MISSING_API_KEY':
      return errors.missingApiKey;
    case 'API_KEY_INVALID':
      return errors.invalidApiKey;
    case 'QUOTA_EXCEEDED':
      return errors.quotaExceeded;
    case 'UNSAFE_TOPIC':
      return serverMessage || errors.unsafeTopic;
    case 'INVALID_TOPIC':
      return serverMessage || errors.invalidTopic;
    case 'INVALID_CATEGORY':
      return serverMessage || errors.invalidCategory;
    case 'TIMEOUT':
      return errors.timeout;
    case 'GENERATION_FAILED':
      return errors.generationFailed;
    default:
      return serverMessage;
  }
}

export function isPolicyErrorCode(code: string | null | undefined): boolean {
  return code === 'UNSAFE_TOPIC' || code === 'INVALID_TOPIC' || code === 'INVALID_CATEGORY';
}
