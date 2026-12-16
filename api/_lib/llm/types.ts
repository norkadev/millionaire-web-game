export type SupportedLanguage = 'en' | 'es';

export type ProviderId = 'gemini' | 'groq' | 'openrouter';

export type PolicyErrorCode = 'UNSAFE_TOPIC' | 'INVALID_TOPIC' | 'INVALID_CATEGORY';

export type ProviderErrorCode =
  | 'QUOTA_EXCEEDED'
  | 'API_KEY_INVALID'
  | 'MODEL_BUSY'
  | 'TIMEOUT'
  | 'INVALID_OUTPUT'
  | 'PROVIDER_ERROR';

export interface ScreeningInput {
  category: string;
  topic: string;
  language: SupportedLanguage;
  timeoutMs: number;
}

export interface GenerateQuestionsInput {
  category: string;
  topic: string;
  topicSlug: string;
  language: SupportedLanguage;
  timeoutMs: number;
  runSeed: string;
  focusAngle: string;
}

export interface QuestionProvider {
  readonly id: ProviderId;
  readonly model: string;
  screenTopic(input: ScreeningInput): Promise<void>;
  generateQuestions(input: GenerateQuestionsInput): Promise<unknown>;
}

export interface ProviderAttempt {
  providerId: ProviderId;
  model: string;
  ok: boolean;
  durationMs: number;
  errorCode?: ProviderErrorCode;
  detail?: string;
}

export class TopicPolicyError extends Error {
  readonly code: PolicyErrorCode;

  constructor(code: PolicyErrorCode, message: string) {
    super(message);
    this.name = 'TopicPolicyError';
    this.code = code;
  }
}

export class ProviderError extends Error {
  readonly providerId: ProviderId;
  readonly code: ProviderErrorCode;
  readonly status?: number;
  readonly retryable: boolean;
  readonly detail?: string;

  constructor(
    providerId: ProviderId,
    code: ProviderErrorCode,
    message: string,
    options?: { status?: number; retryable?: boolean; detail?: string }
  ) {
    super(message);
    this.name = 'ProviderError';
    this.providerId = providerId;
    this.code = code;
    this.status = options?.status;
    this.retryable = options?.retryable ?? true;
    this.detail = options?.detail;
  }
}

export function defaultPolicyMessage(code: PolicyErrorCode, language: SupportedLanguage): string {
  if (code === 'UNSAFE_TOPIC') {
    return language === 'es'
      ? 'Este tema no está permitido porque puede atentar contra la seguridad o el bienestar de las personas. Elige un tema técnico o práctico seguro.'
      : 'This topic is not allowed because it may affect human safety or wellbeing. Please choose a safe technical or practical topic.';
  }
  if (code === 'INVALID_CATEGORY') {
    return language === 'es'
      ? 'La categoría no parece válida. Usa una categoría técnica, científica o práctica (o déjala vacía para usar "General").'
      : 'This category does not look valid. Use a technical, scientific, or practical category (or leave it blank to use "General").';
  }
  return language === 'es'
    ? 'El tema no parece válido para una trivia técnica o práctica. Prueba con algo como Rust, Cocina, Mecánica o Kubernetes.'
    : 'This topic does not look valid for a technical or practical quiz. Try something like Rust, Cooking, Mechanics, or Kubernetes.';
}

export function classifyUpstreamError(err: unknown, providerId: ProviderId): ProviderError {
  if (err instanceof ProviderError) return err;
  const rawMsg = err instanceof Error ? err.message : String(err);

  if (/RESOURCE_EXHAUSTED|\b429\b|rate.?limit|quota|insufficient.?quota/i.test(rawMsg)) {
    return new ProviderError(providerId, 'QUOTA_EXCEEDED', 'Provider quota or rate limit reached.', {
      status: 429,
      retryable: true,
    });
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|\b401\b|\b403\b|unauthorized|invalid.?api.?key/i.test(rawMsg)) {
    return new ProviderError(providerId, 'API_KEY_INVALID', 'Provider API key was rejected.', {
      status: 403,
      retryable: true,
    });
  }
  if (/timed out|timeout|AbortError|aborted/i.test(rawMsg)) {
    return new ProviderError(providerId, 'TIMEOUT', 'Provider request timed out.', {
      status: 504,
      retryable: true,
    });
  }
  if (/\b503\b|\b502\b|UNAVAILABLE|overloaded|high demand|temporarily/i.test(rawMsg)) {
    return new ProviderError(providerId, 'MODEL_BUSY', 'Provider is temporarily unavailable.', {
      status: 503,
      retryable: true,
    });
  }
  if (/JSON|Empty response|Expected 10 valid questions|Unexpected token|invalid.*output/i.test(rawMsg)) {
    const countMatch = rawMsg.match(/Expected 10 valid questions, received (\d+)/i);
    const detail = countMatch
      ? `count_${countMatch[1]}_of_10`
      : /Empty response/i.test(rawMsg)
        ? 'empty_response'
        : /expected a JSON array/i.test(rawMsg)
          ? 'missing_questions_array'
          : 'invalid_json';
    return new ProviderError(providerId, 'INVALID_OUTPUT', 'Provider returned invalid structured output.', {
      status: 502,
      retryable: true,
      detail,
    });
  }

  return new ProviderError(providerId, 'PROVIDER_ERROR', 'Provider request failed.', {
    status: 502,
    retryable: true,
  });
}

export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}
