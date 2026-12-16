import type { Language, QuestionItem } from './types';

export const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

/**
 * Wraps headerless signed 16-bit little-endian PCM bytes in a standard RIFF/WAVE
 * header so browser `<audio>` elements can play Gemini TTS output directly.
 */
export function wrapPcmInWav(
  pcmBytes: Uint8Array,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Uint8Array {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.byteLength;
  const wav = new Uint8Array(44 + dataSize);
  const view = new DataView(wav.buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  wav.set(pcmBytes, 44);
  return wav;
}

/**
 * Removes markdown backticks and normalizes whitespace so TTS reads
 * technical terms smoothly instead of pronouncing punctuation.
 */
export function cleanSpeechText(raw: string): string {
  return raw
    .replace(/`+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeTranscript(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses spoken Spanish (or English) answer commands such as
 * "Opción A", "La B", "C", "D", "elijo la letra D", or common phonetic forms
 * like "la be" / "la ve", "la ce", "la de".
 * Returns 0..3 or null when ambiguous / unrelated.
 */
export function parseVoiceAnswer(transcript: string): 0 | 1 | 2 | 3 | null {
  const norm = normalizeTranscript(transcript);
  if (!norm) return null;

  // Single standalone letter (or unambiguous Spanish phonetic name)
  if (/^(a|ah|ha)$/.test(norm)) return 0;
  if (/^(b|be|ve|bee)$/.test(norm)) return 1;
  if (/^(c|ce|se|see|si)$/.test(norm)) return 2;
  if (/^(d|de|dee)$/.test(norm)) return 3;

  // Explicit prefixed phrases (e.g., "opcion a", "la b", "elijo la letra c", "option d")
  const match = norm.match(
    /(?:^|\b)(?:opcion|opci\s*on|option|respuesta|answer|letra|letter|elijo|elegir|marco|selecciono|voy\s+por|es\s+la|la|el|the)\s+(?:la\s+|el\s+|letra\s+|opcion\s+)?(a|ah|b|be|ve|c|ce|se|d|de)(?:\b|$)/
  );

  if (match) {
    const token = match[1];
    if (token === 'a' || token === 'ah') return 0;
    if (token === 'b' || token === 'be' || token === 've') return 1;
    if (token === 'c' || token === 'ce' || token === 'se') return 2;
    if (token === 'd' || token === 'de') return 3;
  }

  return null;
}

/**
 * Builds the TV host spoken script for the active question and its visible options.
 */
export function buildHostQuestionScript(
  question: QuestionItem,
  step: number,
  language: Language,
  eliminatedIndices: number[] = []
): string {
  const eliminated = new Set(eliminatedIndices);
  const prompt = cleanSpeechText(question.prompt[language]);

  const optionLines: string[] = [];
  for (let i = 0; i < 4; i++) {
    if (eliminated.has(i)) continue;
    const letter = OPTION_LABELS[i];
    const optText = cleanSpeechText(question.options[i][language]);
    optionLines.push(`${letter}: ${optText}.`);
  }

  if (language === 'es') {
    const intro = step === 10 ? 'Pregunta final:' : `Pregunta ${step}:`;
    const outro = step === 10 ? '¿Tu respuesta definitiva?' : '¿Tu respuesta?';
    return `${intro} ${prompt} ${optionLines.join(' ')} ${outro}`;
  }

  const intro = step === 10 ? 'Final question:' : `Question ${step}:`;
  const outro = step === 10 ? 'Your final answer?' : 'Your answer?';
  return `${intro} ${prompt} ${optionLines.join(' ')} ${outro}`;
}

/**
 * Builds the spoken technical feedback script when the player answers incorrectly.
 */
export function buildHostWrongFeedbackScript(question: QuestionItem, language: Language): string {
  const letter = OPTION_LABELS[question.correctIndex];
  const answerText = cleanSpeechText(question.options[question.correctIndex][language]);
  const explanation = cleanSpeechText(question.explanation[language]);

  if (language === 'es') {
    return `Incorrecto. La correcta era la ${letter}: ${answerText}. ${explanation}`;
  }

  return `Incorrect. The right answer was ${letter}: ${answerText}. ${explanation}`;
}

export const TTS_COOLDOWN_MS = 60 * 60 * 1000;
export const TTS_COOLDOWN_STORAGE_KEY = 'interview-millionaire-tts-cooldown-v1';

/**
 * Returns how long live TTS should stay muted and hidden after an HTTP error status.
 * Only quota/rate-limit (429) and auth/key (403) failures trigger a cooldown.
 */
export function getVoiceCooldownDurationMs(status: number): number {
  if (status === 429 || status === 403) {
    return TTS_COOLDOWN_MS;
  }
  return 0;
}

/**
 * Returns true when a stored TTS cooldown timestamp is still in the future.
 */
export function isVoiceCooldownActive(cooldownUntil: number | null, now = Date.now()): boolean {
  return typeof cooldownUntil === 'number' && Number.isFinite(cooldownUntil) && cooldownUntil > now;
}
