import { useEffect, useMemo, useRef, useState } from 'react'
import { FileDropzone } from '../components/common/FileDropzone'
import { Alert, BusyProgress } from '../components/common/Alert'
import { ToolTabs } from '../components/common/ToolTabs'
import { useI18n } from '../i18n/useI18n'
import type { TranslationKey } from '../i18n/translations'
import { LIMITS } from '../utils/limits'
import { downloadBlob, formatBytes } from '../utils/format'
import { bytesToBlob } from '../utils/blob'
import { yieldToMain } from '../utils/yield'
import {
  extractPages,
  getPageCount,
  mergePdfs,
  parsePageRanges,
  reorderPdf,
} from '../utils/pdf'

type Mode = 'merge' | 'split' | 'reorder'

interface PdfItem {
  id: string
  file: File
  pageCount?: number
}

function pdfErrorMessage(error: unknown, t: TranslationKey): string {
  const message = error instanceof Error ? error.message : ''
  if (message === 'Empty ranges') return t.errorEmptyRanges
  if (message.startsWith('Invalid range')) return t.errorInvalidRange
  if (message.startsWith('Out of bounds')) return t.errorOutOfBounds
  if (message === 'no pdf') return t.errorEmpty
  return t.errorGeneric
}

function fillCount(template: string, n: number): string {
  return template.replace('{n}', String(n))
}

