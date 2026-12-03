import { describe, it, expect, beforeAll } from 'vitest';
import { has, load } from './_load';

const MUST = ['PERSON', 'ORGANIZATION', 'LOCATION', 'EMAIL_ADDRESS', 'PHONE_NUMBER', 'CREDIT_CARD', 'IBAN_CODE', 'IP_ADDRESS', 'SECRET'];

describe.skipIf(!has('src/bench/dataset.ts'))('benchmark dataset', () => {
  let ds: any;
  let v: any;
  beforeAll(async () => {
    ds = await load('src/bench/dataset.ts');
    v = await load('src/core/validators.ts');
  });

  it('parseMarkup turns {{TYPE:value}} into text and spans', () => {
    expect(ds.parseMarkup('Hi {{PERSON:Ana Lee}}, mail {{EMAIL_ADDRESS:ana@x.io}}.')).toEqual({
      text: 'Hi Ana Lee, mail ana@x.io.',
      spans: [
        { start: 3, end: 10, type: 'PERSON' },
        { start: 17, end: 25, type: 'EMAIL_ADDRESS' },
      ],
    });
    expect(ds.parseMarkup('no labels')).toEqual({ text: 'no labels', spans: [] });
  });

  it('has at least 30 samples and 120 labels, 5+ of each core type', () => {
    expect(ds.SAMPLES.length).toBeGreaterThanOrEqual(30);
    const counts: Record<string, number> = {};
    let total = 0;
    for (const raw of ds.SAMPLES) {
      const p = ds.parseMarkup(raw);
      expect(p.text.includes('{{')).toBe(false);
      expect(p.text.includes('}}')).toBe(false);
      for (const sp of p.spans) {
        counts[sp.type] = (counts[sp.type] ?? 0) + 1;
        total++;
        const value = p.text.slice(sp.start, sp.end);
        if (sp.type === 'CREDIT_CARD') expect(v.luhnValid(value)).toBe(true);
        if (sp.type === 'IBAN_CODE') expect(v.ibanValid(value)).toBe(true);
      }
    }
    expect(total).toBeGreaterThanOrEqual(120);
    for (const t of MUST) expect(counts[t] ?? 0).toBeGreaterThanOrEqual(5);
  });

  it('says plainly that it is synthetic', () => {
    expect(ds.DATASET_NOTE).toContain('Synthetic test set written for this project');
    expect(ds.SAMPLES.join('').includes('\u2014')).toBe(false);
  });
});
