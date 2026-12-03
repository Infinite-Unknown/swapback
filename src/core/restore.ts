import { TAGS } from './types'

export type RestoreSegment =
  | { kind: 'text'; text: string }
  | { kind: 'restored'; text: string; placeholder: string }
  | { kind: 'unknown'; text: string }

export interface RestoreResult {
  text: string
  segments: RestoreSegment[]
  restored: number
  unknown: string[]
}

export function restoreText(reply: string, mapping: Record<string, string>): RestoreResult {
  const tags = [...new Set(Object.values(TAGS))].sort((a, b) => b.length - a.length)
  const re = new RegExp('\\[?\\b(' + tags.join('|') + ')([ _-]?)(\\d{1,3})\\b\\]?', 'gi')
  const segments: RestoreSegment[] = []
  const unknown: string[] = []
  let restored = 0
  const addText = (t: string) => {
    if (!t) return
    const last = segments[segments.length - 1]
    if (last && last.kind === 'text') last.text += t
    else segments.push({ kind: 'text', text: t })
  }
  let pos = 0
  for (const m of reply.matchAll(re)) {
    const idx = m.index ?? 0
    addText(reply.slice(pos, idx))
    pos = idx + m[0].length
    const key = '[' + m[1].toUpperCase() + '_' + m[3] + ']'
    if (key in mapping) {
      segments.push({ kind: 'restored', text: mapping[key], placeholder: key })
      restored += 1
    } else if (m[0].includes('[') || m[0].includes(']') || m[2] === '_') {
      segments.push({ kind: 'unknown', text: m[0] })
      if (!unknown.includes(key)) unknown.push(key)
    } else {
      addText(m[0])
    }
  }
  addText(reply.slice(pos))
  return { text: segments.map((s) => s.text).join(''), segments, restored, unknown }
}
