import { forwardRef, type ReactNode } from 'react'

export const Alert = forwardRef<
  HTMLDivElement,
  {
    type?: 'info' | 'error' | 'ok'
    polite?: boolean
    id?: string
    children: ReactNode
  }
>(function Alert({ type = 'info', polite = false, id, children }, ref) {
  const role = type === 'error' && !polite ? 'alert' : 'status'
  return (
    <div ref={ref} id={id} role={role} tabIndex={-1} className={`alert alert-${type}`}>
      {children}
    </div>
  )
})

export function BusyProgress({ label }: { label: string }) {
  return <progress className="busy-progress" aria-label={label} />
}
