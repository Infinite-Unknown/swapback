import { describe, it, expect, beforeAll } from 'vitest';
import { has, load } from './_load';

const ready = has('src/core/validators.ts') && has('src/core/types.ts');

describe.skipIf(!ready)('validators', () => {
  let v: any;
  let t: any;
  beforeAll(async () => {
    v = await load('src/core/validators.ts');
    t = await load('src/core/types.ts');
  });

  it('luhnValid accepts a valid card number and rejects a wrong check digit', () => {
    expect(v.luhnValid('4111111111111111')).toBe(true);
    expect(v.luhnValid('4111111111111112')).toBe(false);
    expect(v.luhnValid('5500 0000 0000 0004')).toBe(true);
  });

  it('ibanValid checks mod 97 and ignores spaces', () => {
    expect(v.ibanValid('GB82 WEST 1234 5698 7654 32')).toBe(true);
    expect(v.ibanValid('GB82WEST12345698765432')).toBe(true);
    expect(v.ibanValid('GB82 WEST 1234 5698 7654 33')).toBe(false);
  });

  it('finds each kind of structured item with the right type and exact value', () => {
    const text =
      'Mail priya.raman@larkspur.example or call +60 12-345 6789. Card 4111 1111 1111 1111, bad card 4111 1111 1111 1112. ' +
      'Server 10.24.8.17, key sk_live_51HxYzAbCdEf123456. IBAN GB82 WEST 1234 5698 7654 32. Date 2026-12-03.';
    const spans = v.detectWithValidators(text);
    const got = spans.map((s: any) => s.type + '=' + s.value);
    expect(got).toEqual([
      'EMAIL_ADDRESS=priya.raman@larkspur.example',
      'PHONE_NUMBER=+60 12-345 6789',
      'CREDIT_CARD=4111 1111 1111 1111',
      'IP_ADDRESS=10.24.8.17',
      'SECRET=sk_live_51HxYzAbCdEf123456',
      'IBAN_CODE=GB82 WEST 1234 5698 7654 32',
    ]);
    for (const s of spans) {
      expect(text.slice(s.start, s.end)).toBe(s.value);
      expect(s.source).toBe('validator');
      expect(s.score).toBe(1);
      expect(typeof s.rule).toBe('string');
    }
  });

  it('finds other secret formats', () => {
    const text = 'aws AKIAIOSFODNN7EXAMPLE and gh ghp_abcdefghijklmnopqrstuvwxyz0123456789AB ok';
    const spans = v.detectWithValidators(text);
    expect(spans.map((s: any) => s.type + '=' + s.value)).toEqual([
      'SECRET=AKIAIOSFODNN7EXAMPLE',
      'SECRET=ghp_abcdefghijklmnopqrstuvwxyz0123456789AB',
    ]);
  });

  it('returns no spans for plain text', () => {
    expect(v.detectWithValidators('We met on Monday at 10 and talked for 45 minutes.')).toEqual([]);
  });

  it('types.ts exports the placeholder tags', () => {
    expect(t.TAGS.PERSON).toBe('PERSON');
    expect(t.TAGS.EMAIL_ADDRESS).toBe('EMAIL');
    expect(t.TAGS.CREDIT_CARD).toBe('CARD');
    expect(t.TAGS.ORGANIZATION).toBe('ORG');
    expect(t.tagFor('PHONE_NUMBER')).toBe('PHONE');
    expect(t.tagFor('SOMETHING_NEW')).toBe('SOMETHING_NEW');
    expect(t.IGNORED_MODEL_TYPES).toEqual(['DATE_TIME', 'TITLE']);
  });
});
