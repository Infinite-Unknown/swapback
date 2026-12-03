import type { Span } from './types'

const overlaps = (a: Span, b: Span) => a.start < b.end && b.start < a.end

export function mergeSpans(model: Span[], validators: Span[]): Span[] {
  const vals = [...validators]
  const candidates = model
    .filter((m) => !vals.some((v) => overlaps(m, v)))
    .sort((a, b) => b.score - a.score || b.end - b.start - (a.end - a.start))
  const kept: Span[] = []
  for (const c of candidates) {
    if (!kept.some((k) => overlaps(c, k))) kept.push(c)
  }
  return [...vals, ...kept].sort((a, b) => a.start - b.start)
}
