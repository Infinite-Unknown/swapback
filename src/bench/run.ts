import { detect } from '../core/detect'
import type { Classify, DetectMode } from '../core/detect'
import { parseMarkup } from './dataset'
import { prf, scoreSpans } from './metrics'
import type { Counts, PRF } from './metrics'

const ORDER = [
  'PERSON',
  'ORGANIZATION',
  'LOCATION',
  'EMAIL_ADDRESS',
  'PHONE_NUMBER',
  'CREDIT_CARD',
  'IBAN_CODE',
  'IP_ADDRESS',
  'SECRET',
]

export interface BenchRow {
  type: string
  model: PRF | null
  validators: PRF
  combined: PRF | null
}

export interface BenchResult {
  rows: BenchRow[]
  speed: { model: number | null; validators: number; combined: number | null }
  sampleCount: number
  labelCount: number
}

export async function runBenchmark(
  samples: string[],
  classify: Classify | null,
  onProgress?: (done: number, total: number) => void,
): Promise<BenchResult> {
  const modes: DetectMode[] = classify ? ['model', 'validators', 'combined'] : ['validators']
  const totals: Record<string, Record<string, Counts>> = {}
  const time: Record<string, number> = {}
  for (const m of modes) {
    totals[m] = {}
    time[m] = 0
  }
  let chars = 0
  let labelCount = 0
  const goldTypes = new Set<string>()

  for (let i = 0; i < samples.length; i++) {
    const { text, spans: gold } = parseMarkup(samples[i])
    chars += text.length
    labelCount += gold.length
    for (const g of gold) goldTypes.add(g.type)
    for (const mode of modes) {
      const r = await detect(text, classify, { mode })
      time[mode] += r.ms
      const scores = scoreSpans(gold, r.spans)
      for (const [type, c] of Object.entries(scores)) {
        const t = (totals[mode][type] ??= { tp: 0, fp: 0, fn: 0 })
        t.tp += c.tp
        t.fp += c.fp
        t.fn += c.fn
      }
    }
    onProgress?.(i + 1, samples.length)
  }

  const cell = (mode: DetectMode, type: string): PRF | null =>
    modes.includes(mode) ? prf(totals[mode][type] ?? { tp: 0, fp: 0, fn: 0 }) : null
  const types = [...ORDER.filter((t) => goldTypes.has(t)), 'ALL']
  const rows: BenchRow[] = types.map((type) => ({
    type,
    model: cell('model', type),
    validators: cell('validators', type) as PRF,
    combined: cell('combined', type),
  }))
  const speed = (mode: DetectMode) => (modes.includes(mode) && chars > 0 ? (time[mode] / chars) * 1000 : null)
  return {
    rows,
    speed: { model: speed('model'), validators: speed('validators') ?? 0, combined: speed('combined') },
    sampleCount: samples.length,
    labelCount,
  }
}
