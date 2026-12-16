import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AllProvidersFailedError,
  consolidateFallbackError,
  runWithFallback,
} from '../../api/_lib/llm/orchestrator';
import {
  assertScreeningAllowed,
  extractJsonPayload,
  unwrapQuestionsPayload,
} from '../../api/_lib/llm/prompts';
import { OpenAICompatibleProvider } from '../../api/_lib/llm/providers/openaiCompatibleProvider';
import { createConfiguredProviders } from '../../api/_lib/llm/registry';
import {
  ProviderError,
  TopicPolicyError,
  type ProviderId,
  type QuestionProvider,
} from '../../api/_lib/llm/types';

function makeStubProvider(
  id: ProviderId,
  model: string,
  handlers: {
    screen?: () => Promise<void>;
    generate?: () => Promise<unknown>;
  }
): QuestionProvider {
  return {
    id,
    model,
    screenTopic: async () => {
      if (handlers.screen) return handlers.screen();
    },
    generateQuestions: async () => {
      if (handlers.generate) return handlers.generate();
      return [];
    },
  };
}

const silentLog = () => {};

test('createConfiguredProviders respects free-tier order Gemini -> Groq -> OpenRouter', () => {
  assert.equal(createConfiguredProviders({}).length, 0);

  const partial = createConfiguredProviders({
    OPENROUTER_API_KEY: 'or-test-key',
    GROQ_API_KEY: 'groq-test-key',
    GROQ_MODEL: 'llama-custom',
  });
  assert.deepEqual(
    partial.map((p) => ({ id: p.id, model: p.model })),
    [
      { id: 'groq', model: 'llama-custom' },
      { id: 'openrouter', model: 'openrouter/free' },
    ]
  );

  const full = createConfiguredProviders({
    OPENROUTER_API_KEY: 'or-key',
    GROQ_API_KEY: 'groq-key',
    GEMINI_API_KEY: 'gemini-key',
  });
  assert.deepEqual(
    full.map((p) => p.id),
    ['gemini', 'groq', 'openrouter']
  );
});

test('runWithFallback jumps to Groq on Gemini 429 quota error and skips failed provider next stage', async () => {
  const calls: string[] = [];
  const failedProviders = new Set<ProviderId>();

  const gemini = makeStubProvider('gemini', 'gemini-3.5-flash-lite', {
    screen: async () => {
      calls.push('gemini:screen');
      throw new ProviderError('gemini', 'QUOTA_EXCEEDED', '429 limit');
    },
    generate: async () => {
      calls.push('gemini:generate');
      throw new Error('should have been skipped');
    },
  });

  const groq = makeStubProvider('groq', 'openai/gpt-oss-120b', {
    screen: async () => {
      calls.push('groq:screen');
    },
    generate: async () => {
      calls.push('groq:generate');
      return ['ok-10'];
    },
  });

  const openrouter = makeStubProvider('openrouter', 'openrouter/free', {
    screen: async () => {
      calls.push('openrouter:screen');
    },
    generate: async () => {
      calls.push('openrouter:generate');
      return ['unused'];
    },
  });

  const providers = [gemini, groq, openrouter];

  const screenRes = await runWithFallback(
    providers,
    (p) => p.screenTopic({ category: 'Tech', topic: 'Rust', language: 'es', timeoutMs: 1000 }),
    { stage: 'screen', failedProviders, logger: silentLog }
  );
  assert.equal(screenRes.providerId, 'groq');
  assert.equal(screenRes.usedFallback, true);
  assert.equal(screenRes.fallbackFrom, 'gemini');
  assert.ok(failedProviders.has('gemini'));

  const genRes = await runWithFallback(
    providers,
    (p) =>
      p.generateQuestions({
        category: 'Tech',
        topic: 'Rust',
        topicSlug: 'rust',
        language: 'es',
        timeoutMs: 1000,
        runSeed: 'seed1',
        focusAngle: 'edge cases',
      }),
    { stage: 'generate', failedProviders, logger: silentLog }
  );
  assert.equal(genRes.providerId, 'groq');
  assert.equal(genRes.usedFallback, true);
  assert.deepEqual(genRes.value, ['ok-10']);
  assert.deepEqual(calls, ['gemini:screen', 'groq:screen', 'groq:generate']);
});

