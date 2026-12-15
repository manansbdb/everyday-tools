import { useEffect, useId, useRef, useState } from 'react'
import { FileDropzone } from '../components/common/FileDropzone'
import { Alert, BusyProgress } from '../components/common/Alert'
import { useI18n } from '../i18n/useI18n'
import { ACCEPTED_IMAGE_TYPES, LIMITS } from '../utils/limits'
import { downloadBlob, formatBytes, stemAndExt } from '../utils/format'
import { yieldToMain } from '../utils/yield'

interface ResultRow {
  name: string
  originalSize: number
  resultSize: number
  blob: Blob
  outName: string
}

interface CompressOptions {
  maxSizeMB: number
  initialQuality: number
  useWebWorker: boolean
  fileType: string
  maxWidthOrHeight?: number
}

export function ImageCompressTool() {
  const { t } = useI18n()
  const captionId = useId()
  const errorRef = useRef<HTMLDivElement>(null)
  const busyRef = useRef(false)
  const [files, setFiles] = useState<File[]>([])
  const [quality, setQuality] = useState(0.7)
  const [maxWidth, setMaxWidth] = useState('')
  const [maxHeight, setMaxHeight] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<ResultRow[]>([])

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  const onFiles = (incoming: File[]) => {
    setError(null)
    const next: File[] = []
    for (const f of incoming) {
      if (!ACCEPTED_IMAGE_TYPES.includes(f.type as (typeof ACCEPTED_IMAGE_TYPES)[number]) && !f.type.startsWith('image/')) {
        setError(`${t.errorUnsupported}: ${f.name}`)
        continue
      }
      if (f.size > LIMITS.IMAGE_MAX_BYTES) {
        setError(`${t.errorTooLarge}: ${f.name} (${formatBytes(f.size)})`)
        continue
      }
      next.push(f)
    }
    setFiles((prev) => [...prev, ...next].slice(0, LIMITS.IMAGE_MAX_FILES))
  }

  const process = async () => {
    if (busyRef.current) return
    if (files.length === 0) {
      setError(t.errorEmpty)
      return
    }
    busyRef.current = true
    setBusy(true)
    setError(null)
    const rows: ResultRow[] = []
    try {
      const imageCompression = (await import('browser-image-compression')).default
      for (let i = 0; i < files.length; i += 1) {
        if (i > 0) await yieldToMain()
        const file = files[i]
        const options: CompressOptions = {
          maxSizeMB: Math.max(0.1, (file.size / (1024 * 1024)) * quality),
          initialQuality: quality,
          useWebWorker: true,
          fileType: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        }
        const w = Number(maxWidth)
        const h = Number(maxHeight)
        if (Number.isFinite(w) && w > 0) options.maxWidthOrHeight = w
        if (Number.isFinite(h) && h > 0) {
          options.maxWidthOrHeight = options.maxWidthOrHeight
            ? Math.min(options.maxWidthOrHeight, h)
            : h
        }
        const compressed = await imageCompression(file, options)
        const { stem, ext } = stemAndExt(file.name)
        const outExt = compressed.type === 'image/png' ? '.png' : compressed.type === 'image/webp' ? '.webp' : '.jpg'
        const outName = `${stem}-compressed${outExt || ext || '.jpg'}`
        rows.push({
          name: file.name,
          originalSize: file.size,
          resultSize: compressed.size,
          blob: compressed,
          outName,
        })
      }
      setResults(rows)
    } catch {
      setError(t.errorGeneric)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return (
    <form
      action="#"
      method="post"
      aria-labelledby="content"
      onSubmit={(e) => {
        e.preventDefault()
        void process()
      }}
    >
      <div className="howto">
        <p>{t.tools.imageCompress.howto}</p>
        <p className="muted">{t.tools.imageCompress.example}</p>
        <p>
          <strong>{t.limits}:</strong> {t.imageLimit}
        </p>
      </div>

      <FileDropzone
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        onFiles={onFiles}
        hint={t.imageLimit}
      />

      {files.length > 0 ? (
        <ul className="file-list" role="list">
          {files.map((f) => (
            <li key={`${f.name}-${f.size}-${f.lastModified}`}>
              <span>
                {f.name} · {formatBytes(f.size)}
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setFiles((prev) => prev.filter((x) => x !== f))}
              >
                {t.remove}
                <span className="visually-hidden"> {f.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="grid-2 stack-top">
        <div className="field">
          <label htmlFor="quality">
            {t.quality}: {quality.toFixed(2)}
          </label>
          <input
            id="quality"
            name="quality"
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={quality}
            aria-valuetext={quality.toFixed(2)}
            onChange={(e) => setQuality(Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label htmlFor="maxW">
            {t.maxWidth} ({t.optional})
          </label>
          <input
            id="maxW"
            name="maxWidth"
            type="number"
            min={1}
            inputMode="numeric"
            placeholder="1920"
            value={maxWidth}
            onChange={(e) => setMaxWidth(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="maxH">
            {t.maxHeight} ({t.optional})
          </label>
          <input
            id="maxH"
            name="maxHeight"
            type="number"
            min={1}
            inputMode="numeric"
            placeholder="1080"
            value={maxHeight}
            onChange={(e) => setMaxHeight(e.target.value)}
          />
        </div>
      </div>

      <div className="btn-row">
        <button type="submit" className="btn" aria-disabled={busy}>
          {busy ? t.processing : t.process}
        </button>
        {busy ? <BusyProgress label={t.processing} /> : null}
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setFiles([])
            setResults([])
            setError(null)
          }}
        >
          {t.clear}
        </button>
      </div>

      {error ? (
        <Alert ref={errorRef} type="error">
          {error}
        </Alert>
      ) : null}

      {results.length > 0 ? (
        <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby={captionId}>
          <table className="results-table">
            <caption id={captionId}>{t.result}</caption>
            <thead>
              <tr>
                <th scope="col">{t.original}</th>
                <th scope="col">{t.result}</th>
                <th scope="col">{t.savings}</th>
                <th scope="col">
                  <span className="visually-hidden">{t.download}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => {
                const saved = r.originalSize - r.resultSize
                const pct = r.originalSize ? Math.round((saved / r.originalSize) * 100) : 0
                return (
                  <tr key={r.outName}>
                    <td>
                      {r.name}
                      <br />
                      <span className="muted">{formatBytes(r.originalSize)}</span>
                    </td>
                    <td>
                      {r.outName}
                      <br />
                      <span className="muted">{formatBytes(r.resultSize)}</span>
                    </td>
                    <td>
                      {formatBytes(Math.max(0, saved))} ({pct}%)
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => downloadBlob(r.blob, r.outName)}
                      >
                        {t.download}
                        <span className="visually-hidden"> {r.outName}</span>
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted stack-top">{t.noResultsYet}</p>
      )}
    </form>
  )
}
