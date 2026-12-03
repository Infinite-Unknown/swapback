import type { CSSProperties } from 'react'
import type { Segment } from '../core/session'

export default function SegmentView({ segments }: { segments: Segment[] }) {
  let n = 0
  return (
    <>
      {segments.map((s, i) => {
        if (s.kind === 'text') return s.text
        const idx = n++
        return (
          <span
            key={i}
            className="chip"
            data-testid="chip"
            data-placeholder={s.text}
            data-type={s.type}
            style={{ '--i': Math.min(idx, 15) } as CSSProperties}
          >
            {s.text}
          </span>
        )
      })}
    </>
  )
}
