import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';
import {
  assessTopicInputFormat,
  isBuiltinTrack,
  validateGeneratedQuestions,
} from '../../src/game/customDeck.js';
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

type NodeRequest = IncomingMessage & {
  body?: unknown;
  method?: string;
};

const MAX_BODY_BYTES = 16 * 1024;
const SCREEN_TIMEOUT_MS = 6_000;
const GENERATE_TIMEOUT_MS = 16_000;

class RequestBodyError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'RequestBodyError';
    this.status = status;
    this.code = code;
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: NodeRequest): Promise<Record<string, unknown>> {
  if (req.body !== undefined) {
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      return req.body as Record<string, unknown>;
    }
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        throw new RequestBodyError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.');
      }
      try {
        const parsed = JSON.parse(req.body);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        throw new RequestBodyError(400, 'INVALID_JSON', 'Invalid JSON body.');
      }
    }
    throw new RequestBodyError(400, 'INVALID_JSON', 'Expected a JSON object.');
  }

  return new Promise<Record<string, unknown>>((resolve, reject) => {
    let totalBytes = 0;
    let settled = false;
    let tooLarge = false;
    const hardCapBytes = 256 * 1024;
    const chunks: Buffer[] = [];

    const fail = (err: RequestBodyError) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > hardCapBytes) {
        fail(new RequestBodyError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.'));
        req.destroy();
        return;
      }
      if (totalBytes > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      if (tooLarge) {
        fail(new RequestBodyError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.'));
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        settled = true;
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          settled = true;
          resolve(parsed as Record<string, unknown>);
          return;
        }
        fail(new RequestBodyError(400, 'INVALID_JSON', 'Expected a JSON object.'));
      } catch {
        fail(new RequestBodyError(400, 'INVALID_JSON', 'Invalid JSON body.'));
      }
    });

    req.on('error', () => {
      fail(new RequestBodyError(400, 'INVALID_JSON', 'Could not read request body.'));
    });
  });
}

function sanitizeLabel(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 60);
}

function toSlug(input: string): string {
  const slug = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'custom';
}

export default async function handler(req: NodeRequest, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, {
      error: 'Method not allowed. Use POST.',
      code: 'METHOD_NOT_ALLOWED',
    });
    return;
  }

  let language: SupportedLanguage = 'en';

  try {
    const body = await readJsonBody(req);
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
    const topicSlug = toSlug(topic);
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
