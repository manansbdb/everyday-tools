import { useI18n } from '../../i18n/useI18n'
import { supportConfig } from '../../config/support'
import { CopyButton } from './CopyButton'

export function SupportSection() {
  const { t } = useI18n()

  if (!supportConfig.enabled || !supportConfig.bitcoinAddress) {
    return (
      <div className="panel support-box">
        <h3>{t.supportTitle}</h3>
        <p>{t.supportDisabled}</p>
      </div>
    )
  }

  return (
    <div className="panel support-box">
      <h3>{t.supportTitle}</h3>
      <p>{t.supportBody}</p>
      <code id="support-wallet">{supportConfig.bitcoinAddress}</code>
      <CopyButton
        targetId="support-wallet"
        label={t.copy}
        copiedLabel={t.copied}
        failedLabel={t.copyFailed}
      />
    </div>
  )
}
