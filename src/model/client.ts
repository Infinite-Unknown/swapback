import type { ModelToken } from '../core/types'

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'failed'

export interface ModelState {
  status: ModelStatus
  progress: number
  error: string | null
}

interface Pending {
  resolve: (t: ModelToken[]) => void
  reject: (e: Error) => void
}

export class ModelClient {
  status: ModelStatus = 'idle'
  progress = 0
  error: string | null = null
  private worker: Worker | null = null
  private listeners = new Set<(s: ModelState) => void>()
  private pending = new Map<number, Pending>()
  private nextId = 1

  get state(): ModelState {
    return { status: this.status, progress: this.progress, error: this.error }
  }

  subscribe(fn: (s: ModelState) => void): () => void {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  private notify() {
    const s = this.state
    for (const fn of [...this.listeners]) fn(s)
  }

  private fail(message: string) {
    this.status = 'failed'
    this.error = message
    this.worker?.terminate()
    this.worker = null
    for (const p of this.pending.values()) p.reject(new Error(message))
    this.pending.clear()
    this.notify()
  }

  load(): void {
    if (this.status === 'loading' || this.status === 'ready') return
    this.status = 'loading'
    this.progress = 0
    this.error = null
    this.notify()
    const worker = new Worker(new URL('./model.worker.ts', import.meta.url), { type: 'module' })
    this.worker = worker
    worker.onmessage = (ev: MessageEvent) => {
      const m = ev.data as {
        type: string
        pct?: number
        message?: string
        id?: number
        tokens?: ModelToken[]
      }
      if (m.type === 'progress') {
        this.progress = m.pct ?? 0
        this.notify()
      } else if (m.type === 'ready') {
        this.status = 'ready'
        this.progress = 100
        this.notify()
      } else if (m.type === 'load-error') {
        this.fail(m.message ?? 'Model failed to load')
      } else if (m.type === 'result' && m.id !== undefined) {
        this.pending.get(m.id)?.resolve(m.tokens ?? [])
        this.pending.delete(m.id)
      } else if (m.type === 'classify-error' && m.id !== undefined) {
        this.pending.get(m.id)?.reject(new Error(m.message ?? 'classify failed'))
        this.pending.delete(m.id)
      }
    }
    worker.onerror = (e: ErrorEvent) => {
      this.fail(e.message || 'Model worker failed')
    }
    worker.postMessage({
      type: 'load',
      wasmBase: new URL(import.meta.env.BASE_URL + 'ort/', window.location.href).href,
    })
  }

  classify(text: string): Promise<ModelToken[]> {
    if (this.status !== 'ready' || !this.worker) return Promise.reject(new Error('model not ready'))
    const id = this.nextId++
    const worker = this.worker
    return new Promise<ModelToken[]>((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      worker.postMessage({ type: 'classify', id, text })
    })
  }

  retry(): void {
    this.worker?.terminate()
    this.worker = null
    for (const p of this.pending.values()) p.reject(new Error('model restarted'))
    this.pending.clear()
    this.status = 'idle'
    this.load()
  }
}

export const modelClient = new ModelClient()
