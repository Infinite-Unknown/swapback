import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { useAppState } from '../state/AppState'
import { restoreText } from '../core/restore'
import type { RestoreResult } from '../core/restore'
import { SAMPLE_REPLY, SAMPLE_REPLY_NOTE } from '../samples'
import Toast from '../components/Toast'
import { Banner } from '../components/Banner'

export default function RestoreScreen() {
  const { reply, setReply, session, go } = useAppState()
  const [result, setResult] = useState<RestoreResult | null>(null)
  const [noteVisible, setNoteVisible] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (toast === null) return
    const t = setTimeout(() => setToast(null), 1600)
    return () => clearTimeout(t)
  }, [toast])

  const mappingCount = Object.keys(session.mapping).length

  async function onCopy() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.text)
      setToast('Copied')
    } catch {
      setToast('Copy failed')
    }
  }

  let n = 0
  return (
    <>
      {result && result.restored === 0 && result.unknown.length === 0 && (
        <Banner kind="warning">No placeholders found in this text.</Banner>
      )}
      <div className="panes">
        <div className="pane">
          <div className="pane-header">
            <h2>Paste the reply</h2>
            <button
              className="btn btn-secondary"
              data-testid="btn-load-sample-reply"
              onClick={() => {
                setReply(SAMPLE_REPLY)
                setNoteVisible(true)
              }}
            >
              Load sample reply
            </button>
          </div>
          <div className="pane-body">
            <textarea
              className="text-input"
              data-testid="reply-text"
              value={reply}
              onChange={(e) => setReply(e.target.value)}
            ></textarea>
            {noteVisible && (
              <p className="note" data-testid="sample-reply-note">
                {SAMPLE_REPLY_NOTE}
              </p>
            )}
          </div>
          <div className="pane-footer">
            <button
              className="btn btn-primary"
              data-testid="btn-restore"
              disabled={mappingCount === 0 || reply.trim() === ''}
              onClick={() => setResult(restoreText(reply, session.mapping))}
            >
              Restore
            </button>
            <button
              className="btn btn-secondary"
              data-testid="btn-clear-reply"
              onClick={() => {
                setReply('')
                setResult(null)
                setNoteVisible(false)
              }}
            >
              Clear
            </button>
            <span data-testid="mapping-count">{'Mapping: ' + mappingCount + ' items'}</span>
          </div>
        </div>
        <div className="pane">
          <div className="pane-header">
            <h2>Restored</h2>
            <button className="btn btn-secondary" data-testid="btn-copy-restored" onClick={onCopy}>
              Copy restored
            </button>
          </div>
          <div className="pane-body">
            <div className="text-output" data-testid="restored-output">
              {!result &&
                (mappingCount === 0 ? (
                  <>
                    <p className="empty">Redact something first. The mapping lives in this tab only.</p>
                    <button className="btn btn-primary" data-testid="btn-go-redact" onClick={() => go('redact')}>
                      Go to Redact
                    </button>
                  </>
                ) : (
                  <p className="empty">Paste the reply here and press Restore.</p>
                ))}
              {result &&
                result.segments.map((s, i) => {
                  if (s.kind === 'text') return s.text
                  if (s.kind === 'restored') {
                    const idx = n++
                    return (
                      <mark
                        key={i}
                        className="restored"
                        data-testid="restored"
                        data-placeholder={s.placeholder}
                        style={{ '--i': Math.min(idx, 15) } as CSSProperties}
                      >
                        {s.text}
                      </mark>
                    )
                  }
                  return (
                    <span key={i} className="chip chip-unknown" data-testid="unknown" title="Not in this session's mapping">
                      {s.text}
                    </span>
                  )
                })}
            </div>
          </div>
          <div className="pane-footer">
            <span data-testid="restore-summary">
              {result ? result.restored + ' restored, ' + result.unknown.length + ' unknown' : '0 restored, 0 unknown'}
            </span>
          </div>
        </div>
      </div>
      <Toast message={toast} />
    </>
  )
}
