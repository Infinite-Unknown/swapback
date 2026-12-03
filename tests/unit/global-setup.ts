// Downloads the open model into the local cache once, before the test files start.
// Without this, two test files that load the model on a cold cache write the same
// file at the same time and one of them reads a half-written model.
import { loadClassifier } from '../../src/model/classifier'

export default async function setup(): Promise<void> {
  try {
    await loadClassifier()
  } catch (err) {
    // Offline or blocked: the model tests will report the real error themselves.
    console.warn('model warm-up failed: ' + (err instanceof Error ? err.message : String(err)))
  }
}
