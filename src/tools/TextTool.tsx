import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Alert } from '../components/common/Alert'
import { CopyButton } from '../components/common/CopyButton'
import { ToolTabs } from '../components/common/ToolTabs'
import { useI18n } from '../i18n/useI18n'
import { cleanText, removeDuplicateLines, wordCount } from '../utils/text'
import { downloadBlob } from '../utils/format'

type Mode = 'clean' | 'dedupe' | 'count'

export function TextTool() {
  const { t } = useI18n()
  const errorRef = useRef<HTMLDivElement>(null)
  const trimId = useId()
  const collapseId = useId()
  const emptyId = useId()
  const caseId = useId()
  const [mode, setMode] = useState<Mode>('clean')
  const [input, setInput] = useState('')
  const [trimLines, setTrimLines] = useState(true)
  const [collapseSpaces, setCollapseSpaces] = useState(true)
  const [removeEmpty, setRemoveEmpty] = useState(false)
  const [caseSensitive, setCaseSensitive] = useState(true)
  const [output, setOutput] = useState('')
  const [error, setError] = useState<string | null>(null)

  const stats = useMemo(() => wordCount(mode === 'count' ? input : output || input), [input, output, mode])

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  const process = () => {
    setError(null)
    if (!input) {
      setError(t.errorEmpty)
      return
    }
    if (mode === 'clean') {
      setOutput(cleanText(input, { trimLines, collapseSpaces, removeEmptyLines: removeEmpty }))
    } else if (mode === 'dedupe') {
      setOutput(removeDuplicateLines(input, caseSensitive))
    } else {
      setOutput('')
    }
  }

  return (
    <div>
      <div className="howto">
        <p>{t.tools.text.howto}</p>
        <p className="muted">{t.tools.text.example}</p>
      </div>

      <ToolTabs
        label={t.tools.text.title}
        value={mode}
        tabs={[
          { id: 'clean', label: t.cleanText },
          { id: 'dedupe', label: t.removeDupes },
          { id: 'count', label: t.wordCount },
        ]}
        onChange={(id) => setMode(id as Mode)}
      >
        <form
          action="#"
          method="post"
          aria-labelledby="content"
          onSubmit={(e) => {
            e.preventDefault()
            if (mode !== 'count') process()
          }}
        >
          <div className="field">
            <label htmlFor="text-in">{t.inputLabel}</label>
            <textarea id="text-in" name="text" value={input} onChange={(e) => setInput(e.target.value)} />
          </div>

          {mode === 'clean' ? (
            <fieldset className="option-set">
              <legend className="visually-hidden">{t.cleanText}</legend>
              <span className="option">
                <input
                  id={trimId}
                  name="trimLines"
                  type="checkbox"
                  checked={trimLines}
                  onChange={(e) => setTrimLines(e.target.checked)}
                />
                <label htmlFor={trimId}>{t.trimLines}</label>
              </span>
              <span className="option">
                <input
                  id={collapseId}
                  name="collapseSpaces"
                  type="checkbox"
                  checked={collapseSpaces}
                  onChange={(e) => setCollapseSpaces(e.target.checked)}
                />
                <label htmlFor={collapseId}>{t.collapseSpaces}</label>
              </span>
              <span className="option">
                <input
                  id={emptyId}
                  name="removeEmpty"
                  type="checkbox"
                  checked={removeEmpty}
                  onChange={(e) => setRemoveEmpty(e.target.checked)}
                />
                <label htmlFor={emptyId}>{t.removeEmpty}</label>
              </span>
            </fieldset>
          ) : null}

          {mode === 'dedupe' ? (
            <fieldset className="option-set">
              <legend className="visually-hidden">{t.removeDupes}</legend>
              <span className="option">
                <input
                  id={caseId}
                  name="caseSensitive"
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(e) => setCaseSensitive(e.target.checked)}
                />
                <label htmlFor={caseId}>{t.caseSensitive}</label>
              </span>
            </fieldset>
          ) : null}

          <div className="btn-row">
            {mode !== 'count' ? (
              <button type="submit" className="btn">
                {t.process}
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setInput('')
                setOutput('')
                setError(null)
              }}
            >
              {t.clear}
            </button>
            {output ? (
              <>
                <CopyButton
                  targetId="text-out"
                  label={t.copy}
                  copiedLabel={t.copied}
                  failedLabel={t.copyFailed}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => downloadBlob(new Blob([output], { type: 'text/plain' }), 'text-result.txt')}
                >
                  {t.download}
                </button>
              </>
            ) : null}
          </div>

          {error ? (
            <Alert ref={errorRef} type="error">
              {error}
            </Alert>
          ) : null}

          {(mode === 'count' || output) && (
            <div className="stats stack-top">
              <div className="stat">
                <strong>{stats.characters}</strong>
                <span>{t.characters}</span>
              </div>
              <div className="stat">
                <strong>{stats.charactersNoSpaces}</strong>
                <span>{t.charactersNoSpaces}</span>
              </div>
              <div className="stat">
                <strong>{stats.words}</strong>
                <span>{t.words}</span>
              </div>
              <div className="stat">
                <strong>{stats.lines}</strong>
                <span>{t.lines}</span>
              </div>
              <div className="stat">
                <strong>{stats.paragraphs}</strong>
                <span>{t.paragraphs}</span>
              </div>
            </div>
          )}

          {mode !== 'count' && output ? (
            <div className="field stack-top">
              <label htmlFor="text-out">{t.result}</label>
              <textarea id="text-out" name="result" value={output} readOnly />
            </div>
          ) : null}
        </form>
      </ToolTabs>
    </div>
  )
}
