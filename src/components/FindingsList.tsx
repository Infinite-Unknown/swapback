import type { Finding } from '../core/session'

interface Props {
  findings: Finding[]
  onToggle: (value: string) => void
}

interface Group {
  first: Finding
  count: number
  sources: Set<string>
}

const sourceLabel = (f: Finding) => (f.source === 'model' ? 'model ' + f.score.toFixed(2) : 'validator (' + f.rule + ')')

/** One row per distinct value; the count says how many places in the text it was found. */
function group(findings: Finding[]): Group[] {
  const byKey = new Map<string, Group>()
  for (const f of findings) {
    const key = f.type + '\u0000' + f.value
    const g = byKey.get(key)
    if (g) {
      g.count += 1
      g.sources.add(f.source)
    } else byKey.set(key, { first: f, count: 1, sources: new Set([f.source]) })
  }
  return [...byKey.values()]
}

export default function FindingsList({ findings, onToggle }: Props) {
  const groups = group(findings)
  return (
    <section className="findings" data-testid="findings">
      <div className="findings-head">
        <h2 data-testid="findings-title">{'Findings (' + groups.length + ')'}</h2>
        {findings.length > 0 && (
          <span className="findings-meta" data-testid="findings-places">
            {findings.length + ' places in the text. Untick a value to keep it as it is.'}
          </span>
        )}
      </div>
      {groups.length === 0 ? (
        <p className="findings-empty">Each name, address, number and key found shows up here, with what found it.</p>
      ) : (
        <ul className="findings-list">
          {groups.map(({ first: f, count, sources }) => (
            <li
              key={f.type + ':' + f.value}
              className="finding-row"
              data-testid="finding-row"
              data-type={f.type}
              data-value={f.value}
              data-source={f.source}
              data-count={count}
              data-kept={f.kept ? 'true' : 'false'}
            >
              <input
                type="checkbox"
                checked={!f.kept}
                aria-label={'Redact ' + f.value}
                onChange={() => onToggle(f.value)}
              />
              <span className="finding-type">{f.type}</span>
              <span className="finding-value">
                <span className="finding-value-text">{f.value}</span>
                {count > 1 && <span className="finding-count">{'×' + count}</span>}
                {f.linkedTo && !f.kept && (
                  <span className="finding-link" data-testid="finding-link">
                    {'same person as ' + f.linkedTo}
                  </span>
                )}
              </span>
              <span className="finding-source">
                {sourceLabel(f)}
                {sources.size > 1 ? (f.source === 'model' ? ' + validator' : ' + model') : ''}
              </span>
              {f.kept ? <span className="finding-kept">kept</span> : <span className="chip chip-static">{f.placeholder}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
