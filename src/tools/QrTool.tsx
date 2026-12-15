import { useEffect, useRef, useState } from 'react'
import { Alert, BusyProgress } from '../components/common/Alert'
import { useI18n } from '../i18n/useI18n'
import { downloadBlob } from '../utils/format'
import { generateQrDataUrl, generateQrSvg } from './qr'

export function QrTool() {
  const { t } = useI18n()
  const errorRef = useRef<HTMLDivElement>(null)
  const busyRef = useRef(false)
  const [text, setText] = useState('https://example.com')
  const [pngUrl, setPngUrl] = useState<string | null>(null)
  const [svg, setSvg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  const generate = async () => {
    if (busyRef.current) return
    if (!text.trim()) {
      setError(t.errorEmpty)
      return
    }
    busyRef.current = true
    setBusy(true)
    setError(null)
    try {
      const [dataUrl, svgStr] = await Promise.all([
        generateQrDataUrl(text.trim()),
        generateQrSvg(text.trim()),
      ])
      setPngUrl(dataUrl)
      setSvg(svgStr)
    } catch {
      setError(t.errorGeneric)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const downloadPng = () => {
    if (!pngUrl) return
    const bin = atob(pngUrl.split(',')[1] ?? '')
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i)
    downloadBlob(new Blob([bytes], { type: 'image/png' }), 'qrcode.png')
  }

  const downloadSvg = () => {
    if (!svg) return
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'qrcode.svg')
  }

  return (
    <form
      action="#"
      method="post"
      aria-labelledby="content"
      onSubmit={(e) => {
        e.preventDefault()
        void generate()
      }}
    >
      <div className="howto">
        <p>{t.tools.qr.howto}</p>
        <p className="muted">{t.tools.qr.example}</p>
      </div>

      <div className="field">
        <label htmlFor="qrtext">{t.textOrUrl}</label>
        <textarea
          id="qrtext"
          name="qrtext"
          value={text}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <div className="btn-row">
        <button type="submit" className="btn" aria-disabled={busy}>
          {busy ? t.processing : t.generate}
        </button>
        {busy ? <BusyProgress label={t.processing} /> : null}
        <button type="button" className="btn btn-secondary" disabled={!pngUrl} onClick={downloadPng}>
          {t.downloadPng}
        </button>
        <button type="button" className="btn btn-secondary" disabled={!svg} onClick={downloadSvg}>
          {t.downloadSvg}
        </button>
      </div>

      {error ? (
        <Alert ref={errorRef} type="error">
          {error}
        </Alert>
      ) : null}

      {pngUrl ? (
        <div className="qr-preview stack-top">
          <img src={pngUrl} alt={t.qrAlt} width={240} height={240} />
        </div>
      ) : (
        <p className="muted">{t.noResultsYet}</p>
      )}
    </form>
  )
}
