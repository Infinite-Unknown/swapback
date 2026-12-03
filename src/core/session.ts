import { tagFor } from './types'
import type { Span } from './types'

export interface Finding extends Span {
  placeholder: string
  kept: boolean
  /** Full name this lone first or last name was linked to, when it shares its placeholder. */
  linkedTo?: string
}

const norm = (v: string) => v.trim().replace(/\s+/g, ' ').toLowerCase()
const isPerson = (type: string) => type === 'PERSON'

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

  /**
   * Links a lone first or last name ("Daniel") to the one full name in this session
   * that starts or ends with it ("Daniel Okafor"), so both share one placeholder.
   * A name that matches two or more full names stays on its own.
   */
  private personAliases(spans: Span[], kept: Set<string>): Map<string, string> {
    const full = new Map<string, string>()
    for (const [placeholder, value] of Object.entries(this.mapping)) {
      if (placeholder.startsWith('[PERSON_') && norm(value).includes(' ')) full.set(norm(value), value)
    }
    for (const s of spans) {
      if (isPerson(s.type) && !kept.has(s.value) && norm(s.value).includes(' ')) {
        if (!full.has(norm(s.value))) full.set(norm(s.value), s.value.trim())
      }
    }
    const aliases = new Map<string, string>()
    for (const s of spans) {
      const word = norm(s.value)
      if (!isPerson(s.type) || word.includes(' ') || word.length < 2) continue
      const hits = [...full.entries()].filter(([key]) => {
        const parts = key.split(' ')
        return parts[0] === word || parts[parts.length - 1] === word
      })
      if (hits.length === 1) aliases.set(s.value, hits[0][1])
    }
    return aliases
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
    const aliases = this.personAliases(spans, kept)
    for (const span of [...spans].sort((a, b) => a.start - b.start)) {
      addText(text.slice(pos, span.start))
      if (kept.has(span.value)) {
        findings.push({ ...span, placeholder: '', kept: true })
        addText(span.value)
      } else {
        const linkedTo = isPerson(span.type) ? aliases.get(span.value) : undefined
        const placeholder = this.placeholderFor(span.type, linkedTo ?? span.value)
        findings.push(linkedTo ? { ...span, placeholder, kept: false, linkedTo } : { ...span, placeholder, kept: false })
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
