import { GoogleGenAI } from '@google/genai';

/**
 * Shared Singleton client cache for GoogleGenAI across warm serverless
 * invocations (question generation and TTS synthesis).
 */
class GeminiClientSingleton {
  private cached: { key: string; client: GoogleGenAI } | null = null;

  getClient(apiKey: string): GoogleGenAI {
    if (!this.cached || this.cached.key !== apiKey) {
      this.cached = {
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
    return this.cached.client;
  }
}

export const geminiClient = new GeminiClientSingleton();

export function getGeminiClient(apiKey: string): GoogleGenAI {
  return geminiClient.getClient(apiKey);
}
