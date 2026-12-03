import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { has, load } from './_load';

// Token fixtures are real outputs of onnx-community/bert-small-pii-detection-ONNX (q8),
// captured with ignore_labels: [] so every token, including O, is present.
const email = JSON.parse(readFileSync(new URL('../fixtures/tokens-email.json', import.meta.url), 'utf8'));
const accents = JSON.parse(readFileSync(new URL('../fixtures/tokens-accents.json', import.meta.url), 'utf8'));

describe.skipIf(!has('src/core/align.ts'))('alignTokens', () => {
  let a: any;
  beforeAll(async () => { a = await load('src/core/align.ts'); });

  it('maps wordpiece tokens back to exact spans of the original text', () => {
    const spans = a.alignTokens(email.text, email.tokens);
    expect(spans.map((s: any) => s.type + '=' + s.value)).toEqual([
      'PERSON=Marcus',
      'PERSON=Priya Raman',
      'LOCATION=42 Jalan Ampang, Kuala Lumpur',
      'PHONE_NUMBER=+60 12-345 6789',
      // the model stops at 'larkspur.'; widening to word edges recovers 'example'
      'EMAIL_ADDRESS=priya.raman@larkspur.example',
      'PERSON=Daniel Okafor',
      'ORGANIZATION=Larkspur Outfitters',
    ]);
    for (const s of spans) {
      expect(email.text.slice(s.start, s.end)).toBe(s.value);
      expect(s.source).toBe('model');
      expect(s.score).toBeGreaterThanOrEqual(0.5);
      expect(s.score).toBeLessThanOrEqual(1);
    }
  });

  it('handles accents and emoji and keeps the original spelling', () => {
    const spans = a.alignTokens(accents.text, accents.tokens);
    expect(spans.map((s: any) => s.type + '=' + s.value)).toEqual([
      'PERSON=José Álvarez',
      'PERSON=Zoë Brontë',
      'LOCATION=Café Lumière',
      'LOCATION=Montréal',
    ]);
  });

  it('drops spans under minScore and ignored types', () => {
    const tokens = [
      { entity: 'O', score: 0.99, index: 1, word: 'see' },
      { entity: 'B-PERSON', score: 0.3, index: 2, word: 'bob' },
      { entity: 'O', score: 0.99, index: 3, word: 'on' },
      { entity: 'B-DATE_TIME', score: 0.99, index: 4, word: 'monday' },
    ];
    expect(a.alignTokens('see Bob on Monday', tokens)).toEqual([]);
  });

  it('skips tokens it cannot find instead of throwing', () => {
    const tokens = [
      { entity: 'B-PERSON', score: 0.9, index: 1, word: 'zzzz' },
      { entity: 'B-PERSON', score: 0.9, index: 2, word: 'ana' },
    ];
    const spans = a.alignTokens('Ana', tokens);
    expect(spans.map((s: any) => s.value)).toEqual(['Ana']);
  });
});
