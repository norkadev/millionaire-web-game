import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRIZE_LADDER,
  computeAudiencePoll,
  computeEliminatedOptions,
  computeUnlockedBadges,
  getGuaranteedScore,
  getRungPoints,
  parseInlineCode,
} from './engine';
import {
  assessTopicInputFormat,
  buildTopicGlyph,
  isBuiltinTrack,
  resolveCustomCategoryLabel,
  sanitizeSourceUrl,
  validateGeneratedQuestions,
} from './customDeck';
import { CATEGORIES, QUESTIONS_BY_TOPIC, TOPICS } from './questions';

test('prize ladder has 10 ascending rungs with 3 safety milestones', () => {
  assert.equal(PRIZE_LADDER.length, 10);
  for (let i = 1; i < PRIZE_LADDER.length; i++) {
    assert.ok(PRIZE_LADDER[i].points > PRIZE_LADDER[i - 1].points);
  }
  const milestones = PRIZE_LADDER.filter((r) => r.milestone).map((r) => r.step);
  assert.deepEqual(milestones, [4, 7, 10]);
});

test('every category has dependent topics and all 9 decks contain 10 complete bilingual questions', () => {
  assert.equal(CATEGORIES.length, 4);
  for (const cat of CATEGORIES) {
    const childTopics = TOPICS.filter((t) => t.categoryId === cat.id);
    assert.ok(childTopics.length >= 2, `${cat.id} should have at least 2 topics`);
  }
  assert.equal(Object.keys(QUESTIONS_BY_TOPIC).length, TOPICS.length);
  for (const [topic, list] of Object.entries(QUESTIONS_BY_TOPIC)) {
    assert.equal(list.length, 10, `${topic} should have 10 questions`);
    for (const q of list) {
      assert.equal(q.options.length, 4);
      assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
      assert.ok(q.prompt.en.length > 0 && q.prompt.es.length > 0);
      assert.ok(q.explanation.en.length > 0 && q.explanation.es.length > 0);
    }
  }
});

test('parseInlineCode isolates backticked code safely', () => {
  const tokens = parseInlineCode('What does `==` compare for `String`?');
  assert.deepEqual(tokens, [
    { type: 'text', value: 'What does ' },
    { type: 'code', value: '==' },
    { type: 'text', value: ' compare for ' },
    { type: 'code', value: 'String' },
    { type: 'text', value: '?' },
  ]);
});

test('50:50 eliminates exactly two wrong options and preserves correct answer', () => {
  const q = QUESTIONS_BY_TOPIC.java[0];
  const eliminated = computeEliminatedOptions(q, 'run-1');
  assert.equal(eliminated.length, 2);
  assert.equal(new Set(eliminated).size, 2);
  assert.ok(!eliminated.includes(q.correctIndex));
});

test('audience poll always sums to 100 and zeroes eliminated options', () => {
  const q = QUESTIONS_BY_TOPIC.java[3];
  const eliminated = computeEliminatedOptions(q, 'run-4');
  const poll = computeAudiencePoll(q, eliminated, 'run-4');
  const sum = poll.percentages.reduce((acc, n) => acc + n, 0);
  assert.equal(sum, 100);
  for (const idx of eliminated) {
    assert.equal(poll.percentages[idx], 0);
  }
  assert.ok(poll.percentages[q.correctIndex] > 0);
});

test('safety milestones and badges compute accurately', () => {
  assert.equal(getGuaranteedScore(0), 0);
  assert.equal(getGuaranteedScore(3), 0);
  assert.equal(getGuaranteedScore(4), 1000);
  assert.equal(getGuaranteedScore(6), 1000);
  assert.equal(getGuaranteedScore(7), 10000);
  assert.equal(getGuaranteedScore(10), 100000);
  assert.equal(getRungPoints(1), 100);

  const badges = computeUnlockedBadges({
    correctCount: 4,
    reachedStep: 4,
    maxStreak: 4,
    usedLifelines: 0,
    completedRun: false,
    existingBadges: [],
  });
  assert.ok(badges.includes('first_correct'));
  assert.ok(badges.includes('safety_net'));
  assert.ok(badges.includes('streak_3'));
  assert.ok(badges.includes('purist'));
  assert.ok(!badges.includes('champion'));
});

test('sanitizeSourceUrl allows http/https and rejects unsafe protocols', () => {
  assert.equal(sanitizeSourceUrl('https://learn.microsoft.com/en-us/dotnet/csharp/'), 'https://learn.microsoft.com/en-us/dotnet/csharp/');
  assert.equal(sanitizeSourceUrl('http://example.com/docs'), 'http://example.com/docs');
  assert.equal(sanitizeSourceUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSourceUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeSourceUrl('not a url'), '');
  assert.equal(sanitizeSourceUrl(null), '');
});

