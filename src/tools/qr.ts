type QrModule = typeof import('qrcode')

let qrPromise: Promise<QrModule> | undefined

function loadQr() {
  qrPromise ??= import('qrcode').then((mod) => {
    const withDefault = mod as QrModule & { default?: QrModule }
    return withDefault.default ?? mod
  })
  return qrPromise
}

export async function generateQrDataUrl(text: string): Promise<string> {
  const QRCode = await loadQr()
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 512,
    color: { dark: '#0f172a', light: '#ffffff' },
  })
}

export async function generateQrSvg(text: string): Promise<string> {
  const QRCode = await loadQr()
  return QRCode.toString(text, {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' },
  })
}
