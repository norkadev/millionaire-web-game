import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  assertScreeningAllowed,
  buildGenerationPrompts,
  buildScreeningPrompts,
  extractJsonPayload,
  unwrapQuestionsPayload,
} from '../prompts.js';
import {
  defaultPolicyMessage,
  TopicPolicyError,
  withTimeout,
  type GenerateQuestionsInput,
  type QuestionProvider,
  type ScreeningInput,
} from '../types.js';

const screeningResponseSchema = {
  type: Type.OBJECT,
  properties: {
    allowed: {
      type: Type.BOOLEAN,
      description:
        'True only if category and topic are safe, real, and suitable for an educational/technical quiz.',
    },
    reason: {
      type: Type.STRING,
      description: 'One of: ok, unsafe, invalid_topic',
    },
    message: {
      type: Type.STRING,
      description:
        'Short, respectful 1-sentence message in the requested language explaining why it was rejected (or empty when allowed).',
    },
  },
  required: ['allowed', 'reason', 'message'],
};

const quizResponseSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      difficulty: {
        type: Type.STRING,
        description: 'One of: beginner, intermediate, senior',
      },
      prompt: {
        type: Type.STRING,
        description: 'Concise technical or practical mastery quiz question.',
      },
      options: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Exactly 4 distinct plausible answer choices in sentence case.',
      },
      correctIndex: {
        type: Type.INTEGER,
        description: '0-based index (0, 1, 2, or 3) of the single correct answer.',
      },
      hint: {
        type: Type.STRING,
        description: 'Short helpful hint without revealing the answer directly.',
      },
      explanation: {
        type: Type.STRING,
        description: 'Clear 1-2 sentence explanation of why the answer is right.',
      },
      codeSnippet: {
        type: Type.STRING,
        description:
          'Optional short 1-4 line code, command, query, or formula example (no markdown fences). Omit for non-code topics like cooking or mechanics.',
      },
      sourceLabel: {
        type: Type.STRING,
        description: 'Concise authoritative reference or official documentation title.',
      },
      sourceUrl: {
        type: Type.STRING,
        description: 'Valid https:// authoritative reference URL matching sourceLabel.',
      },
    },
    required: [
      'difficulty',
      'prompt',
      'options',
      'correctIndex',
      'hint',
      'explanation',
      'sourceLabel',
      'sourceUrl',
    ],
  },
};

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

export class GeminiProvider implements QuestionProvider {
  readonly id = 'gemini' as const;
  readonly model: string;
  private readonly apiKey: string;

  constructor(apiKey: string, model = 'gemini-3.5-flash-lite') {
    this.apiKey = apiKey;
    this.model = model;
  }

  private getThinkingConfig() {
    // Only gemini-3.5-flash-lite accepts ThinkingLevel.MINIMAL.
    if (this.model === 'gemini-3.5-flash-lite') {
      return { thinkingLevel: ThinkingLevel.MINIMAL };
    }
    return undefined;
  }

  async screenTopic(input: ScreeningInput): Promise<void> {
    const ai = getAiClient(this.apiKey);
    const { systemInstruction, userPrompt } = buildScreeningPrompts(
      input.category,
      input.topic,
      input.language
    );

    const response = await withTimeout(
      ai.models.generateContent({
        model: this.model,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: screeningResponseSchema,
          maxOutputTokens: 160,
          thinkingConfig: this.getThinkingConfig(),
        },
      }),
      input.timeoutMs,
      'Gemini topic safety check'
    );

    const blockReason = response.promptFeedback?.blockReason;
    const finishReason = response.candidates?.[0]?.finishReason;
    if (blockReason || finishReason === 'SAFETY' || finishReason === 'PROHIBITED_CONTENT') {
      throw new TopicPolicyError('UNSAFE_TOPIC', defaultPolicyMessage('UNSAFE_TOPIC', input.language));
    }

    assertScreeningAllowed(response.text ?? '', input.language);
  }

  async generateQuestions(input: GenerateQuestionsInput): Promise<unknown> {
    const ai = getAiClient(this.apiKey);
    const { systemInstruction, userPrompt } = buildGenerationPrompts(
      input.category,
      input.topic,
      input.language,
      input.runSeed,
      input.focusAngle,
      { wrapInQuestionsObject: false }
    );

    const response = await withTimeout(
      ai.models.generateContent({
        model: this.model,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: quizResponseSchema,
          thinkingConfig: this.getThinkingConfig(),
        },
      }),
      input.timeoutMs,
      'Gemini question generation'
    );

    const blockReason = response.promptFeedback?.blockReason;
    const finishReason = response.candidates?.[0]?.finishReason;
    if (blockReason || finishReason === 'SAFETY' || finishReason === 'PROHIBITED_CONTENT') {
      throw new TopicPolicyError('UNSAFE_TOPIC', defaultPolicyMessage('UNSAFE_TOPIC', input.language));
    }

    return unwrapQuestionsPayload(extractJsonPayload(response.text ?? ''));
  }
}
