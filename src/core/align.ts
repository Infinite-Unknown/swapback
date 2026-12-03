import { IGNORED_MODEL_TYPES } from './types'
import type { ModelToken, Span } from './types'

interface Raw {
  start: number
  end: number
  type: string
  scores: number[]
}

const GREETINGS = new Set(['hi', 'hello', 'hey', 'dear', 'thanks', 'thank', 'regards', 'cheers', 'merci'])

export function alignTokens(text: string, tokens: ModelToken[], minScore = 0.5): Span[] {
  let norm = ''
  const map: number[] = []
  const mlen: number[] = []
  let i = 0
  for (const ch of text) {
    const n = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    for (let k = 0; k < n.length; k++) {
      norm += n[k]
      map.push(i)
      mlen.push(ch.length)
    }
    i += ch.length
  }

  const raws: Raw[] = []
  let open: Raw | null = null
  let prevIndex = -100
  let cursor = 0
  const close = () => {
    if (open) raws.push(open)
    open = null
  }

  const sorted = [...tokens].sort((a, b) => a.index - b.index)
  for (const tok of sorted) {
    const w = (tok.word.startsWith('##') ? tok.word.slice(2) : tok.word).toLowerCase()
    if (w === '' || w === '[unk]') {
      close()
      continue
    }
    const p = norm.indexOf(w, cursor)
    if (p < 0 || p - cursor > 32) {
      close()
      continue
    }
    const start = map[p]
    const end = map[p + w.length - 1] + mlen[p + w.length - 1]
    cursor = p + w.length
    const prev = prevIndex
    prevIndex = tok.index

    if (tok.entity === 'O') {
      close()
      continue
    }
    const type = tok.entity.slice(2)
    const o = open as Raw | null
    if (
      o &&
      o.type === type &&
      tok.index === prev + 1 &&
      (tok.entity.startsWith('I-') || tok.word.startsWith('##')) &&
      !text.slice(o.end, start).includes('\n')
    ) {
      o.end = end
      o.scores.push(tok.score)
    } else {
      close()
      open = { start, end, type, scores: [tok.score] }
    }
  }
  close()

  const out: Span[] = []
  for (const r of raws) {
    let { start, end } = r
    while (start > 0 && /[\p{L}\p{N}]/u.test(text[start - 1])) start--
    while (end < text.length && /[\p{L}\p{N}]/u.test(text[end])) end++
    while (end > start && /[\s,.;:!?)]/.test(text[end - 1])) end--
    while (start < end && /[\s(]/.test(text[start])) start++
    if (r.type === 'PERSON') {
      const m = /^(\S+)[\s,]+/.exec(text.slice(start, end))
      if (m && GREETINGS.has(m[1].replace(/[^\p{L}]/gu, '').toLowerCase())) start += m[0].length
    }
    const score = r.scores.reduce((a, b) => a + b, 0) / r.scores.length
    if (end <= start || score < minScore || IGNORED_MODEL_TYPES.includes(r.type)) continue
    out.push({ start, end, type: r.type, value: text.slice(start, end), source: 'model', score })
  }
  return out
}
