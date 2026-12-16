import { useCallback, useEffect, useRef, useState } from 'react';
import { getMessages, localizeGenerationError } from '../i18n/messages';
import type { Language, LocalizedText, QuestionItem } from '../game/types';

interface GenerateDeckResponse {
  questions?: QuestionItem[];
  provider?: string;
  model?: string;
  usedFallback?: boolean;
  fallbackFrom?: string | null;
  error?: string;
  code?: string;
}

const REQUEST_TIMEOUT_MS = 35_000;

/**
 * Handles live question-deck generation with AbortController cancellation,
 * timeout protection, localized errors, and active-provider console logging.
 */
export function useQuestionDeck(language: Language) {
  const [questions, setQuestions] = useState<QuestionItem[] | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generationErrorCode, setGenerationErrorCode] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const abortGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  useEffect(() => abortGeneration, [abortGeneration]);

  const resetDeckState = useCallback(() => {
    abortGeneration();
    setIsGenerating(false);
    setGenerationError(null);
    setGenerationErrorCode(null);
  }, [abortGeneration]);

  const requestDeck = useCallback(
    async (categoryLabel: LocalizedText, topicName: string) => {
      abortGeneration();
      setQuestions(null);
      setGenerationError(null);
      setGenerationErrorCode(null);
      setIsGenerating(true);

      const controller = new AbortController();
      abortRef.current = controller;
      let timedOut = false;
      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, REQUEST_TIMEOUT_MS);

      const msg = getMessages(language);

      try {
        const response = await fetch('/api/questions/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: categoryLabel.en,
            topic: topicName,
            language,
          }),
          signal: controller.signal,
        });

        const payload = (await response.json().catch(() => ({}))) as GenerateDeckResponse;
        if (controller.signal.aborted) return;

        if (!response.ok || !Array.isArray(payload.questions) || payload.questions.length === 0) {
          const fallbackMsg = payload.error || msg.errors.generationFailed;
          setGenerationErrorCode(payload.code ?? 'GENERATION_FAILED');
          setGenerationError(localizeGenerationError(payload.code, fallbackMsg, language));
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

        setQuestions(payload.questions);
        setIsGenerating(false);
      } catch (err) {
        if (timedOut) {
          setGenerationErrorCode('TIMEOUT');
          setGenerationError(msg.errors.timeout);
          setIsGenerating(false);
          return;
        }
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (controller.signal.aborted) return;

        setGenerationErrorCode('NETWORK_ERROR');
        setGenerationError(msg.errors.networkError);
        setIsGenerating(false);
      } finally {
        window.clearTimeout(timeoutId);
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [abortGeneration, language]
  );

  return {
    questions,
    isGenerating,
    generationError,
    generationErrorCode,
    requestDeck,
    abortGeneration,
    resetDeckState,
  };
}
