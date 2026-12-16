import type { IncomingMessage, ServerResponse } from 'http';

export type NodeRequest = IncomingMessage & {
  body?: unknown;
  method?: string;
};

export interface ReadJsonBodyOptions {
  maxBytes?: number;
  hardCapBytes?: number;
}

export class RequestBodyError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'RequestBodyError';
    this.status = status;
    this.code = code;
  }
}

export function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export function ensurePostMethod(req: NodeRequest, res: ServerResponse): boolean {
  if (req.method === 'POST') return true;
  res.setHeader('Allow', 'POST');
  sendJson(res, 405, {
    error: 'Method not allowed. Use POST.',
    code: 'METHOD_NOT_ALLOWED',
  });
  return false;
}

export async function readJsonBody(
  req: NodeRequest,
  options: ReadJsonBodyOptions = {}
): Promise<Record<string, unknown>> {
  const maxBytes = options.maxBytes ?? 16 * 1024;
  const hardCapBytes = options.hardCapBytes ?? Math.max(maxBytes * 16, 128 * 1024);

  if (req.body !== undefined) {
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      return req.body as Record<string, unknown>;
    }
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
        throw new RequestBodyError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.');
      }
      return parseJsonObject(req.body);
    }
    throw new RequestBodyError(400, 'INVALID_JSON', 'Expected a JSON object.');
  }

  return new Promise<Record<string, unknown>>((resolve, reject) => {
    let totalBytes = 0;
    let settled = false;
    let tooLarge = false;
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
      if (totalBytes > maxBytes) {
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
        const parsed = parseJsonObject(raw);
        settled = true;
        resolve(parsed);
      } catch (err) {
        fail(
          err instanceof RequestBodyError
            ? err
            : new RequestBodyError(400, 'INVALID_JSON', 'Invalid JSON body.')
        );
      }
    });

    req.on('error', () => {
      fail(new RequestBodyError(400, 'INVALID_JSON', 'Could not read request body.'));
    });
  });
}

function parseJsonObject(raw: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    throw new RequestBodyError(400, 'INVALID_JSON', 'Invalid JSON body.');
  }
  throw new RequestBodyError(400, 'INVALID_JSON', 'Expected a JSON object.');
}

export function sanitizeLabel(input: unknown, maxLength = 60): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLength);
}

export function toTopicSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'custom'
  );
}
