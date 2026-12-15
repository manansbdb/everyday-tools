import { useEffect, useRef, type ButtonHTMLAttributes } from 'react'

let lastMessage = ''

type CommandLike = Event & { command?: string; source?: Element }

function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement
  const field = Object.assign(document.createElement('textarea'), { value: text })
  field.setAttribute('readonly', '')
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0'
  document.body.append(field)
  field.select()
  try {
    return document.execCommand('copy')
  } finally {
    field.remove()
    if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true })
  }
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable')
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return legacyCopy(text)
  }
}

function textFromTarget(target: HTMLElement): string {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    return target.value
  }
  return target.innerText.trim()
}

interface Props {
  targetId: string
  label: string
  copiedLabel: string
  failedLabel: string
}

export function CopyButton({ targetId, label, copiedLabel, failedLabel }: Props) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const tipRef = useRef<HTMLSpanElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const labels = useRef({ copiedLabel, failedLabel, targetId })

  useEffect(() => {
    labels.current = { copiedLabel, failedLabel, targetId }
  }, [copiedLabel, failedLabel, targetId])

  const report = (ok: boolean) => {
    const tip = tipRef.current
    const button = buttonRef.current
    if (!tip || !button) return
    if (timer.current) clearTimeout(timer.current)
    button.removeAttribute('data-copied')
    button.removeAttribute('data-failed')
    let message = ok ? labels.current.copiedLabel : labels.current.failedLabel
    if (message === lastMessage) message += '\u00A0'
    lastMessage = message
    tip.textContent = ''
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '')
    requestAnimationFrame(() => {
      tip.textContent = message
    })
    timer.current = setTimeout(() => {
      button.removeAttribute('data-copied')
      button.removeAttribute('data-failed')
      tip.textContent = ''
    }, 2000)
  }

  const copyFromTarget = async () => {
    const target = document.getElementById(labels.current.targetId)
    if (!(target instanceof HTMLElement)) return
    const text = textFromTarget(target)
    if (!text) return
    report(await writeClipboard(text))
  }

  useEffect(() => {
    const button = buttonRef.current
    if (!button) return
    button.setAttribute('command', '--copy')
    button.setAttribute('commandfor', targetId)
  }, [targetId])

  useEffect(() => {
    const button = buttonRef.current
    if (!button) return
    const commandEvents = 'CommandEvent' in window
    if (!commandEvents) return
    const onCommand = (event: Event) => {
      const cmd = event as CommandLike
      if (cmd.source !== button) return
      if (!cmd.command?.startsWith('--copy')) return
      void copyFromTarget()
    }
    document.addEventListener('command', onCommand, true)
    return () => document.removeEventListener('command', onCommand, true)
  }, [])

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  const commandEvents = typeof window !== 'undefined' && 'CommandEvent' in window

  return (
    <span className="copy-control">
      <button
        ref={buttonRef}
        type="button"
        className="btn btn-secondary"
        {...({ command: '--copy', commandfor: targetId } as ButtonHTMLAttributes<HTMLButtonElement>)}
        onClick={commandEvents ? undefined : () => void copyFromTarget()}
      >
        {label}
      </button>
      <span ref={tipRef} className="copy-tip" role="status" />
    </span>
  )
}
