import {
  classifyUpstreamError,
  TopicPolicyError,
  type ProviderAttempt,
  type ProviderId,
  type QuestionProvider,
  type SupportedLanguage,
} from './types.js';

export interface FallbackRunResult<T> {
  value: T;
  providerId: ProviderId;
  model: string;
  usedFallback: boolean;
  fallbackFrom: ProviderId | null;
  attempts: ProviderAttempt[];
}

export interface CircuitState {
  consecutiveFailures: number;
  openedUntil: number;
}

const CIRCUIT_TRIP_CODES = new Set(['MODEL_BUSY', 'QUOTA_EXCEEDED']);

/**
 * Lightweight per-instance circuit breaker (closed -> open -> half-open).
 * Avoids repeatedly hitting a provider experiencing sustained 503/429 outages
 * across consecutive requests on a warm serverless instance.
 */
export class ProviderCircuitBreaker {
  private readonly states = new Map<ProviderId, CircuitState>();
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly now: () => number;

  constructor(options?: {
    failureThreshold?: number;
    cooldownMs?: number;
    now?: () => number;
  }) {
    this.failureThreshold = options?.failureThreshold ?? 2;
    this.cooldownMs = options?.cooldownMs ?? 45_000;
    this.now = options?.now ?? (() => Date.now());
  }

  isOpen(providerId: ProviderId): boolean {
    const state = this.states.get(providerId);
    if (!state || state.openedUntil === 0) return false;
    if (this.now() >= state.openedUntil) {
      // Half-open: allow one probe request through.
      state.openedUntil = 0;
      return false;
    }
    return true;
  }

  recordSuccess(providerId: ProviderId): void {
    this.states.delete(providerId);
  }

  recordFailure(providerId: ProviderId, errorCode?: string): boolean {
    if (!errorCode || !CIRCUIT_TRIP_CODES.has(errorCode)) return false;
    const current = this.states.get(providerId) ?? { consecutiveFailures: 0, openedUntil: 0 };
    const consecutiveFailures = current.consecutiveFailures + 1;
    const tripped = consecutiveFailures >= this.failureThreshold;
    this.states.set(providerId, {
      consecutiveFailures,
      openedUntil: tripped ? this.now() + this.cooldownMs : 0,
    });
    return tripped;
  }

  reset(): void {
    this.states.clear();
  }
}

export const defaultCircuitBreaker = new ProviderCircuitBreaker();

export interface FallbackRunOptions {
  stage: 'screen' | 'generate';
  failedProviders: Set<ProviderId>;
  retryDelayMs?: number;
  deadlineAt?: number;
  minAttemptBudgetMs?: number;
  circuitBreaker?: ProviderCircuitBreaker;
  logger?: (entry: Record<string, unknown>) => void;
}

export class AllProvidersFailedError extends Error {
  readonly attempts: ProviderAttempt[];

  constructor(attempts: ProviderAttempt[]) {
    super('All configured LLM providers failed.');
    this.name = 'AllProvidersFailedError';
    this.attempts = attempts;
  }
}

