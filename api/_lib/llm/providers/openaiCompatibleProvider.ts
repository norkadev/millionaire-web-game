import {
  assertScreeningAllowed,
  buildGenerationPrompts,
  buildScreeningPrompts,
  extractJsonPayload,
  unwrapQuestionsPayload,
} from '../prompts.js';
import {
  ProviderError,
  type GenerateQuestionsInput,
  type ProviderErrorCode,
  type ProviderId,
  type QuestionProvider,
  type ScreeningInput,
} from '../types.js';

export interface OpenAICompatibleConfig {
  id: Exclude<ProviderId, 'gemini'>;
  endpointUrl: string;
  apiKey: string;
  model: string;
  extraHeaders?: Record<string, string>;
  supportsJsonObjectMode?: boolean;
  reasoningEffort?: 'low' | 'medium' | 'high';
  generateMaxTokens?: number;
}

interface ChatCompletionResponse {
  choices?: Array<{
    finish_reason?: string | null;
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
  error?: {
    message?: string;
    code?: string | number;
  };
}

function mapHttpStatusToErrorCode(status: number, message: string): ProviderErrorCode {
  if (status === 429 || /rate.?limit|quota|insufficient.?quota/i.test(message)) {
    return 'QUOTA_EXCEEDED';
  }
  if (status === 401 || status === 403) {
    return 'API_KEY_INVALID';
  }
  if (status === 504 || /timeout|timed out/i.test(message)) {
    return 'TIMEOUT';
  }
  if (status === 502 || status === 503 || status === 529) {
    return 'MODEL_BUSY';
  }
  return 'PROVIDER_ERROR';
}

function extractAssistantText(payload: ChatCompletionResponse): string {
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (part && typeof part.text === 'string' ? part.text : ''))
      .join('\n')
      .trim();
  }
  return '';
}

export class OpenAICompatibleProvider implements QuestionProvider {
  readonly id: Exclude<ProviderId, 'gemini'>;
  readonly model: string;
  private readonly config: OpenAICompatibleConfig;

  constructor(config: OpenAICompatibleConfig) {
    this.id = config.id;
    this.model = config.model;
    this.config = config;
  }

  private async postChatCompletion(
    systemInstruction: string,
    userPrompt: string,
    options: {
      timeoutMs: number;
      temperature: number;
      maxTokens?: number;
      useJsonObjectMode: boolean;
      reasoningEffort?: 'low' | 'medium' | 'high';
    }
  ): Promise<{ text: string; finishReason: string | null }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs);

    try {
      const body: Record<string, unknown> = {
        model: this.model,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userPrompt },
        ],
        temperature: options.temperature,
      };
      if (options.maxTokens) {
        body.max_tokens = options.maxTokens;
      }
      if (options.reasoningEffort) {
        body.reasoning_effort = options.reasoningEffort;
      }
      if (options.useJsonObjectMode) {
        body.response_format = { type: 'json_object' };
      }

      const res = await fetch(this.config.endpointUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
          ...(this.config.extraHeaders ?? {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const rawBody = await res.text();
      if (!res.ok) {
        let upstreamMsg = '';
        try {
          const parsedErr = JSON.parse(rawBody) as ChatCompletionResponse;
          upstreamMsg = typeof parsedErr.error?.message === 'string' ? parsedErr.error.message : '';
        } catch {
          upstreamMsg = rawBody.slice(0, 180);
        }

        // Some free-tier models reject strict `response_format` with 400; retry
        // once without it relying on our explicit JSON prompt instructions.
        if (
          res.status === 400 &&
          options.useJsonObjectMode &&
          /response_format|json_object|not supported|json_validate_failed|failed to (?:validate|generate) json/i.test(
            upstreamMsg
          )
        ) {
          return this.postChatCompletion(systemInstruction, userPrompt, {
            ...options,
            useJsonObjectMode: false,
          });
        }

        const code = mapHttpStatusToErrorCode(res.status, upstreamMsg);
        throw new ProviderError(this.id, code, `Upstream HTTP ${res.status}`, {
          status: res.status,
          retryable: true,
        });
      }

      const parsed = JSON.parse(rawBody) as ChatCompletionResponse;
      const rawFinishReason = parsed.choices?.[0]?.finish_reason;
      const finishReason =
        typeof rawFinishReason === 'string' && rawFinishReason.trim()
          ? rawFinishReason.trim().slice(0, 32)
          : null;
      const text = extractAssistantText(parsed).trim();
      if (!text) {
        throw new ProviderError(this.id, 'INVALID_OUTPUT', 'Empty response from provider.', {
          status: 502,
          retryable: true,
          detail: finishReason ? `empty_content(finish=${finishReason})` : 'empty_content',
        });
      }
      return { text, finishReason };
    } catch (err) {
      if (err instanceof ProviderError) throw err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new ProviderError(this.id, 'TIMEOUT', 'Provider request timed out.', {
          status: 504,
          retryable: true,
        });
      }
      throw new ProviderError(this.id, 'PROVIDER_ERROR', 'Provider network request failed.', {
        status: 502,
        retryable: true,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  async screenTopic(input: ScreeningInput): Promise<void> {
    const { systemInstruction, userPrompt } = buildScreeningPrompts(
      input.category,
      input.topic,
      input.language
    );

    const { text } = await this.postChatCompletion(systemInstruction, userPrompt, {
      timeoutMs: input.timeoutMs,
      temperature: 0,
      maxTokens: 500,
      useJsonObjectMode: this.config.supportsJsonObjectMode ?? true,
      reasoningEffort: this.config.reasoningEffort,
    });

    assertScreeningAllowed(text, input.language);
  }

  async generateQuestions(input: GenerateQuestionsInput): Promise<unknown> {
    const { systemInstruction, userPrompt } = buildGenerationPrompts(
      input.category,
      input.topic,
      input.language,
      input.runSeed,
      input.focusAngle,
      { wrapInQuestionsObject: true }
    );

    const { text, finishReason } = await this.postChatCompletion(systemInstruction, userPrompt, {
      timeoutMs: input.timeoutMs,
      temperature: 0.7,
      maxTokens: this.config.generateMaxTokens ?? 4096,
      useJsonObjectMode: this.config.supportsJsonObjectMode ?? true,
      reasoningEffort: this.config.reasoningEffort,
    });

    try {
      return unwrapQuestionsPayload(extractJsonPayload(text));
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const base =
        finishReason === 'length'
          ? 'truncated_json'
          : /expected a JSON array/i.test(msg)
            ? 'missing_questions_array'
            : 'invalid_json';
      const firstChar = text.slice(0, 1).replace(/[\r\n\t]/g, '');
      const lastChar = text.slice(-1).replace(/[\r\n\t]/g, '');
      const hasFence = text.includes('```') ? ',fence' : '';
      const meta = `len=${text.length},ends=${firstChar || '_'}${lastChar || '_'}${hasFence}`;
      const detail = finishReason ? `${base}(finish=${finishReason},${meta})` : `${base}(${meta})`;
      throw new ProviderError(this.id, 'INVALID_OUTPUT', 'Provider returned invalid JSON output.', {
        status: 502,
        retryable: true,
        detail,
      });
    }
  }
}
