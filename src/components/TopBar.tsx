import { useAppState } from '../state/AppState'
import type { Route } from '../state/AppState'

const TABS: { id: Route; label: string }[] = [
  { id: 'redact', label: 'Redact' },
  { id: 'restore', label: 'Restore' },
  { id: 'benchmark', label: 'Benchmark' },
  { id: 'how', label: 'How it works' },
]

export default function TopBar() {
  const { route, model, go } = useAppState()
  const status = model.status === 'ready' ? 'ready' : model.status === 'failed' ? 'failed' : 'loading'
  const scale = status === 'ready' ? 1 : status === 'failed' ? 0 : model.progress / 100
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <h1 className="wordmark">
          <svg className="wordmark-mark" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
            <path d="M4 7h10.5l-3-3M16 13H5.5l3 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Swapback
        </h1>
        <nav className="tabs">
          {TABS.map((t) => (
            <a
              key={t.id}
              className="tab"
              data-testid={'tab-' + t.id}
              href={'#/' + t.id}
              onClick={(e) => {
                e.preventDefault()
                go(t.id)
              }}
              aria-current={route === t.id ? 'page' : undefined}
            >
              {t.label}
            </a>
          ))}
        </nav>
        <span className="badge" data-testid="model-badge" data-status={status}>
          {status === 'ready' ? (
            <>
              <span className="badge-dot"></span>
              Runs on this device
            </>
          ) : status === 'failed' ? (
            'Validators only'
          ) : (
            <>
              <span className="badge-dot badge-dot-loading"></span>
              {'Loading model ' + model.progress + '%'}
            </>
          )}
        </span>
      </div>
      <div className="progress" data-testid="model-progress">
        <div className="progress-bar" style={{ transform: `scaleX(${scale})` }}></div>
      </div>
    </header>
  )
}
