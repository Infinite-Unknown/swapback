import { describe, it, expect, beforeAll } from 'vitest';
import { has, load } from './_load';

const sp = (start: number, end: number, type: string, source: string, score = 0.9) =>
  ({ start, end, type, value: 'x'.repeat(end - start), source, score });

describe.skipIf(!has('src/core/merge.ts'))('mergeSpans', () => {
  let m: any;
  beforeAll(async () => { m = await load('src/core/merge.ts'); });

  it('keeps validator spans and drops model spans that overlap them', () => {
    const model = [sp(0, 5, 'PERSON', 'model'), sp(10, 30, 'PHONE_NUMBER', 'model'), sp(40, 50, 'LOCATION', 'model')];
    const val = [sp(12, 28, 'PHONE_NUMBER', 'validator', 1)];
    const out = m.mergeSpans(model, val);
    expect(out.map((s: any) => [s.start, s.end, s.source])).toEqual([
      [0, 5, 'model'], [12, 28, 'validator'], [40, 50, 'model'],
    ]);
  });

  it('between overlapping model spans keeps the higher score, then the longer', () => {
    const out = m.mergeSpans([sp(0, 10, 'PERSON', 'model', 0.7), sp(5, 12, 'ORGANIZATION', 'model', 0.9)], []);
    expect(out.map((s: any) => s.type)).toEqual(['ORGANIZATION']);
    const tie = m.mergeSpans([sp(0, 4, 'PERSON', 'model', 0.8), sp(2, 12, 'ORGANIZATION', 'model', 0.8)], []);
    expect(tie.map((s: any) => s.type)).toEqual(['ORGANIZATION']);
  });

  it('returns spans sorted by start with no overlaps', () => {
    const out = m.mergeSpans([sp(30, 35, 'PERSON', 'model'), sp(0, 3, 'PERSON', 'model')], [sp(10, 20, 'EMAIL_ADDRESS', 'validator', 1)]);
    expect(out.map((s: any) => s.start)).toEqual([0, 10, 30]);
  });

  it('does not change its inputs', () => {
    const model = [sp(0, 5, 'PERSON', 'model')];
    const copy = JSON.stringify(model);
    m.mergeSpans(model, [sp(3, 8, 'EMAIL_ADDRESS', 'validator', 1)]);
    expect(JSON.stringify(model)).toBe(copy);
  });
});
