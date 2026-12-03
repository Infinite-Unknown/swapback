import { describe, it, expect, beforeAll } from 'vitest';
import { has, load } from './_load';

const REQUIRED = [
  'Priya Raman', 'priya.raman@larkspur.example', '+60 12-345 6789', '4111 1111 1111 1111',
  'GB82 WEST 1234 5698 7654 32', '10.24.8.17', 'sk_live_51HxYzAbCdEf123456', 'Daniel Okafor',
  'Larkspur Outfitters', 'Kuala Lumpur',
];

describe.skipIf(!has('src/samples.ts'))('demo samples', () => {
  let s: any;
  let v: any;
  beforeAll(async () => {
    s = await load('src/samples.ts');
    v = await load('src/core/validators.ts');
  });

  it('SAMPLE_TEXT is a realistic length and holds every required item', () => {
    expect(s.SAMPLE_TEXT.length).toBeGreaterThanOrEqual(2500);
    expect(s.SAMPLE_TEXT.length).toBeLessThanOrEqual(3500);
    for (const r of REQUIRED) expect(s.SAMPLE_TEXT).toContain(r);
    expect(s.SAMPLE_TEXT.indexOf('Priya Raman')).toBeLessThan(80);
  });

  it('validators find each structured kind, and the first email is Priya\'s', () => {
    const spans = v.detectWithValidators(s.SAMPLE_TEXT);
    const types = new Set(spans.map((x: any) => x.type));
    for (const t of ['EMAIL_ADDRESS', 'PHONE_NUMBER', 'CREDIT_CARD', 'IBAN_CODE', 'IP_ADDRESS', 'SECRET']) expect(types.has(t)).toBe(true);
    expect(spans.find((x: any) => x.type === 'EMAIL_ADDRESS').value).toBe('priya.raman@larkspur.example');
  });

  it('SAMPLE_REPLY uses placeholders, a rewritten one and an unknown one', () => {
    for (const p of ['[PERSON_1]', '[EMAIL_1]', '[CARD_1]', 'Person 2', '[PERSON_9]']) expect(s.SAMPLE_REPLY).toContain(p);
    expect(s.SAMPLE_REPLY_NOTE).toBe('Sample reply written for this demo. It was not produced by any assistant.');
  });

  it('has no em dash', () => {
    expect(s.SAMPLE_TEXT.includes('\u2014')).toBe(false);
    expect(s.SAMPLE_REPLY.includes('\u2014')).toBe(false);
  });
});
