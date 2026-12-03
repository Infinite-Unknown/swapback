import { describe, it, expect, beforeAll } from 'vitest';
import { has, load } from './_load';

const ready = has('src/bench/metrics.ts') && has('src/bench/run.ts');

describe.skipIf(!ready)('benchmark metrics and runner', () => {
  let m: any;
  let run: any;
  let ds: any;
  beforeAll(async () => {
    m = await load('src/bench/metrics.ts');
    run = await load('src/bench/run.ts');
    ds = await load('src/bench/dataset.ts');
  });

  it('scoreSpans counts tp, fp and fn per type and in ALL', () => {
    const gold = [{ start: 0, end: 5, type: 'PERSON' }, { start: 10, end: 20, type: 'EMAIL_ADDRESS' }];
    const pred = [{ start: 1, end: 4, type: 'PERSON' }, { start: 10, end: 20, type: 'PHONE_NUMBER' }, { start: 30, end: 35, type: 'PERSON' }];
    const s = m.scoreSpans(gold, pred);
    expect(s.PERSON).toEqual({ tp: 1, fp: 1, fn: 0 });
    expect(s.EMAIL_ADDRESS).toEqual({ tp: 0, fp: 0, fn: 1 });
    expect(s.PHONE_NUMBER).toEqual({ tp: 0, fp: 1, fn: 0 });
    expect(s.ALL).toEqual({ tp: 1, fp: 2, fn: 1 });
  });

  it('prf is zero-safe', () => {
    const a = m.prf({ tp: 1, fp: 1, fn: 0 });
    expect(a.precision).toBe(0.5);
    expect(a.recall).toBe(1);
    expect(a.f1).toBeCloseTo(0.6667, 3);
    expect(m.prf({ tp: 0, fp: 0, fn: 0 })).toEqual({ precision: 0, recall: 0, f1: 0 });
  });

  it('runs validators only when there is no classifier', async () => {
    const calls: number[][] = [];
    const r = await run.runBenchmark(ds.SAMPLES.slice(0, 3), null, (done: number, total: number) => calls.push([done, total]));
    expect(r.sampleCount).toBe(3);
    expect(calls[calls.length - 1]).toEqual([3, 3]);
    const all = r.rows[r.rows.length - 1];
    expect(all.type).toBe('ALL');
    expect(all.model).toBeNull();
    expect(all.combined).toBeNull();
    expect(all.validators.f1).toBeGreaterThanOrEqual(0);
    expect(r.speed.model).toBeNull();
    expect(typeof r.speed.validators).toBe('number');
  });

  it('runs all three modes with the real model', async () => {
    const c = await load('src/model/classifier.ts');
    const classify = await c.loadClassifier();
    const r = await run.runBenchmark(ds.SAMPLES.slice(0, 5), classify);
    expect(r.sampleCount).toBe(5);
    expect(r.labelCount).toBeGreaterThan(0);
    const all = r.rows.find((x: any) => x.type === 'ALL');
    for (const mode of ['model', 'validators', 'combined']) {
      for (const k of ['precision', 'recall', 'f1']) {
        expect(all[mode][k]).toBeGreaterThanOrEqual(0);
        expect(all[mode][k]).toBeLessThanOrEqual(1);
      }
    }
    // every validator span survives the merge, so combined recall can never be lower
    expect(all.combined.recall).toBeGreaterThanOrEqual(all.validators.recall);
    expect(typeof r.speed.combined).toBe('number');
  });
});
