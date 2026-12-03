import type { Finding } from '../core/session'

interface Props {
  findings: Finding[]
  onToggle: (value: string) => void
}

export default function FindingsList({ findings, onToggle }: Props) {
  return (
    <section className="findings" data-testid="findings">
      <h2 data-testid="findings-title">{'Findings (' + findings.length + ')'}</h2>
      <ul className="findings-list">
        {findings.map((f, i) => (
          <li
            key={i + ':' + f.value}
            className="finding-row"
            data-testid="finding-row"
            data-type={f.type}
            data-value={f.value}
            data-source={f.source}
            data-kept={f.kept ? 'true' : 'false'}
          >
            <input
              type="checkbox"
              checked={!f.kept}
              aria-label={'Redact ' + f.value}
              onChange={() => onToggle(f.value)}
            />
            <span className="finding-type">{f.type}</span>
            <span className="finding-value">{f.value}</span>
            <span className="finding-source">
              {f.source === 'model' ? 'model ' + f.score.toFixed(2) : 'validator (' + f.rule + ')'}
            </span>
            {f.kept ? <span className="finding-kept">kept</span> : <span className="chip chip-static">{f.placeholder}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}