export async function runWithFallback<T>(
  providers: QuestionProvider[],
  execute: (provider: QuestionProvider, remainingBudgetMs: number | undefined) => Promise<T>,
  options: FallbackRunOptions
): Promise<FallbackRunResult<T>> {
  const attempts: ProviderAttempt[] = [];
  const log =
    options.logger ??
    ((entry: Record<string, unknown>) => {
      console.info('[llm-fallback]', JSON.stringify(entry));
    });

  // Skip providers that already failed earlier in the same HTTP request or
  // whose circuit breaker is currently open. Always fail open to the full list
  // if every provider would otherwise be filtered out.
  const healthyRequestCandidates = providers.filter((p) => !options.failedProviders.has(p.id));
  const circuitCandidates = options.circuitBreaker
    ? healthyRequestCandidates.filter((p) => !options.circuitBreaker!.isOpen(p.id))
    : healthyRequestCandidates;
  const pool =
    circuitCandidates.length > 0
      ? circuitCandidates
      : healthyRequestCandidates.length > 0
        ? healthyRequestCandidates
        : providers;

  // When only one provider is in the pool, allow one quick retry on transient
  // MODEL_BUSY spikes (e.g. brief upstream 503 bursts). With multiple providers
  // available, jump straight to the next healthy provider for lowest latency.
  const maxAttemptsPerProvider = pool.length === 1 ? 2 : 1;
  const retryDelayMs = options.retryDelayMs ?? 450;
  const minAttemptBudgetMs = options.minAttemptBudgetMs ?? 1_500;

  for (let i = 0; i < pool.length; i++) {
    const provider = pool[i];

    for (let attemptIdx = 0; attemptIdx < maxAttemptsPerProvider; attemptIdx++) {
      const remainingBudgetMs =
        options.deadlineAt !== undefined ? options.deadlineAt - Date.now() : undefined;
      if (remainingBudgetMs !== undefined && remainingBudgetMs < minAttemptBudgetMs) {
        log({
          stage: options.stage,
          provider: provider.id,
          model: provider.model,
          ok: false,
          errorCode: 'TIMEOUT',
          detail: 'deadline_exhausted',
          remainingMs: Math.max(0, remainingBudgetMs),
        });
        if (attempts.length === 0) {
          attempts.push({
            providerId: provider.id,
            model: provider.model,
            ok: false,
            durationMs: 0,
            errorCode: 'TIMEOUT',
            detail: 'deadline_exhausted',
          });
        }
        throw new AllProvidersFailedError(attempts);
      }

      const startedAt = Date.now();
      try {
        const value = await execute(provider, remainingBudgetMs);
        const durationMs = Date.now() - startedAt;
        options.circuitBreaker?.recordSuccess(provider.id);
        attempts.push({
          providerId: provider.id,
          model: provider.model,
          ok: true,
          durationMs,
        });

        const primaryId = providers[0]?.id;
        const usedFallback = Boolean(primaryId && provider.id !== primaryId);
        const fallbackFrom = usedFallback ? primaryId : null;

        log({
          stage: options.stage,
          provider: provider.id,
          model: provider.model,
          ok: true,
          usedFallback,
          ...(fallbackFrom ? { fallbackFrom } : {}),
          durationMs,
        });

        return {
          value,
          providerId: provider.id,
          model: provider.model,
          usedFallback,
          fallbackFrom,
          attempts,
        };
      } catch (err) {
        // Policy rejections MUST stop the chain immediately across all providers.
        if (err instanceof TopicPolicyError) {
          log({
            stage: options.stage,
            provider: provider.id,
            model: provider.model,
            ok: false,
            policyCode: err.code,
            durationMs: Date.now() - startedAt,
          });
          throw err;
        }

        const classified = classifyUpstreamError(err, provider.id);
        const durationMs = Date.now() - startedAt;
        attempts.push({
          providerId: provider.id,
          model: provider.model,
          ok: false,
          durationMs,
          errorCode: classified.code,
          ...(classified.detail ? { detail: classified.detail } : {}),
        });

        const canRetrySameProvider =
          attemptIdx + 1 < maxAttemptsPerProvider &&
          classified.retryable &&
          classified.code === 'MODEL_BUSY';

        if (canRetrySameProvider) {
          const budgetLeftAfterDelay =
            options.deadlineAt !== undefined
              ? options.deadlineAt - Date.now() - retryDelayMs
              : undefined;
          if (budgetLeftAfterDelay === undefined || budgetLeftAfterDelay >= minAttemptBudgetMs) {
            if (retryDelayMs > 0) {
              await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
            }
            continue;
          }
        }

        options.failedProviders.add(provider.id);
        const circuitOpened =
          options.circuitBreaker?.recordFailure(provider.id, classified.code) ?? false;

        const nextProvider = i + 1 < pool.length ? pool[i + 1].id : null;

        log({
          stage: options.stage,
          provider: provider.id,
          model: provider.model,
          ok: false,
          errorCode: classified.code,
          ...(classified.detail ? { detail: classified.detail } : {}),
          ...(circuitOpened ? { circuitOpen: true } : {}),
          ...(nextProvider ? { fallbackTo: nextProvider } : {}),
          durationMs,
        });

        if (!classified.retryable) {
          throw new AllProvidersFailedError(attempts);
        }
        break;
      }
    }
  }

  throw new AllProvidersFailedError(attempts);
}

export interface ConsolidatedErrorResponse {
  status: number;
  code: string;
  error: string;
}

export function consolidateFallbackError(
  attempts: ProviderAttempt[],
  language: SupportedLanguage
): ConsolidatedErrorResponse {
  const codes = new Set(attempts.map((a) => a.errorCode).filter(Boolean));

  if (codes.size > 0 && Array.from(codes).every((c) => c === 'API_KEY_INVALID')) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      error:
        language === 'es'
          ? 'Ninguna clave de API configurada fue aceptada. Verifica las variables de entorno en el servidor.'
          : 'Configured API keys were rejected. Please verify your server environment variables.',
    };
  }

  if (codes.has('QUOTA_EXCEEDED')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      error:
        language === 'es'
          ? 'Se alcanzó el límite de uso en todos los proveedores disponibles. Espera un momento o añade una clave de respaldo.'
          : 'Rate limit or quota reached across all available providers. Please wait a moment or add a fallback API key.',
    };
  }

  if (codes.has('MODEL_BUSY')) {
    return {
      status: 503,
      code: 'MODEL_BUSY',
      error:
        language === 'es'
          ? 'Los servicios de preguntas están con alta demanda temporal. Intenta de nuevo en unos segundos.'
          : 'The question generators are temporarily experiencing high demand. Please try again in a few seconds.',
    };
  }

  if (codes.has('TIMEOUT')) {
    return {
      status: 504,
      code: 'TIMEOUT',
      error:
        language === 'es'
          ? 'Generar este tema tardó demasiado en los proveedores disponibles. Intenta de nuevo.'
          : 'Generating this topic took too long across available providers. Please try again.',
    };
  }

  return {
    status: 502,
    code: 'GENERATION_FAILED',
    error:
      language === 'es'
        ? 'No se pudieron generar las preguntas en este momento. Intenta de nuevo.'
        : 'Could not generate questions right now. Please try again.',
  };
}
