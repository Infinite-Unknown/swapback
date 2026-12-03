import type { ModelToken, Span } from './types'
import { detectWithValidators } from './validators'
import { chunkText } from './chunk'
import { alignTokens } from './align'
import { mergeSpans } from './merge'

export type Classify = (text: string) => Promise<ModelToken[]>
export type DetectMode = 'combined' | 'model' | 'validators'

export interface DetectResult {
  spans: Span[]
  modelUsed: boolean
  modelError?: string
  modelSpans: Span[]
  validatorSpans: Span[]
  ms: number
}

const isAlnum = (ch: string | undefined) => ch !== undefined && /[\p{L}\p{N}]/u.test(ch)
const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) =>
  a.start < b.end && b.start < a.end

export async function detect(
  text: string,
  classify?: Classify | null,
  opts: { mode?: DetectMode } = {},
): Promise<DetectResult> {
  const t0 = performance.now()
  const mode = opts.mode ?? 'combined'
  const validatorSpans = mode === 'model' ? [] : detectWithValidators(text)
  let modelSpans: Span[] = []
  let modelUsed = false
  let modelError: string | undefined
  if (mode !== 'validators' && classify) {
    try {
      const acc: Span[] = []
      for (const chunk of chunkText(text, 800)) {
        const tokens = await classify(chunk.text)
        for (const s of alignTokens(chunk.text, tokens)) {
          acc.push({ ...s, start: s.start + chunk.offset, end: s.end + chunk.offset })
        }
      }
      modelSpans = acc
      modelUsed = true
    } catch (err) {
      modelSpans = []
      modelUsed = false
      modelError = err instanceof Error ? err.message : String(err)
    }
  }
  const merged = mergeSpans(modelSpans, validatorSpans)
  const added: Span[] = []
  const lower = text.toLowerCase()
  for (const span of merged) {
    if (span.value.length < 4) continue
    const needle = span.value.toLowerCase()
    let from = 0
    for (;;) {
      const p = lower.indexOf(needle, from)
      if (p < 0) break
      from = p + 1
      const end = p + needle.length
      if (isAlnum(text[p - 1]) || isAlnum(text[end])) continue
      const cand = { start: p, end }
      if (merged.some((m) => overlaps(m, cand)) || added.some((a) => overlaps(a, cand))) continue
      added.push({ ...span, start: p, end, value: text.slice(p, end), rule: 'repeat' })
    }
  }
  const spans = [...merged, ...added].sort((a, b) => a.start - b.start)
  return { spans, modelUsed, modelError, modelSpans, validatorSpans, ms: performance.now() - t0 }
}
