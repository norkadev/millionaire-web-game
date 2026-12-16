import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI } from '@google/genai';
import { wrapPcmInWav } from '../src/game/voice.js';

type NodeRequest = IncomingMessage & {
  body?: unknown;
  method?: string;
};

const MAX_BODY_BYTES = 8 * 1024;
const MAX_TEXT_CHARS = 1800;
const TTS_TIMEOUT_MS = 18_000;
const DEFAULT_VOICE = 'Kore';
const TTS_MODEL = 'gemini-2.5-flash-preview-tts';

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

let cachedClient: { key: string; client: GoogleGenAI } | null = null;

function getAiClient(apiKey: string): GoogleGenAI {
  if (!cachedClient || cachedClient.key !== apiKey) {
    cachedClient = {
      key: apiKey,
      client: new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      }),
    };
  }
  return cachedClient.client;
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
    const hardCapBytes = 128 * 1024;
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

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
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

function parseSampleRate(mimeType: string | undefined): number {
  if (!mimeType) return 24000;
  const match = mimeType.match(/rate=(\d+)/i);
  const parsed = match ? Number(match[1]) : 24000;
  return Number.isFinite(parsed) && parsed >= 8000 && parsed <= 48000 ? parsed : 24000;
}

function buildActingPrompt(text: string, kind: 'question' | 'feedback', language: 'en' | 'es'): string {
  if (language === 'es') {
    if (kind === 'feedback') {
      return `Presentadora femenina de concurso de TV en vivo. Habla en español con tono cálido, claro y ritmo ágil (sin pausas largas). Lee exactamente:\n\n${text}`;
    }
    return `Presentadora femenina de concurso de TV en vivo. Habla en español con voz firme, elegante y ritmo ágil (pausas muy cortas entre opciones). Lee exactamente:\n\n${text}`;
  }

  if (kind === 'feedback') {
    return `Female live TV quiz-show host. Speak with warm, clear, brisk pacing (no long pauses). Read exactly:\n\n${text}`;
  }
  return `Female live TV quiz-show host. Speak with crisp, confident, brisk pacing (short natural pauses between options). Read exactly:\n\n${text}`;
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

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      sendJson(res, 503, {
        error: 'GEMINI_API_KEY is not configured.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = await readJsonBody(req);
    const rawText = typeof body.text === 'string' ? body.text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim() : '';
    const text = rawText.slice(0, MAX_TEXT_CHARS);
    const kind: 'question' | 'feedback' = body.kind === 'feedback' ? 'feedback' : 'question';
    const language: 'en' | 'es' = body.language === 'en' ? 'en' : 'es';
    const requestedVoice = body.voice === 'Puck' ? 'Puck' : DEFAULT_VOICE;

    if (!text) {
      sendJson(res, 400, {
        error: 'Text is required for speech synthesis.',
        code: 'INVALID_TEXT',
      });
      return;
    }

    const ai = getAiClient(apiKey);
    const prompt = buildActingPrompt(text, kind, language);

    const response = await withTimeout(
      ai.models.generateContent({
        model: TTS_MODEL,
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: requestedVoice },
            },
          },
        },
      }),
      TTS_TIMEOUT_MS,
      'Gemini TTS'
    );

    const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    const base64Data = inlineData?.data;
    const sourceMime = inlineData?.mimeType || 'audio/L16;codec=pcm;rate=24000';

    if (!base64Data) {
      throw new Error('Empty audio payload received from Gemini TTS.');
    }

    const rawBytes = Buffer.from(base64Data, 'base64');
    const isAlreadyWav = /wav/i.test(sourceMime);
    const outputBytes = isAlreadyWav
      ? rawBytes
      : Buffer.from(wrapPcmInWav(rawBytes, parseSampleRate(sourceMime), 1, 16));

    sendJson(res, 200, {
      audioBase64: outputBytes.toString('base64'),
      mimeType: 'audio/wav',
      voice: requestedVoice,
      model: TTS_MODEL,
    });
  } catch (err) {
    if (err instanceof RequestBodyError) {
      sendJson(res, err.status, {
        error: err.message,
        code: err.code,
      });
      return;
    }

    const rawMsg = err instanceof Error ? err.message : 'TTS failed.';
    const isAuth = /API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(rawMsg);
    const isQuota = /RESOURCE_EXHAUSTED|429/i.test(rawMsg);
    const isTimeout = /timed out|timeout/i.test(rawMsg);
    const isUnavailable = /503|UNAVAILABLE|overloaded|high demand/i.test(rawMsg);

    if (isAuth) {
      sendJson(res, 403, { error: 'API key rejected.', code: 'API_KEY_INVALID' });
      return;
    }
    if (isQuota) {
      sendJson(res, 429, { error: 'TTS rate limit reached.', code: 'QUOTA_EXCEEDED' });
      return;
    }
    if (isTimeout) {
      sendJson(res, 504, { error: 'TTS request timed out.', code: 'TIMEOUT' });
      return;
    }
    if (isUnavailable) {
      sendJson(res, 503, { error: 'TTS temporarily busy.', code: 'MODEL_BUSY' });
      return;
    }

    console.error('[api/tts]', rawMsg);
    sendJson(res, 502, { error: 'Could not synthesize audio.', code: 'TTS_FAILED' });
  }
}
