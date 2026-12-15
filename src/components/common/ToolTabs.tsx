import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

interface TabItem {
  id: string
  label: string
}

interface Props {
  label: string
  tabs: TabItem[]
  value: string
  onChange: (id: string) => void
  /** manual: arrow keys move focus only. Use when selecting a tab has side effects. */
  activation?: 'auto' | 'manual'
  children: ReactNode
}

function focusGroupSupported(): boolean {
  return typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'focusGroup')
}

export function ToolTabs({ label, tabs, value, onChange, activation = 'auto', children }: Props) {
  const reactId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const mounted = useRef(false)
  const native = focusGroupSupported()
  const [tabStop, setTabStop] = useState(value)
  const [trackedValue, setTrackedValue] = useState(value)
  if (value !== trackedValue) {
    setTrackedValue(value)
    setTabStop(value)
  }
  const selected = tabs.find((tab) => tab.id === value) ?? tabs[0]
  const selectedDomId = `${reactId}-${selected.id}`

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    const current = listRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')
    current?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      container: 'nearest',
    } as ScrollIntoViewOptions)
  }, [value])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (native) return
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [],
    )
    const index = buttons.findIndex((button) => button === document.activeElement)
    if (index < 0) return
    event.preventDefault()
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % buttons.length
    if (event.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = buttons.length - 1
    const target = buttons[next]
    const id = target.dataset.tabId
    if (id) setTabStop(id)
    target.focus()
    if (activation === 'auto' && id) onChange(id)
  }

  return (
    <>
      <div
        ref={listRef}
        className="tabs"
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        {...({ focusgroup: 'tablist nomemory' } as HTMLAttributes<HTMLDivElement>)}
      >
        {tabs.map((tab) => {
          const isSelected = tab.id === value
          return (
            <button
              key={tab.id}
              type="button"
              id={`${reactId}-${tab.id}`}
              role="tab"
              data-tab-id={tab.id}
              aria-selected={isSelected}
              tabIndex={native ? undefined : tab.id === tabStop ? 0 : -1}
              {...(isSelected
                ? ({ focusgroupstart: '' } as ButtonHTMLAttributes<HTMLButtonElement>)
                : {})}
              onClick={() => onChange(tab.id)}
              onFocus={() => {
                if (native && activation === 'auto') onChange(tab.id)
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      <div role="tabpanel" aria-labelledby={selectedDomId}>
        {children}
      </div>
    </>
  )
}
