import { describe, it, expect, beforeAll } from 'vitest';
import { has, load } from './_load';

function spansFor(text: string, items: [string, string][]) {
  const out: any[] = [];
  let from = 0;
  for (const [type, value] of items) {
    const start = text.indexOf(value, from);
    out.push({ start, end: start + value.length, type, value, source: 'model', score: 0.9 });
    from = start + value.length;
  }
  return out;
}

describe.skipIf(!has('src/core/session.ts'))('SwapSession', () => {
  let S: any;
  beforeAll(async () => { S = (await load('src/core/session.ts')).SwapSession; });

  it('gives the same value the same placeholder and numbers per tag', () => {
    const text = 'Priya Raman met Daniel Okafor. Priya Raman paid via priya@x.com.';
    const s = new S();
    const r = s.redact(text, spansFor(text, [['PERSON', 'Priya Raman'], ['PERSON', 'Daniel Okafor'], ['PERSON', 'Priya Raman'], ['EMAIL_ADDRESS', 'priya@x.com']]));
    expect(r.output).toBe('[PERSON_1] met [PERSON_2]. [PERSON_1] paid via [EMAIL_1].');
    expect(s.mapping).toEqual({ '[PERSON_1]': 'Priya Raman', '[PERSON_2]': 'Daniel Okafor', '[EMAIL_1]': 'priya@x.com' });
    expect(r.findings).toHaveLength(4);
    expect(r.findings[0]).toMatchObject({ type: 'PERSON', value: 'Priya Raman', placeholder: '[PERSON_1]', kept: false });
    expect(r.segments).toEqual([
      { kind: 'placeholder', text: '[PERSON_1]', type: 'PERSON', value: 'Priya Raman' },
      { kind: 'text', text: ' met ' },
      { kind: 'placeholder', text: '[PERSON_2]', type: 'PERSON', value: 'Daniel Okafor' },
      { kind: 'text', text: '. ' },
      { kind: 'placeholder', text: '[PERSON_1]', type: 'PERSON', value: 'Priya Raman' },
      { kind: 'text', text: ' paid via ' },
      { kind: 'placeholder', text: '[EMAIL_1]', type: 'EMAIL_ADDRESS', value: 'priya@x.com' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('leaves kept values as text and does not use a number for them', () => {
    const text = 'Priya Raman met Daniel Okafor and Ana Lee.';
    const s = new S();
    const r = s.redact(text, spansFor(text, [['PERSON', 'Priya Raman'], ['PERSON', 'Daniel Okafor'], ['PERSON', 'Ana Lee']]), new Set(['Daniel Okafor']));
    expect(r.output).toBe('[PERSON_1] met Daniel Okafor and [PERSON_2].');
    expect(r.findings[1]).toMatchObject({ value: 'Daniel Okafor', kept: true, placeholder: '' });
  });

  it('keeps the mapping across calls and matches values case and space insensitively', () => {
    const s = new S();
    s.redact('Call Priya Raman', spansFor('Call Priya Raman', [['PERSON', 'Priya Raman']]));
    const r = s.redact('priya  raman and Bo Chen', spansFor('priya  raman and Bo Chen', [['PERSON', 'priya  raman'], ['PERSON', 'Bo Chen']]));
    expect(r.output).toBe('[PERSON_1] and [PERSON_2]');
    expect(s.mapping['[PERSON_1]']).toBe('Priya Raman');
  });

  it('uses short tags and reset clears everything', () => {
    const s = new S();
    const text = 'Card 4111 1111 1111 1111 at Larkspur';
    const r = s.redact(text, spansFor(text, [['CREDIT_CARD', '4111 1111 1111 1111'], ['ORGANIZATION', 'Larkspur']]));
    expect(r.output).toBe('Card [CARD_1] at [ORG_1]');
    s.reset();
    expect(s.mapping).toEqual({});
    const r2 = s.redact('Larkspur', spansFor('Larkspur', [['ORGANIZATION', 'Larkspur']]));
    expect(r2.output).toBe('[ORG_1]');
  });

  it('returns the text unchanged when there are no spans', () => {
    const s = new S();
    const r = s.redact('nothing here', []);
    expect(r.output).toBe('nothing here');
    expect(r.segments).toEqual([{ kind: 'text', text: 'nothing here' }]);
    expect(r.findings).toEqual([]);
  });
});

describe.skipIf(!has('src/core/session.ts'))('SwapSession name linking', () => {
  let S: any;
  let R: any;
  beforeAll(async () => {
    S = (await load('src/core/session.ts')).SwapSession;
    R = await load('src/core/restore.ts');
  });

  it('gives a lone first name the placeholder of the full name seen later in the text', () => {
    const text = 'Hi Daniel, Priya Raman wrote. Daniel Okafor will reply.';
    const s = new S();
    const r = s.redact(text, spansFor(text, [['PERSON', 'Daniel'], ['PERSON', 'Priya Raman'], ['PERSON', 'Daniel Okafor']]));
    expect(r.output).toBe('Hi [PERSON_1], [PERSON_2] wrote. [PERSON_1] will reply.');
    expect(s.mapping).toEqual({ '[PERSON_1]': 'Daniel Okafor', '[PERSON_2]': 'Priya Raman' });
    expect(r.findings[0]).toMatchObject({ value: 'Daniel', placeholder: '[PERSON_1]', linkedTo: 'Daniel Okafor' });
    expect(r.findings[2].linkedTo).toBeUndefined();
  });

  it('links a lone last name and a name from an earlier redaction in the same session', () => {
    const s = new S();
    const a = 'Marcus Webb fixed it.';
    s.redact(a, spansFor(a, [['PERSON', 'Marcus Webb']]));
    const b = 'Thanks Marcus, and thanks Webb.';
    const r = s.redact(b, spansFor(b, [['PERSON', 'Marcus'], ['PERSON', 'Webb']]));
    expect(r.output).toBe('Thanks [PERSON_1], and thanks [PERSON_1].');
  });

  it('keeps a first name on its own when two full names share it', () => {
    const text = 'Daniel Okafor and Daniel Smith met. Daniel paid.';
    const s = new S();
    const r = s.redact(text, spansFor(text, [['PERSON', 'Daniel Okafor'], ['PERSON', 'Daniel Smith'], ['PERSON', 'Daniel']]));
    expect(r.output).toBe('[PERSON_1] and [PERSON_2] met. [PERSON_3] paid.');
    expect(r.findings[2].linkedTo).toBeUndefined();
  });

  it('does not link to a full name the user chose to keep', () => {
    const text = 'Daniel Okafor wrote. Thanks Daniel.';
    const s = new S();
    const r = s.redact(text, spansFor(text, [['PERSON', 'Daniel Okafor'], ['PERSON', 'Daniel']]), new Set(['Daniel Okafor']));
    expect(r.output).toBe('Daniel Okafor wrote. Thanks [PERSON_1].');
    expect(s.mapping).toEqual({ '[PERSON_1]': 'Daniel' });
  });

  it('never links other types', () => {
    const text = 'Paris Hilton went to Paris.';
    const s = new S();
    const r = s.redact(text, spansFor(text, [['PERSON', 'Paris Hilton'], ['LOCATION', 'Paris']]));
    expect(r.output).toBe('[PERSON_1] went to [LOCATION_1].');
  });

  it('restores a linked placeholder to the full name', () => {
    const text = 'Hi Daniel. Daniel Okafor here.';
    const s = new S();
    s.redact(text, spansFor(text, [['PERSON', 'Daniel'], ['PERSON', 'Daniel Okafor']]));
    expect(R.restoreText('Ask [PERSON_1] today.', s.mapping).text).toBe('Ask Daniel Okafor today.');
  });
});
