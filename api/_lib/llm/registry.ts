import { GeminiProvider } from './providers/geminiProvider.js';
import { OpenAICompatibleProvider } from './providers/openaiCompatibleProvider.js';
import type { ProviderId, QuestionProvider } from './types.js';

export type EnvRecord = Record<string, string | undefined>;

interface ProviderFactoryEntry {
  id: ProviderId;
  create(env: EnvRecord): QuestionProvider | null;
}

const DEFAULT_MODELS = {
  gemini: 'gemini-3.5-flash-lite',
  groq: 'openai/gpt-oss-120b',
  openrouter: 'openrouter/free',
} as const;

const FIXED_ENDPOINTS = {
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
} as const;

/**
 * Fixed free-tier fallback priority registry:
 *   Gemini -> Groq -> OpenRouter
 *
 * To add another free OpenAI-compatible provider, append a single entry here
 * with its fixed official HTTPS endpoint and environment variable names.
 */
const PROVIDER_CHAIN: ProviderFactoryEntry[] = [
  {
    id: 'gemini',
    create: (env) => {
      const apiKey = env.GEMINI_API_KEY?.trim();
      if (!apiKey) return null;
      return new GeminiProvider(apiKey, env.GEMINI_MODEL?.trim() || DEFAULT_MODELS.gemini);
    },
  },
  {
    id: 'groq',
    create: (env) => {
      const apiKey = env.GROQ_API_KEY?.trim();
      if (!apiKey) return null;
      const model = env.GROQ_MODEL?.trim() || DEFAULT_MODELS.groq;
      return new OpenAICompatibleProvider({
        id: 'groq',
        endpointUrl: FIXED_ENDPOINTS.groq,
        apiKey,
        model,
        supportsJsonObjectMode: true,
        generateMaxTokens: 8192,
        reasoningEffort: /gpt-oss/i.test(model) ? 'low' : undefined,
      });
    },
  },
  {
    id: 'openrouter',
    create: (env) => {
      const apiKey = env.OPENROUTER_API_KEY?.trim();
      if (!apiKey) return null;
      const appUrl = env.APP_URL?.trim();
      const extraHeaders: Record<string, string> = {
        'X-Title': 'Interview Millionaire',
      };
      if (appUrl && /^https?:\/\//i.test(appUrl)) {
        extraHeaders['HTTP-Referer'] = appUrl;
      }
      return new OpenAICompatibleProvider({
        id: 'openrouter',
        endpointUrl: FIXED_ENDPOINTS.openrouter,
        apiKey,
        model: env.OPENROUTER_MODEL?.trim() || DEFAULT_MODELS.openrouter,
        extraHeaders,
        supportsJsonObjectMode: true,
      });
    },
  },
];

export function createConfiguredProviders(env: EnvRecord = process.env): QuestionProvider[] {
  const active: QuestionProvider[] = [];
  for (const entry of PROVIDER_CHAIN) {
    const provider = entry.create(env);
    if (provider) active.push(provider);
  }
  return active;
}
