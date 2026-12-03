import type { ReactNode } from 'react'

export function Banner({
  kind,
  children,
  action,
}: {
  kind: 'warning' | 'danger'
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className={'banner banner-' + kind} data-testid="banner" data-kind={kind} role={kind === 'danger' ? 'alert' : 'status'}>
      <span className="banner-text">{children}</span>
      {action}
    </div>
  )
}
