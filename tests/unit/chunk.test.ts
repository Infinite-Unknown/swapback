import { describe, it, expect, beforeAll } from 'vitest';
import { has, load } from './_load';

describe.skipIf(!has('src/core/chunk.ts'))('chunkText', () => {
  let c: any;
  beforeAll(async () => { c = await load('src/core/chunk.ts'); });

  it('returns [] for an empty string', () => {
    expect(c.chunkText('')).toEqual([]);
  });

  it('returns one chunk for short text', () => {
    expect(c.chunkText('Hello there.', 800)).toEqual([{ text: 'Hello there.', offset: 0 }]);
  });

  it('splits long text into chunks that rebuild the text exactly', () => {
    const para = 'Priya Raman called about the refund. She wants it by Friday.\n';
    const text = para.repeat(60);
    const chunks = c.chunkText(text, 800);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.map((x: any) => x.text).join('')).toBe(text);
    for (const ch of chunks) {
      expect(ch.text.length).toBeLessThanOrEqual(800);
      expect(text.slice(ch.offset, ch.offset + ch.text.length)).toBe(ch.text);
    }
    // cuts land right after a newline when one is available in the second half of the window
    expect(chunks[0].text.endsWith('\n')).toBe(true);
  });

  it('falls back to a whitespace cut, then a hard cut', () => {
    const words = 'alpha '.repeat(300);
    const a = c.chunkText(words, 100);
    expect(a.map((x: any) => x.text).join('')).toBe(words);
    expect(a[0].text.endsWith(' ')).toBe(true);
    const solid = 'x'.repeat(250);
    const b = c.chunkText(solid, 100);
    expect(b.map((x: any) => x.text.length)).toEqual([100, 100, 50]);
  });
});