export function PdfTool() {
  const { t } = useI18n()
  const errorRef = useRef<HTMLDivElement>(null)
  const rangesRef = useRef<HTMLInputElement>(null)
  const busyRef = useRef(false)
  const [mode, setMode] = useState<Mode>('merge')
  const [items, setItems] = useState<PdfItem[]>([])
  const [ranges, setRanges] = useState('1-1')
  const [order, setOrder] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!error) return
    const rangeError =
      error === t.errorEmptyRanges || error === t.errorInvalidRange || error === t.errorOutOfBounds
    if (rangeError) rangesRef.current?.focus()
    else errorRef.current?.focus()
  }, [error, t.errorEmptyRanges, t.errorInvalidRange, t.errorOutOfBounds])

  const onFiles = async (incoming: File[]) => {
    setError(null)
    const accepted: PdfItem[] = []
    for (let i = 0; i < incoming.length; i += 1) {
      if (i > 0) await yieldToMain()
      const file = incoming[i]
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setError(`${t.errorUnsupported}: ${file.name}`)
        continue
      }
      if (file.size > LIMITS.PDF_MAX_BYTES) {
        setError(`${t.errorTooLarge}: ${file.name}`)
        continue
      }
      try {
        const buf = await file.arrayBuffer()
        const pageCount = await getPageCount(buf)
        accepted.push({
          id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
          file,
          pageCount,
        })
      } catch {
        setError(`${t.errorUnsupported}: ${file.name}`)
      }
    }
    setItems((prev) => {
      const next = mode === 'merge' ? [...prev, ...accepted] : accepted.slice(0, 1)
      return next.slice(0, LIMITS.PDF_MAX_FILES)
    })
    if (mode !== 'merge' && accepted[0]?.pageCount) {
      setOrder(Array.from({ length: accepted[0].pageCount }, (_, i) => i))
      setRanges(`1-${accepted[0].pageCount}`)
    }
  }

  const move = (index: number, dir: -1 | 1) => {
    setOrder((prev) => {
      const next = [...prev]
      const j = index + dir
      if (j < 0 || j >= next.length) return prev
      ;[next[index], next[j]] = [next[j], next[index]]
      return next
    })
  }

  const single = items[0]

  const process = async () => {
    if (busyRef.current) return
    setError(null)
    if (items.length === 0) {
      setError(t.errorEmpty)
      return
    }
    busyRef.current = true
    setBusy(true)
    try {
      if (mode === 'merge') {
        const buffers = await Promise.all(items.map((i) => i.file.arrayBuffer()))
        const bytes = await mergePdfs(buffers)
        downloadBlob(bytesToBlob(bytes, 'application/pdf'), 'merged.pdf')
      } else if (mode === 'split') {
        if (!single?.pageCount) throw new Error('no pdf')
        const indexes = parsePageRanges(ranges, single.pageCount)
        const bytes = await extractPages(await single.file.arrayBuffer(), indexes)
        downloadBlob(bytesToBlob(bytes, 'application/pdf'), 'split.pdf')
      } else {
        if (!single) throw new Error('no pdf')
        const bytes = await reorderPdf(await single.file.arrayBuffer(), order)
        downloadBlob(bytesToBlob(bytes, 'application/pdf'), 'reordered.pdf')
      }
    } catch (e) {
      setError(pdfErrorMessage(e, t))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const modeLabel = useMemo(
    () => ({ merge: t.merge, split: t.split, reorder: t.reorder }),
    [t],
  )

  const rangeInvalid =
    error === t.errorEmptyRanges || error === t.errorInvalidRange || error === t.errorOutOfBounds

  return (
    <div>
      <div className="howto">
        <p>{t.tools.pdf.howto}</p>
        <p className="muted">{t.tools.pdf.example}</p>
        <p>
          <strong>{t.limits}:</strong> {t.pdfLimit}
        </p>
      </div>

      <ToolTabs
        label={t.tools.pdf.title}
        activation="manual"
        value={mode}
        tabs={(['merge', 'split', 'reorder'] as Mode[]).map((id) => ({
          id,
          label: modeLabel[id],
        }))}
        onChange={(id) => {
          setMode(id as Mode)
          setItems([])
          setOrder([])
          setError(null)
        }}
      >
        <form
          action="#"
          method="post"
          aria-labelledby="content"
          onSubmit={(e) => {
            e.preventDefault()
            void process()
          }}
        >
          <FileDropzone
            accept="application/pdf,.pdf"
            multiple={mode === 'merge'}
            onFiles={onFiles}
            hint={t.pdfLimit}
          />

          {items.length > 0 ? (
            <ul className="file-list" role="list">
              {items.map((item, idx) => (
                <li key={item.id}>
                  <span>
                    {idx + 1}. {item.file.name} · {formatBytes(item.file.size)}
                    {item.pageCount != null ? ` · ${fillCount(t.pageCount, item.pageCount)}` : ''}
                  </span>
                  <div className="btn-row">
                    {mode === 'merge' ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={idx === 0}
                          onClick={() =>
                            setItems((prev) => {
                              const next = [...prev]
                              ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                              return next
                            })
                          }
                        >
                          {t.moveUp}
                          <span className="visually-hidden"> {item.file.name}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={idx === items.length - 1}
                          onClick={() =>
                            setItems((prev) => {
                              const next = [...prev]
                              ;[next[idx + 1], next[idx]] = [next[idx], next[idx + 1]]
                              return next
                            })
                          }
                        >
                          {t.moveDown}
                          <span className="visually-hidden"> {item.file.name}</span>
                        </button>
                      </>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                    >
                      {t.remove}
                      <span className="visually-hidden"> {item.file.name}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          {mode === 'split' && single ? (
            <div className="field stack-top">
              <label htmlFor="ranges">{t.pageRanges}</label>
              <input
                ref={rangesRef}
                id="ranges"
                name="ranges"
                value={ranges}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={rangeInvalid}
                aria-describedby={rangeInvalid ? 'pdf-error' : undefined}
                onChange={(e) => setRanges(e.target.value)}
              />
            </div>
          ) : null}

          {mode === 'reorder' && order.length > 0 ? (
            <ul className="file-list" role="list">
              {order.map((pageIndex, idx) => (
                <li key={`${pageIndex}-${idx}`}>
                  <span>{fillCount(t.pageN, pageIndex + 1)}</span>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                    >
                      {t.moveUp}
                      <span className="visually-hidden"> {fillCount(t.pageN, pageIndex + 1)}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={idx === order.length - 1}
                      onClick={() => move(idx, 1)}
                    >
                      {t.moveDown}
                      <span className="visually-hidden"> {fillCount(t.pageN, pageIndex + 1)}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="btn-row stack-top">
            <button type="submit" className="btn" aria-disabled={busy}>
              {busy ? t.processing : t.download}
            </button>
            {busy ? <BusyProgress label={t.processing} /> : null}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setItems([])
                setOrder([])
                setError(null)
              }}
            >
              {t.clear}
            </button>
          </div>

          {error ? (
            <Alert ref={errorRef} id="pdf-error" type="error">
              {error}
            </Alert>
          ) : null}
        </form>
      </ToolTabs>
    </div>
  )
}
