export function chunkText(text: string, maxChars = 800): { text: string; offset: number }[] {
  const out: { text: string; offset: number }[] = []
  let pos = 0
  while (pos < text.length) {
    if (text.length - pos <= maxChars) {
      out.push({ text: text.slice(pos), offset: pos })
      break
    }
    const window = text.slice(pos, pos + maxChars)
    let cut: number
    const nl = window.lastIndexOf('\n')
    const d = window.lastIndexOf('. ')
    let ws = -1
    for (let i = window.length - 1; i >= 0; i--) {
      if (/\s/.test(window[i])) {
        ws = i
        break
      }
    }
    if (nl > maxChars * 0.5) cut = nl + 1
    else if (d > maxChars * 0.5) cut = d + 2
    else if (ws > 0) cut = ws + 1
    else cut = maxChars
    out.push({ text: text.slice(pos, pos + cut), offset: pos })
    pos += cut
  }
  return out
}
