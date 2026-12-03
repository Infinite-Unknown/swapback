import { loadClassifier } from './classifier'
import type { Classify } from '../core/detect'

let classify: Classify | null = null

const post = (msg: unknown) => (self as unknown as { postMessage: (m: unknown) => void }).postMessage(msg)
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e))

self.onmessage = async (ev: MessageEvent) => {
  const msg = ev.data as { type: string; wasmBase?: string; id?: number; text?: string }
  if (msg.type === 'load') {
    try {
      classify = await loadClassifier((pct) => post({ type: 'progress', pct }), { wasmBase: msg.wasmBase })
      post({ type: 'ready' })
    } catch (e) {
      post({ type: 'load-error', message: messageOf(e) })
    }
  } else if (msg.type === 'classify') {
    try {
      if (!classify) throw new Error('model not ready')
      const tokens = await classify(msg.text ?? '')
      post({ type: 'result', id: msg.id, tokens })
    } catch (e) {
      post({ type: 'classify-error', id: msg.id, message: messageOf(e) })
    }
  }
}
