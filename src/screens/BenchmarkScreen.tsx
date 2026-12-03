import { useMemo, useState } from 'react'
import { useAppState } from '../state/AppState'
import { modelClient } from '../model/client'
import { SAMPLES, parseMarkup } from '../bench/dataset'
import { runBenchmark } from '../bench/run'
import type { BenchResult } from '../bench/run'
import type { PRF } from '../bench/metrics'
import { Banner } from '../components/Banner'

const fmt = (p: PRF | null) =>
  p === null ? 'not available' : p.precision.toFixed(2) + ' / ' + p.recall.toFixed(2) + ' / ' + p.f1.toFixed(2)

export default function BenchmarkScreen() {
  const { model } = useAppState()
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [result, setResult] = useState<BenchResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const labelCount = useMemo(() => SAMPLES.reduce((n, s) => n + parseMarkup(s).spans.length, 0), [])

  async function onRun() {
    setRunning(true)
    setError(null)
    setProgress({ done: 0, total: SAMPLES.length })
    try {
      const classify = model.status === 'ready' ? (t: string) => modelClient.classify(t) : null
      setResult(await runBenchmark(SAMPLES, classify, (done, total) => setProgress({ done, total })))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRunning(false)
    }
  }

  const speed = result
    ? result.speed.combined !== null
      ? { value: result.speed.combined, label: 'combined' }
      : { value: result.speed.validators, label: 'validators' }
    : null

  return (
    <>
      <div className="section-head">
        <h2 className="section-title">Benchmark</h2>
        <button className="btn btn-primary" data-testid="btn-run-benchmark" disabled={running} onClick={onRun}>
          {running ? 'Running...' : 'Run benchmark'}
        </button>
      </div>
      <p className="caption" data-testid="bench-caption">
        {'Synthetic test set written for this project: ' +
          SAMPLES.length +
          ' samples, ' +
          labelCount +
          ' labelled items. Runs in your browser.'}
      </p>
      {progress && (
        <p className="small" data-testid="bench-progress">
          {'Sample ' + progress.done + ' of ' + progress.total}
        </p>
      )}
      {error && <p className="input-error">{error}</p>}
      {result && result.speed.model === null && (
        <Banner kind="warning">Model unavailable - only validators were scored.</Banner>
      )}
      {!result && !running && (
        <p className="empty" data-testid="bench-empty">
          {'Press Run benchmark to score all three modes on ' + SAMPLES.length + ' samples.'}
        </p>
      )}
      <table className="bench-table" data-testid="bench-table">
        <thead>
          <tr>
            <th>Type</th>
            <th>Model P / R / F1</th>
            <th>Validators P / R / F1</th>
            <th>Combined P / R / F1</th>
          </tr>
        </thead>
        <tbody>
          {result &&
            result.rows.map((row) => {
              const f = [row.model?.f1 ?? -1, row.validators.f1, row.combined?.f1 ?? -1]
              const best = f.indexOf(Math.max(...f))
              return (
                <tr key={row.type} data-type={row.type}>
                  <td>{row.type}</td>
                  <td data-mode="model" className={best === 0 ? 'best' : undefined}>
                    {fmt(row.model)}
                  </td>
                  <td data-mode="validators" className={best === 1 ? 'best' : undefined}>
                    {fmt(row.validators)}
                  </td>
                  <td data-mode="combined" className={best === 2 ? 'best' : undefined}>
                    {fmt(row.combined)}
                  </td>
                </tr>
              )
            })}
        </tbody>
      </table>
      {speed && (
        <p className="bench-speed" data-testid="bench-speed">
          {'Speed: ' + speed.value.toFixed(2) + ' ms per 1,000 characters (' + speed.label + '), measured on this device.'}
        </p>
      )}
    </>
  )
}
