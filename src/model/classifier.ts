import { pipeline, env } from '@huggingface/transformers'
import type { ModelToken } from '../core/types'
import type { Classify } from '../core/detect'

export const MODEL_ID = 'onnx-community/bert-small-pii-detection-ONNX'

export async function loadClassifier(
  onProgress?: (pct: number) => void,
  opts: { wasmBase?: string } = {},
): Promise<Classify> {
  env.allowLocalModels = false
  if (opts.wasmBase && env.backends.onnx.wasm) {
    env.backends.onnx.wasm.wasmPaths = opts.wasmBase
  }
  const files = new Map<string, { loaded: number; total: number }>()
  const progress_callback = (e: { status?: string; file?: string; loaded?: number; total?: number }) => {
    if (e.status === 'progress' && e.total && e.file) {
      files.set(e.file, { loaded: e.loaded ?? 0, total: e.total })
      let loaded = 0
      let total = 0
      for (const f of files.values()) {
        loaded += f.loaded
        total += f.total
      }
      if (total > 0) onProgress?.(Math.min(100, Math.round((loaded / total) * 100)))
    }
  }
  const pipe = await pipeline('token-classification', MODEL_ID, { dtype: 'q8', progress_callback })
  onProgress?.(100)
  return async (text: string): Promise<ModelToken[]> => {
    const out = (await pipe(text, { ignore_labels: [] })) as unknown as {
      entity: string
      score: number
      index: number
      word: string
    }[]
    return out.map((t) => ({ entity: t.entity, score: t.score, index: t.index, word: t.word }))
  }
}