test('runWithFallback retries once on transient MODEL_BUSY when only one provider is configured', async () => {
  let count = 0;
  const gemini = makeStubProvider('gemini', 'gemini-3.5-flash-lite', {
    generate: async () => {
      count += 1;
      if (count === 1) {
        throw new Error('503 UNAVAILABLE high demand');
      }
      return ['recovered-10'];
    },
  });

  const res = await runWithFallback(
    [gemini],
    (p) =>
      p.generateQuestions({
        category: 'Tech',
        topic: 'Java',
        topicSlug: 'java',
        language: 'es',
        timeoutMs: 1000,
        runSeed: 'retry1',
        focusAngle: 'fundamentals',
      }),
    { stage: 'generate', failedProviders: new Set(), retryDelayMs: 0, logger: silentLog }
  );

  assert.equal(count, 2);
  assert.equal(res.providerId, 'gemini');
  assert.equal(res.usedFallback, false);
  assert.deepEqual(res.value, ['recovered-10']);
});

test('runWithFallback halts immediately on TopicPolicyError without calling fallbacks', async () => {
  let fallbackCalled = false;
  const providers = [
    makeStubProvider('gemini', 'gemini-3.5-flash-lite', {
      screen: async () => {
        throw new TopicPolicyError('UNSAFE_TOPIC', 'Rejected for safety.');
      },
    }),
    makeStubProvider('groq', 'openai/gpt-oss-120b', {
      screen: async () => {
        fallbackCalled = true;
      },
    }),
  ];

  await assert.rejects(
    () =>
      runWithFallback(
        providers,
        (p) => p.screenTopic({ category: 'General', topic: 'harm', language: 'en', timeoutMs: 1000 }),
        { stage: 'screen', failedProviders: new Set(), logger: silentLog }
      ),
    (err: unknown) => err instanceof TopicPolicyError && err.code === 'UNSAFE_TOPIC'
  );
  assert.equal(fallbackCalled, false);
});

test('runWithFallback recovers from invalid JSON output and consolidates total failures cleanly', async () => {
  const providers = [
    makeStubProvider('gemini', 'gemini-3.5-flash-lite', {
      generate: async () => {
        throw new Error('Expected 10 valid questions, received 4.');
      },
    }),
    makeStubProvider('openrouter', 'openrouter/free', {
      generate: async () => ['valid-deck'],
    }),
  ];

  const ok = await runWithFallback(
    providers,
    (p) =>
      p.generateQuestions({
        category: 'Tech',
        topic: 'Go',
        topicSlug: 'go',
        language: 'en',
        timeoutMs: 1000,
        runSeed: 'seed2',
        focusAngle: 'fundamentals',
      }),
    { stage: 'generate', failedProviders: new Set(), logger: silentLog }
  );
  assert.equal(ok.providerId, 'openrouter');
  assert.equal(ok.usedFallback, true);

  const failingProviders = [
    makeStubProvider('gemini', 'gemini-3.5-flash-lite', {
      generate: async () => {
        throw new Error('429 RESOURCE_EXHAUSTED');
      },
    }),
    makeStubProvider('groq', 'llama-3.3-70b-versatile', {
      generate: async () => {
        throw new Error('503 UNAVAILABLE');
      },
    }),
  ];

  await assert.rejects(
    () =>
      runWithFallback(
        failingProviders,
        (p) =>
          p.generateQuestions({
            category: 'Tech',
            topic: 'Go',
            topicSlug: 'go',
            language: 'es',
            timeoutMs: 1000,
            runSeed: 'seed3',
            focusAngle: 'fundamentals',
          }),
        { stage: 'generate', failedProviders: new Set(), logger: silentLog }
      ),
    (err: unknown) => {
      assert.ok(err instanceof AllProvidersFailedError);
      const res = consolidateFallbackError(err.attempts, 'es');
      assert.equal(res.status, 429);
      assert.equal(res.code, 'QUOTA_EXCEEDED');
      return true;
    }
  );
});

