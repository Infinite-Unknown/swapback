import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { has, load } from './_load';

const email = JSON.parse(readFileSync(new URL('../fixtures/tokens-email.json', import.meta.url), 'utf8'));

// Replays real recorded model output for the fixture text; any other chunk gets no tokens.
const replay = async (chunk: string) => (chunk === email.text ? email.tokens : []);

describe.skipIf(!has('src/core/detect.ts'))('detect', () => {
  let d: any;
  beforeAll(async () => { d = await load('src/core/detect.ts'); });

  it('combines model and validator spans, validators winning overlaps', async () => {
    const r = await d.detect(email.text, replay);
    expect(r.modelUsed).toBe(true);
    expect(r.spans.map((s: any) => s.type + '=' + s.value + '@' + s.source)).toEqual([
      'PERSON=Marcus@model',
      'PERSON=Priya Raman@model',
      'LOCATION=42 Jalan Ampang, Kuala Lumpur@model',
      'PHONE_NUMBER=+60 12-345 6789@validator',
      'EMAIL_ADDRESS=priya.raman@larkspur.example@validator',
      'PERSON=Daniel Okafor@model',
      'ORGANIZATION=Larkspur Outfitters@model',
    ]);
    expect(typeof r.ms).toBe('number');
  });

  it('supports model-only and validators-only modes', async () => {
    const m = await d.detect(email.text, replay, { mode: 'model' });
    expect(m.spans.every((s: any) => s.source === 'model')).toBe(true);
    expect(m.spans).toHaveLength(7);
    const v = await d.detect(email.text, replay, { mode: 'validators' });
    expect(v.spans.map((s: any) => s.type)).toEqual(['PHONE_NUMBER', 'EMAIL_ADDRESS']);
    expect(v.modelUsed).toBe(false);
  });

  it('falls back to validators when there is no classifier or it throws', async () => {
    const none = await d.detect(email.text, null);
    expect(none.modelUsed).toBe(false);
    expect(none.spans.map((s: any) => s.type)).toEqual(['PHONE_NUMBER', 'EMAIL_ADDRESS']);
    const boom = await d.detect(email.text, async () => { throw new Error('offline'); });
    expect(boom.modelUsed).toBe(false);
    expect(boom.modelError).toBe('offline');
    expect(boom.spans).toHaveLength(2);
  });

  it('also replaces later repeats of a detected value', async () => {
    const text = 'Priya Raman called. Later priya raman wrote again, and Priya Ramanathan did not.';
    const tokens = [
      { entity: 'B-PERSON', score: 0.95, index: 1, word: 'priya' },
      { entity: 'I-PERSON', score: 0.95, index: 2, word: 'rama' },
      { entity: 'I-PERSON', score: 0.95, index: 3, word: '##n' },
    ];
    const r = await d.detect(text, async () => tokens);
    expect(r.spans.map((s: any) => s.value + '@' + (s.rule ?? ''))).toEqual(['Priya Raman@', 'priya raman@repeat']);
    expect(r.spans[1].type).toBe('PERSON');
    expect(r.spans[1].source).toBe('model');
  });

  it('chunks long text and shifts spans to the right offsets', async () => {
    const pad = 'Nothing to see in this line at all.\n'.repeat(40);
    const text = pad + email.text;
    const r = await d.detect(text, async (chunk: string) => {
      const i = chunk.indexOf(email.text);
      return i === 0 ? email.tokens : [];
    });
    const dan = r.spans.find((s: any) => s.value === 'Daniel Okafor');
    expect(dan).toBeTruthy();
    expect(text.slice(dan.start, dan.end)).toBe('Daniel Okafor');
  });
});
