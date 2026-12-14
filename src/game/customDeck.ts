import type { DifficultyLevel, LocalizedText, QuestionItem } from './types';

const VALID_DIFFICULTIES = new Set<DifficultyLevel>(['beginner', 'intermediate', 'senior']);

export function sanitizeSourceUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function buildTopicGlyph(topicLabel: string): string {
  const cleaned = topicLabel.replace(/[^a-zA-Z0-9#+.]/g, '').trim();
  if (!cleaned) return 'AI';
  return cleaned.slice(0, 3).toUpperCase();
}

export function resolveCustomCategoryLabel(raw: string): string {
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 60);
  return cleaned || 'General';
}

export interface TopicFormatCheck {
  ok: boolean;
  code?: 'INVALID_TOPIC' | 'INVALID_CATEGORY';
}

/**
 * Deterministic 0ms guard to reject empty, punctuation-only, or obvious gibberish
 * inputs before calling Gemini.
 */
export function assessTopicInputFormat(category: string, topic: string): TopicFormatCheck {
  const cat = category.replace(/[\r\n\t]+/g, ' ').trim();
  const top = topic.replace(/[\r\n\t]+/g, ' ').trim();

  if (!cat || !/[\p{L}\p{N}]/u.test(cat)) {
    return { ok: false, code: 'INVALID_CATEGORY' };
  }
  if (/(.)\1{5,}/u.test(cat)) {
    return { ok: false, code: 'INVALID_CATEGORY' };
  }

  if (!top || !/[\p{L}\p{N}]/u.test(top)) {
    return { ok: false, code: 'INVALID_TOPIC' };
  }
  // Reject repeated single-character spam like "aaaaaa" or "xxxxxx"
  if (/(.)\1{5,}/u.test(top)) {
    return { ok: false, code: 'INVALID_TOPIC' };
  }
  // Reject obvious control/symbol spam where almost nothing is alphanumeric
  const alnumCount = (top.match(/[\p{L}\p{N}]/gu) ?? []).length;
  if (top.length >= 6 && alnumCount / top.length < 0.35) {
    return { ok: false, code: 'INVALID_TOPIC' };
  }
  return { ok: true };
}

const BUILTIN_SAFE_PAIRS = new Set<string>([
  'programming languages::java',
  'programming languages::python',
  'programming languages::typescript',
  'frameworks::react',
  'frameworks::spring boot',
  'databases::sql & postgresql',
  'databases::redis & caching',
  'ai & retrieval::rag & embeddings',
  'ai & retrieval::llm engineering',
]);

export function isBuiltinTrack(categoryEn: string, topicLabel: string): boolean {
  return BUILTIN_SAFE_PAIRS.has(`${categoryEn.trim().toLowerCase()}::${topicLabel.trim().toLowerCase()}`);
}

function readLocalizedText(value: unknown, fallbackEn: string, fallbackEs: string): LocalizedText {
  if (typeof value === 'string' && value.trim()) {
    const trimmed = value.trim();
    return { en: trimmed, es: trimmed };
  }
  if (value && typeof value === 'object') {
    const rec = value as Record<string, unknown>;
    const en = typeof rec.en === 'string' && rec.en.trim() ? rec.en.trim() : '';
    const es = typeof rec.es === 'string' && rec.es.trim() ? rec.es.trim() : '';
    if (en || es) {
      return { en: en || es, es: es || en };
    }
  }
  return { en: fallbackEn, es: fallbackEs };
}

export function validateGeneratedQuestions(raw: unknown, topicSlug: string): QuestionItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('Model returned an empty question list.');
  }

  const normalized: QuestionItem[] = [];

  for (let i = 0; i < raw.length && normalized.length < 10; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;

    const prompt = readLocalizedText(rec.prompt, '', '');
    if (!prompt.en) continue;

    if (!Array.isArray(rec.options) || rec.options.length !== 4) continue;
    const options = rec.options.map((opt) => readLocalizedText(opt, '', '')) as [
      LocalizedText,
      LocalizedText,
      LocalizedText,
      LocalizedText,
    ];
    if (options.some((opt) => !opt.en)) continue;

    const correctIdxRaw = Number(rec.correctIndex);
    if (!Number.isInteger(correctIdxRaw) || correctIdxRaw < 0 || correctIdxRaw > 3) continue;

    const diffRaw = typeof rec.difficulty === 'string' ? rec.difficulty.toLowerCase() : '';
    const fallbackDiff: DifficultyLevel = i < 3 ? 'beginner' : i < 7 ? 'intermediate' : 'senior';
    const difficulty: DifficultyLevel = VALID_DIFFICULTIES.has(diffRaw as DifficultyLevel)
      ? (diffRaw as DifficultyLevel)
      : fallbackDiff;

    const hint = readLocalizedText(
      rec.hint,
      'Eliminate clearly incorrect choices first.',
      'Descarta primero las opciones claramente incorrectas.'
    );
    const explanation = readLocalizedText(
      rec.explanation,
      'Review the official documentation for more details.',
      'Consulta la documentación oficial para más detalles.'
    );

    const codeSnippet =
      typeof rec.codeSnippet === 'string' && rec.codeSnippet.trim()
        ? rec.codeSnippet.trim().slice(0, 600)
        : undefined;

    const sourceLabel =
      typeof rec.sourceLabel === 'string' && rec.sourceLabel.trim()
        ? rec.sourceLabel.trim().slice(0, 80)
        : 'Official Documentation';

    const sourceUrl = sanitizeSourceUrl(rec.sourceUrl);

    normalized.push({
      id: `custom-${topicSlug}-${i + 1}`,
      topic: topicSlug as QuestionItem['topic'],
      difficulty,
      prompt,
      options,
      correctIndex: correctIdxRaw as 0 | 1 | 2 | 3,
      hint,
      explanation,
      codeSnippet,
      sourceLabel,
      sourceUrl,
    });
  }

  if (normalized.length < 10) {
    throw new Error(`Expected 10 valid questions, received ${normalized.length}.`);
  }

  return normalized;
}
