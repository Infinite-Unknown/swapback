import type { Span } from './types'

export function luhnValid(s: string): boolean {
  const digits = s.replace(/\D/g, '')
  if (digits.length < 2) return false
  let sum = 0
  let dbl = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48
    if (dbl) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    dbl = !dbl
  }
  return sum % 10 === 0
}

export function ibanValid(s: string): boolean {
  const v = s.replace(/\s+/g, '').toUpperCase()
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v)) return false
  const moved = v.slice(4) + v.slice(0, 4)
  let rem = 0
  for (const ch of moved) {
    const code = ch.charCodeAt(0)
    const num = code >= 65 ? String(code - 55) : ch
    for (const dch of num) rem = (rem * 10 + (dch.charCodeAt(0) - 48)) % 97
  }
  return rem === 1
}

const PRIORITY: Record<string, number> = {
  SECRET: 6,
  EMAIL_ADDRESS: 5,
  IBAN_CODE: 4,
  CREDIT_CARD: 3,
  IP_ADDRESS: 2,
  PHONE_NUMBER: 1,
}

const digitCount = (s: string) => s.replace(/\D/g, '').length

export function detectWithValidators(text: string): Span[] {
  const cands: Span[] = []
  const push = (m: RegExpMatchArray, type: string, rule: string) => {
    const start = m.index ?? 0
    const value = m[0]
    cands.push({ start, end: start + value.length, type, value, source: 'validator', score: 1, rule })
  }

  for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) push(m, 'EMAIL_ADDRESS', 'email')

  for (const m of text.matchAll(/\b(?:\d[ -]?){12,18}\d\b/g)) {
    const n = digitCount(m[0])
    if (n >= 13 && n <= 19 && luhnValid(m[0])) push(m, 'CREDIT_CARD', 'luhn')
  }

  for (const m of text.matchAll(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]){11,30}\b/g)) {
    if (ibanValid(m[0])) push(m, 'IBAN_CODE', 'iban-mod97')
  }

  for (const m of text.matchAll(/\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g)) push(m, 'IP_ADDRESS', 'ipv4')

  const secretRes = [
    /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{10,}\b/g,
    /\bAKIA[0-9A-Z]{16}\b/g,
    /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g,
    /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g,
    /\bAIza[0-9A-Za-z_-]{35}\b/g,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]+?-----END [A-Z ]*PRIVATE KEY-----/g,
  ]
  for (const re of secretRes) for (const m of text.matchAll(re)) push(m, 'SECRET', 'secret-prefix')

  for (const m of text.matchAll(/(?:\+\d{1,3}[ .-]?)?(?:\(\d{1,4}\)[ .-]?)?\d{2,4}(?:[ .-]?\d{2,4}){2,4}/g)) {
    const v = m[0]
    const n = digitCount(v)
    if (n < 8 || n > 15) continue
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) continue
    if (!(v.startsWith('+') || v.startsWith('(') || /[ .\-()]/.test(v))) continue
    push(m, 'PHONE_NUMBER', 'phone')
  }

  const sorted = [...cands].sort(
    (a, b) => (PRIORITY[b.type] ?? 0) - (PRIORITY[a.type] ?? 0) || b.end - b.start - (a.end - a.start),
  )
  const kept: Span[] = []
  for (const c of sorted) {
    if (!kept.some((k) => c.start < k.end && k.start < c.end)) kept.push(c)
  }
  return kept.sort((a, b) => a.start - b.start)
}
