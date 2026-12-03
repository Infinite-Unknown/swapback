import { describe, it, expect, beforeAll } from 'vitest';
import { has, load } from './_load';

// Uses the real open model, downloaded from huggingface.co on first run and cached.
describe.skipIf(!has('src/model/classifier.ts'))('loadClassifier (real model)', () => {
  let c: any;
  let classify: any;
  const pcts: number[] = [];
  beforeAll(async () => {
    c = await load('src/model/classifier.ts');
    classify = await c.loadClassifier((p: number) => pcts.push(p));
  });

  it('names the model it loads', () => {
    expect(c.MODEL_ID).toBe('onnx-community/bert-small-pii-detection-ONNX');
  });

  it('reports progress as numbers from 0 to 100', () => {
    for (const p of pcts) {
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(100);
    }
  });

  it('returns every token, including O, in the ModelToken shape', async () => {
    const toks = await classify('Hi, this is Daniel Okafor from Larkspur Outfitters.');
    expect(toks.some((t: any) => t.entity === 'O')).toBe(true);
    expect(toks.find((t: any) => t.word === 'daniel')?.entity).toBe('B-PERSON');
    for (const t of toks) expect(Object.keys(t).sort()).toEqual(['entity', 'index', 'score', 'word']);
  });

  it('works end to end with detect()', async () => {
    const d = await load('src/core/detect.ts');
    const r = await d.detect('Please refund Daniel Okafor at daniel@larkspur.example today.', classify);
    expect(r.modelUsed).toBe(true);
    const got = r.spans.map((s: any) => s.type + '=' + s.value);
    expect(got).toContain('PERSON=Daniel Okafor');
    expect(got).toContain('EMAIL_ADDRESS=daniel@larkspur.example');
  });
});
