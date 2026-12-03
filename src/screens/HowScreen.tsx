import { useAppState } from '../state/AppState'
import { SAMPLE_TEXT } from '../samples'

const STEPS: [string, string][] = [
  [
    'Detect (model + validators)',
    'An open model finds names, places and organisations. Validators with checksums find emails, phones, cards, IBANs, IP addresses and keys.',
  ],
  [
    'Merge overlaps',
    'Checksummed matches win. Overlapping model guesses keep the most confident one. Repeats of a found value are caught too.',
  ],
  [
    'Swap in placeholders',
    'Each value gets a typed placeholder such as [PERSON_1]. The same value always gets the same one, and a lone first or last name shares the placeholder of the one full name it belongs to.',
  ],
  [
    'Swap back',
    'Paste the reply and the placeholders turn back into the real values, even when the assistant rewrote them.',
  ],
]

export default function HowScreen() {
  const { setInput, go } = useAppState()
  return (
    <>
      <h2 className="section-title">How it works</h2>
      <ol className="pipeline">
        {STEPS.map(([title, body]) => (
          <li key={title} className="pipeline-step" data-testid="pipeline-step">
            <h3>{title}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ol>
      <button
        className="btn btn-primary"
        data-testid="btn-try-sample"
        onClick={() => {
          setInput(SAMPLE_TEXT)
          go('redact')
        }}
      >
        Try the sample
      </button>
      <p className="credit" data-testid="credit">
        Names, places and organisations are found by the open model onnx-community/bert-small-pii-detection-ONNX
        (Apache-2.0), run in your browser with Transformers.js and ONNX Runtime Web. The model is downloaded once from
        huggingface.co and cached by your browser. Your text never leaves this page.
      </p>
    </>
  )
}
