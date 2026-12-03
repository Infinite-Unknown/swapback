import { describe, it, expect, beforeAll } from 'vitest';
import { has, load } from './_load';

const mapping = { '[PERSON_1]': 'Priya Raman', '[EMAIL_1]': 'priya.raman@larkspur.example', '[CARD_1]': '4111 1111 1111 1111' };

describe.skipIf(!has('src/core/restore.ts'))('restoreText', () => {
  let r: any;
  beforeAll(async () => { r = await load('src/core/restore.ts'); });

  it('swaps exact placeholders back', () => {
    const out = r.restoreText('Dear [PERSON_1], we wrote to [EMAIL_1].', mapping);
    expect(out.text).toBe('Dear Priya Raman, we wrote to priya.raman@larkspur.example.');
    expect(out.restored).toBe(2);
    expect(out.unknown).toEqual([]);
    expect(out.segments).toEqual([
      { kind: 'text', text: 'Dear ' },
      { kind: 'restored', text: 'Priya Raman', placeholder: '[PERSON_1]' },
      { kind: 'text', text: ', we wrote to ' },
      { kind: 'restored', text: 'priya.raman@larkspur.example', placeholder: '[EMAIL_1]' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('matches placeholders that a chat assistant rewrote', () => {
    for (const v of ['PERSON_1', 'Person 1', '[person-1]', 'PERSON1', '[PERSON_1', 'PERSON_1]']) {
      expect(r.restoreText('Hi ' + v + '!', mapping).text).toBe('Hi Priya Raman!');
    }
    expect(r.restoreText("[PERSON_1]'s card [CARD_1]", mapping).text).toBe("Priya Raman's card 4111 1111 1111 1111");
  });

  it('flags placeholders that are not in the mapping and leaves them as they are', () => {
    const out = r.restoreText('Ask [PERSON_7] and PERSON_7 again.', mapping);
    expect(out.text).toBe('Ask [PERSON_7] and PERSON_7 again.');
    expect(out.restored).toBe(0);
    expect(out.unknown).toEqual(['[PERSON_7]']);
    expect(out.segments[1]).toEqual({ kind: 'unknown', text: '[PERSON_7]' });
  });

  it('does not touch normal words', () => {
    const t = 'Personal 1 to 1 time with an IPv4 address and a CARDIGAN.';
    const out = r.restoreText(t, mapping);
    expect(out.text).toBe(t);
    expect(out.restored).toBe(0);
    expect(out.segments).toEqual([{ kind: 'text', text: t }]);
    // loose forms (no bracket, no underscore) only count when they are in the mapping
    const t2 = 'She is Age 30 and Person 4 in line.';
    const out2 = r.restoreText(t2, mapping);
    expect(out2.text).toBe(t2);
    expect(out2.unknown).toEqual([]);
    expect(out2.segments).toEqual([{ kind: 'text', text: t2 }]);
  });
});
