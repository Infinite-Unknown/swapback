export type Counts = { tp: number; fp: number; fn: number }
export type PRF = { precision: number; recall: number; f1: number }
type S = { start: number; end: number; type: string }

export function scoreSpans(gold: S[], pred: S[]): Record<string, Counts> {
  const out: Record<string, Counts> = { ALL: { tp: 0, fp: 0, fn: 0 } }
  const get = (t: string) => (out[t] ??= { tp: 0, fp: 0, fn: 0 })
  const used = new Set<number>()
  for (const p of pred) {
    const gi = gold.findIndex((g, i) => !used.has(i) && g.type === p.type && p.start < g.end && g.start < p.end)
    if (gi >= 0) {
      used.add(gi)
      get(p.type).tp++
      out.ALL.tp++
    } else {
      get(p.type).fp++
      out.ALL.fp++
    }
  }
  gold.forEach((g, i) => {
    if (!used.has(i)) {
      get(g.type).fn++
      out.ALL.fn++
    }
  })
  return out
}

export function prf(c: Counts): PRF {
  const precision = c.tp + c.fp === 0 ? 0 : c.tp / (c.tp + c.fp)
  const recall = c.tp + c.fn === 0 ? 0 : c.tp / (c.tp + c.fn)
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall)
  return { precision, recall, f1 }
}
