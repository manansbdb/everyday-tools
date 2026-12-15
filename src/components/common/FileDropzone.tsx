import { useCallback, useId, useState, type DragEvent, type ChangeEvent } from 'react'
import { useI18n } from '../../i18n/useI18n'

interface Props {
  accept: string
  multiple?: boolean
  onFiles: (files: File[]) => void
  hint?: string
  inputRef?: (node: HTMLInputElement | null) => void
}

export function FileDropzone({ accept, multiple = true, onFiles, hint, inputRef }: Props) {
  const { t } = useI18n()
  const inputId = useId()
  const hintId = useId()
  const [dragover, setDragover] = useState(false)

  const handleFiles = useCallback(
    (list: FileList | null) => {
      if (!list || list.length === 0) return
      onFiles(Array.from(list))
    },
    [onFiles],
  )

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragover(false)
    handleFiles(e.dataTransfer.files)
  }

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files)
    e.target.value = ''
  }

  return (
    <div
      className={`dropzone${dragover ? ' dragover' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragover(true)
      }}
      onDragLeave={() => setDragover(false)}
      onDrop={onDrop}
    >
      <label htmlFor={inputId}>
        <strong>{t.dropHere}</strong>
        {hint ? (
          <p id={hintId} className="muted">
            {hint}
          </p>
        ) : null}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        className="clip-control"
        type="file"
        name="files"
        accept={accept}
        multiple={multiple}
        aria-describedby={hint ? hintId : undefined}
        onChange={onChange}
      />
    </div>
  )
}
