import crypto from 'crypto';
import type { ServerResponse } from 'http';
import {
  assessTopicInputFormat,
  isBuiltinTrack,
  validateGeneratedQuestions,
} from '../../src/game/customDeck.js';
import {
  ensurePostMethod,
  readJsonBody,
  RequestBodyError,
  sanitizeLabel,
  sendJson,
  toTopicSlug,
  type NodeRequest,
} from '../_lib/http.js';
import {
  AllProvidersFailedError,
  consolidateFallbackError,
  runWithFallback,
} from '../_lib/llm/orchestrator.js';
import { FOCUS_ANGLES } from '../_lib/llm/prompts.js';
import { createConfiguredProviders } from '../_lib/llm/registry.js';
import {
  defaultPolicyMessage,
  TopicPolicyError,
  type ProviderId,
  type SupportedLanguage,
} from '../_lib/llm/types.js';

const MAX_BODY_BYTES = 16 * 1024;
const SCREEN_TIMEOUT_MS = 6_000;
const GENERATE_TIMEOUT_MS = 16_000;

export default async function handler(req: NodeRequest, res: ServerResponse): Promise<void> {
  if (!ensurePostMethod(req, res)) return;

  let language: SupportedLanguage = 'en';

  try {
    const body = await readJsonBody(req, { maxBytes: MAX_BODY_BYTES, hardCapBytes: 256 * 1024 });
    language = body.language === 'es' ? 'es' : 'en';
    const category = sanitizeLabel(body.category);
    const topic = sanitizeLabel(body.topic);

    // Layer 1: Instant 0ms deterministic format & spam validation
    const formatCheck = assessTopicInputFormat(category, topic);
    if (!formatCheck.ok && formatCheck.code) {
      sendJson(res, 400, {
        error: defaultPolicyMessage(formatCheck.code, language),
        code: formatCheck.code,
      });
      return;
    }

    const providers = createConfiguredProviders(process.env);
    if (providers.length === 0) {
      sendJson(res, 503, {
        error:
          language === 'es'
            ? 'No hay ninguna clave de API configurada (GEMINI_API_KEY, GROQ_API_KEY u OPENROUTER_API_KEY).'
            : 'No LLM API key is configured. Add GEMINI_API_KEY, GROQ_API_KEY, or OPENROUTER_API_KEY in your environment variables.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const failedProviders = new Set<ProviderId>();

    // Layer 2: Safety & appropriateness screening with automatic fallback on
    // provider outages (policy rejections halt the chain immediately).
    if (!isBuiltinTrack(category, topic)) {
      await runWithFallback(
        providers,
        (provider) =>
          provider.screenTopic({
            category,
            topic,
            language,
            timeoutMs: SCREEN_TIMEOUT_MS,
          }),
        { stage: 'screen', failedProviders }
      );
    }

    // Layer 3: Always generate 10 fresh randomized questions using the first
    // healthy provider in the configured fallback chain.
    const topicSlug = toTopicSlug(topic);
    const runSeed = crypto.randomUUID().slice(0, 8);
    const focusAngle = FOCUS_ANGLES[crypto.randomInt(0, FOCUS_ANGLES.length)];

    const result = await runWithFallback(
      providers,
      async (provider) => {
        const rawQuestions = await provider.generateQuestions({
          category,
          topic,
          topicSlug,
          language,
          timeoutMs: GENERATE_TIMEOUT_MS,
          runSeed,
          focusAngle,
        });
        return validateGeneratedQuestions(rawQuestions, topicSlug);
      },
      { stage: 'generate', failedProviders }
    );

    console.info(
      '[questions-api]',
      JSON.stringify({
        provider: result.providerId,
        model: result.model,
        usedFallback: result.usedFallback,
        fallbackFrom: result.fallbackFrom,
        activeChain: providers.map((p) => p.id),
        questionCount: result.value.length,
      })
    );

    sendJson(res, 200, {
      category,
      topic,
      language,
      questions: result.value,
      provider: result.providerId,
      model: result.model,
      usedFallback: result.usedFallback,
      fallbackFrom: result.fallbackFrom,
    });
  } catch (err) {
    if (err instanceof RequestBodyError) {
      sendJson(res, err.status, {
        error: err.message,
        code: err.code,
      });
      return;
    }

    if (err instanceof TopicPolicyError) {
      sendJson(res, 400, {
        error: err.message,
        code: err.code,
      });
      return;
    }

    if (err instanceof AllProvidersFailedError) {
      const consolidated = consolidateFallbackError(err.attempts, language);
      sendJson(res, consolidated.status, {
        error: consolidated.error,
        code: consolidated.code,
      });
      return;
    }

    const rawMsg = err instanceof Error ? err.message : 'Failed to generate questions.';
    console.error('[api/questions/generate]', rawMsg);
    sendJson(res, 502, {
      error:
        language === 'es'
          ? 'No se pudieron generar las preguntas en este momento. Intenta de nuevo.'
          : 'Could not generate questions right now. Please try again.',
      code: 'GENERATION_FAILED',
    });
  }
}
