import { useState, useEffect } from 'react'
import { useAppState } from '../state/AppState'
import { detect } from '../core/detect'
import { modelClient } from '../model/client'
import { SAMPLE_TEXT } from '../samples'
import SegmentView from '../components/SegmentView'
import FindingsList from '../components/FindingsList'
import Toast from '../components/Toast'
import { Banner } from '../components/Banner'

export default function RedactScreen() {
  const { model, session, input, setInput, redaction, setRedaction, kept, setKept } = useAppState()
  const [running, setRunning] = useState(false)
  const [ranWithoutModel, setRanWithoutModel] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (toast === null) return
    const t = setTimeout(() => setToast(null), 1600)
    return () => clearTimeout(t)
  }, [toast])

  const tooLong = input.length > 50000
  const count = redaction ? redaction.result.findings.filter((f) => !f.kept).length : 0

  async function onRedact() {
    setRunning(true)
    setRanWithoutModel(model.status === 'idle' || model.status === 'loading')
    try {
      const classify = model.status === 'ready' ? (t: string) => modelClient.classify(t) : null
      const r = await detect(input, classify)
      const next = new Set<string>()
      const result = session.redact(input, r.spans, next)
      setKept(next)
      setRedaction({ text: input, spans: r.spans, result, modelUsed: r.modelUsed, ms: r.ms })
    } finally {
      setRunning(false)
    }
  }

  function onToggle(value: string) {
    if (!redaction) return
    const next = new Set(kept)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    setKept(next)
    const result = session.redact(redaction.text, redaction.spans, next)
    setRedaction({ ...redaction, result })
  }

  async function onCopy() {
    if (!redaction) return
    try {
      await navigator.clipboard.writeText(redaction.result.output)
      setToast('Copied')
    } catch {
      setToast('Copy failed')
    }
  }

  return (
    <>
      {model.status === 'failed' && (
        <Banner
          kind="warning"
          action={
            <button className="btn btn-secondary" data-testid="btn-retry" onClick={() => modelClient.retry()}>
              Retry
            </button>
          }
        >
          Model unavailable - using validators only. Names and addresses will not be found.
        </Banner>
      )}
      {ranWithoutModel && model.status !== 'failed' && (
        <Banner kind="warning">
          Model still loading - this run used validators only. Press Redact again when the badge says Runs on this device.
        </Banner>
      )}
      <div className="panes">
        <div className="pane">
          <div className="pane-header">
            <h2>Your text</h2>
            <button className="btn btn-secondary" data-testid="btn-load-sample" onClick={() => setInput(SAMPLE_TEXT)}>
              Load sample
            </button>
          </div>
          <div className="pane-body">
            <textarea
              className="text-input"
              data-testid="input-text"
              placeholder="Paste an email, a log or a contract. Nothing leaves this page."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            ></textarea>
            {tooLong && (
              <p className="input-error" data-testid="input-error">
                Text is over 50,000 characters. Split it and redact in parts.
              </p>
            )}
          </div>
          <div className="pane-footer">
            <button
              className="btn btn-primary"
              data-testid="btn-redact"
              disabled={running || input.trim() === '' || tooLong}
              onClick={onRedact}
            >
              {running ? 'Redacting...' : 'Redact'}
            </button>
            <button
              className="btn btn-secondary"
              data-testid="btn-clear"
              onClick={() => {
                setInput('')
                setRedaction(null)
                setKept(new Set())
              }}
            >
              Clear
            </button>
            <span className="char-count" data-testid="char-count">
              {input.length.toLocaleString('en-US') + ' chars'}
            </span>
          </div>
        </div>
        <div className={'pane pane-output' + (redaction && !running ? ' is-done' : '')}>
          <div className="pane-header">
            <h2 className="pane-title-safe">
              <svg className="icon-shield" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M8 1.5 2.75 3.5v4.1c0 3.2 2.2 5.6 5.25 6.9 3.05-1.3 5.25-3.7 5.25-6.9V3.5L8 1.5Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="m5.6 8 1.7 1.7 3.2-3.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Safe to send
            </h2>
            <button className="btn btn-secondary" data-testid="btn-copy-redacted" onClick={onCopy}>
              Copy redacted
            </button>
          </div>
          <div className="pane-body">
            <div className="text-output" data-testid="output">
              {running ? (
                <>
                  <div className="skeleton" aria-hidden="true"></div>
                  <div className="skeleton" aria-hidden="true"></div>
                  <div className="skeleton" aria-hidden="true"></div>
                </>
              ) : redaction ? (
                <SegmentView segments={redaction.result.segments} />
              ) : (
                <div className="empty-output">
                  <p className="empty">Redacted text appears here.</p>
                  <p className="empty-example" aria-hidden="true">
                    <span className="empty-real">Priya Raman</span>
                    <svg className="empty-arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                      <path d="M3 8h9.5M9 4.5 12.5 8 9 11.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="chip chip-static">[PERSON_1]</span>
                  </p>
                  <p className="empty-hint">
                    Names, emails, cards, IBANs, phone numbers, IP addresses and keys become placeholders. Press Load
                    sample to try it.
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="pane-footer">
            <span data-testid="replaced-count" className={count > 0 ? 'replaced-count has-count' : 'replaced-count'}>
              {count} items replaced
            </span>
            {redaction && !running && (
              <span className="run-meta" data-testid="run-meta">
                {(redaction.modelUsed ? 'model + validators' : 'validators only') + ' \u00b7 ' + Math.round(redaction.ms) + ' ms'}
              </span>
            )}
          </div>
        </div>
      </div>
      <FindingsList findings={redaction ? redaction.result.findings : []} onToggle={onToggle} />
      <Toast message={toast} />
    </>
  )
}
