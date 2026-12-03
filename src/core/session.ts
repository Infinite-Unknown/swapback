import { tagFor } from './types'
import type { Span } from './types'

export interface Finding extends Span {
  placeholder: string
  kept: boolean
}

export type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'placeholder'; text: string; type: string; value: string }

export interface RedactResult {
  output: string
  segments: Segment[]
  findings: Finding[]
}

export class SwapSession {
  mapping: Record<string, string> = {}
  private keys = new Map<string, string>()
  private counters = new Map<string, number>()

  placeholderFor(type: string, value: string): string {
    const tag = tagFor(type)
    const key = tag + ':' + value.trim().replace(/\s+/g, ' ').toLowerCase()
    const known = this.keys.get(key)
    if (known) return known
    const n = (this.counters.get(tag) ?? 0) + 1
    this.counters.set(tag, n)
    const placeholder = '[' + tag + '_' + n + ']'
    this.keys.set(key, placeholder)
    this.mapping[placeholder] = value.trim()
    return placeholder
  }

  redact(text: string, spans: Span[], kept: Set<string> = new Set()): RedactResult {
    const segments: Segment[] = []
    const findings: Finding[] = []
    const addText = (t: string) => {
      if (!t) return
      const last = segments[segments.length - 1]
      if (last && last.kind === 'text') last.text += t
      else segments.push({ kind: 'text', text: t })
    }
    let pos = 0
    for (const span of [...spans].sort((a, b) => a.start - b.start)) {
      addText(text.slice(pos, span.start))
      if (kept.has(span.value)) {
        findings.push({ ...span, placeholder: '', kept: true })
        addText(span.value)
      } else {
        const placeholder = this.placeholderFor(span.type, span.value)
        findings.push({ ...span, placeholder, kept: false })
        segments.push({ kind: 'placeholder', text: placeholder, type: span.type, value: span.value })
      }
      pos = span.end
    }
    addText(text.slice(pos))
    return { output: segments.map((s) => s.text).join(''), segments, findings }
  }

  reset(): void {
    this.mapping = {}
    this.keys.clear()
    this.counters.clear()
  }
}
