import { useI18n } from '../../i18n/useI18n'
import type { Locale } from '../../i18n/translations'

interface Props {
  onHome: () => void
}

export function Header({ onHome }: Props) {
  const { t, locale, setLocale } = useI18n()

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <button type="button" className="brand" onClick={onHome}>
          <span className="brand-mark" aria-hidden="true">
            ET
          </span>
          <span className="brand-text">
            <strong>{t.appName}</strong>
            <span>{t.privacyBadge}</span>
          </span>
        </button>
        <div className="header-actions">
          <fieldset className="lang-switch">
            <legend className="visually-hidden">{t.language}</legend>
            {(['en', 'pt'] as Locale[]).map((code) => {
              const id = `locale-${code}`
              return (
                <span key={code} className="lang-option">
                  <input
                    id={id}
                    className="clip-control"
                    type="radio"
                    name="locale"
                    value={code}
                    checked={locale === code}
                    onChange={() => setLocale(code)}
                  />
                  <label htmlFor={id}>{code.toUpperCase()}</label>
                </span>
              )
            })}
          </fieldset>
        </div>
      </div>
    </header>
  )
}