test('extractJsonPayload and unwrapQuestionsPayload handle arrays, objects, and fenced JSON', () => {
  const fromArray = unwrapQuestionsPayload(extractJsonPayload('[{"prompt":"Q1"}]'));
  assert.equal((fromArray as unknown[]).length, 1);

  const fromObject = unwrapQuestionsPayload(
    extractJsonPayload('```json\n{"questions":[{"prompt":"Q1"}]}\n```')
  );
  assert.equal((fromObject as unknown[]).length, 1);

  const fromProse = unwrapQuestionsPayload(
    extractJsonPayload('Here is your quiz:\n{"items":[{"prompt":"Q1"}]}\nEnjoy!')
  );
  assert.equal((fromProse as unknown[]).length, 1);

  assert.throws(() => unwrapQuestionsPayload({ unexpected: true }));
});

test('assertScreeningAllowed validates ok, unsafe, invalid_topic, and malformed outputs', () => {
  assert.doesNotThrow(() =>
    assertScreeningAllowed('{"allowed":true,"reason":"ok","message":""}', 'es')
  );
  assert.throws(
    () => assertScreeningAllowed('{"allowed":false,"reason":"unsafe","message":"No permitido"}', 'es'),
    (err: unknown) => err instanceof TopicPolicyError && err.code === 'UNSAFE_TOPIC'
  );
  assert.throws(
    () => assertScreeningAllowed('{"allowed":false,"reason":"invalid_topic","message":""}', 'en'),
    (err: unknown) => err instanceof TopicPolicyError && err.code === 'INVALID_TOPIC'
  );
  assert.throws(() => assertScreeningAllowed('{"reason":"ok"}', 'en'));
});

test('OpenAICompatibleProvider retries once without response_format on 400 and maps 429 cleanly', async () => {
  const originalFetch = globalThis.fetch;
  const seenBodies: Array<Record<string, unknown>> = [];

  try {
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const parsedBody = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      seenBodies.push(parsedBody);
      if (seenBodies.length === 1) {
        return new Response(
          JSON.stringify({ error: { message: 'response_format json_object is not supported' } }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: '{"questions":[{"prompt":"Q1"}]}' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const provider = new OpenAICompatibleProvider({
      id: 'openrouter',
      endpointUrl: 'https://openrouter.ai/api/v1/chat/completions',
      apiKey: 'test-key',
      model: 'openrouter/free',
    });

    const out = await provider.generateQuestions({
      category: 'Tech',
      topic: 'Rust',
      topicSlug: 'rust',
      language: 'es',
      timeoutMs: 2000,
      runSeed: 'abc',
      focusAngle: 'edge cases',
    });

    assert.equal(seenBodies.length, 2);
    assert.ok('response_format' in seenBodies[0]);
    assert.ok(!('response_format' in seenBodies[1]));
    assert.equal((out as unknown[]).length, 1);

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { message: 'Rate limit exceeded' } }), {
        status: 429,
      })) as typeof fetch;

    await assert.rejects(
      () =>
        provider.screenTopic({
          category: 'Tech',
          topic: 'Rust',
          language: 'es',
          timeoutMs: 2000,
        }),
      (err: unknown) => err instanceof ProviderError && err.code === 'QUOTA_EXCEEDED'
    );

    let validateCalls = 0;
    globalThis.fetch = (async () => {
      validateCalls += 1;
      if (validateCalls === 1) {
        return new Response(
          JSON.stringify({ error: { message: 'Failed to validate JSON.', code: 'json_validate_failed' } }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: '```json\n{"questions":[{"prompt":"Recovered"}]}\n```' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const recovered = await provider.generateQuestions({
      category: 'Tech',
      topic: 'Java',
      topicSlug: 'java',
      language: 'es',
      timeoutMs: 2000,
      runSeed: 'xyz',
      focusAngle: 'fundamentals',
    });
    assert.equal(validateCalls, 2);
    assert.equal((recovered as unknown[]).length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