test('buildTopicGlyph creates compact uppercase badges including symbol languages', () => {
  assert.equal(buildTopicGlyph('C#'), 'C#');
  assert.equal(buildTopicGlyph('MongoDB'), 'MON');
  assert.equal(buildTopicGlyph('C++'), 'C++');
  assert.equal(buildTopicGlyph('   '), 'AI');
});

test('validateGeneratedQuestions accepts 10 valid items, sanitizes URLs, and rejects short lists', () => {
  const sample = Array.from({ length: 10 }, (_, idx) => ({
    difficulty: idx < 3 ? 'beginner' : idx < 7 ? 'intermediate' : 'senior',
    prompt: { en: `Question ${idx + 1}?`, es: `¿Pregunta ${idx + 1}?` },
    options: [
      { en: 'Option A', es: 'Opción A' },
      { en: 'Option B', es: 'Opción B' },
      { en: 'Option C', es: 'Opción C' },
      { en: 'Option D', es: 'Opción D' },
    ],
    correctIndex: idx % 4,
    hint: { en: 'Helpful hint', es: 'Pista útil' },
    explanation: { en: 'Explanation', es: 'Explicación' },
    sourceLabel: 'Docs',
    sourceUrl: idx === 0 ? 'javascript:alert(1)' : 'https://example.com/doc',
  }));

  const valid = validateGeneratedQuestions(sample, 'c-sharp');
  assert.equal(valid.length, 10);
  assert.equal(valid[0].id, 'custom-c-sharp-1');
  assert.equal(valid[0].sourceUrl, '');
  assert.equal(valid[1].sourceUrl, 'https://example.com/doc');

  assert.throws(() => validateGeneratedQuestions(sample.slice(0, 5), 'c-sharp'));
});

test('resolveCustomCategoryLabel trims, caps length, and defaults blank values to General', () => {
  assert.equal(resolveCustomCategoryLabel('  Cloud Computing  '), 'Cloud Computing');
  assert.equal(resolveCustomCategoryLabel('   '), 'General');
  assert.equal(resolveCustomCategoryLabel('Dev\nOps\tCore'), 'Dev Ops Core');
  assert.equal(resolveCustomCategoryLabel('A'.repeat(80)).length, 60);
});

test('validateGeneratedQuestions accepts compact single-language string payloads', () => {
  const sample = Array.from({ length: 10 }, (_, idx) => ({
    difficulty: idx < 3 ? 'beginner' : idx < 7 ? 'intermediate' : 'senior',
    prompt: `¿Pregunta ${idx + 1} sobre Entity Framework?`,
    options: ['Opción A', 'Opción B', 'Opción C', 'Opción D'],
    correctIndex: idx % 4,
    hint: 'Pista breve',
    explanation: 'Explicación breve',
    sourceLabel: 'Microsoft Learn',
    sourceUrl: 'https://learn.microsoft.com/en-us/ef/core/',
  }));

  const valid = validateGeneratedQuestions(sample, 'entity-framework');
  assert.equal(valid.length, 10);
  assert.equal(valid[0].prompt.es, '¿Pregunta 1 sobre Entity Framework?');
  assert.equal(valid[0].prompt.en, '¿Pregunta 1 sobre Entity Framework?');
});

test('assessTopicInputFormat allows real technical/practical topics and rejects gibberish immediately', () => {
  assert.deepEqual(assessTopicInputFormat('Programming Languages', 'C'), { ok: true });
  assert.deepEqual(assessTopicInputFormat('Programming Languages', 'C#'), { ok: true });
  assert.deepEqual(assessTopicInputFormat('Cocina', 'Pastelería francesa'), { ok: true });
  assert.deepEqual(assessTopicInputFormat('Mecánica', 'Motores diésel'), { ok: true });
  assert.deepEqual(assessTopicInputFormat('General', 'Rust'), { ok: true });

  assert.equal(assessTopicInputFormat('', 'Rust').ok, false);
  assert.equal(assessTopicInputFormat('???', 'Rust').code, 'INVALID_CATEGORY');
  assert.equal(assessTopicInputFormat('General', '!!!???').code, 'INVALID_TOPIC');
  assert.equal(assessTopicInputFormat('General', 'aaaaaaaa').code, 'INVALID_TOPIC');
  assert.equal(assessTopicInputFormat('General', '$$$%%%###@').code, 'INVALID_TOPIC');
});

test('isBuiltinTrack matches the 9 curated tracks case-insensitively and excludes custom inputs', () => {
  assert.equal(isBuiltinTrack('Programming Languages', 'Java'), true);
  assert.equal(isBuiltinTrack('databases', 'sql & postgresql'), true);
  assert.equal(isBuiltinTrack('AI & Retrieval', 'LLM Engineering'), true);
  assert.equal(isBuiltinTrack('Programming Languages', 'Rust'), false);
  assert.equal(isBuiltinTrack('Cooking', 'Italian Pasta'), false);
  assert.equal(isBuiltinTrack('General', 'Java'), false);
});




