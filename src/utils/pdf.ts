import { yieldToMain } from './yield'

let pdfLibPromise: Promise<typeof import('pdf-lib')> | undefined

function loadPdfLib() {
  pdfLibPromise ??= import('pdf-lib')
  return pdfLibPromise
}

/** Parse ranges like "1-3,5,8-9" (1-based, inclusive) into 0-based page indexes. */
export function parsePageRanges(input: string, pageCount: number): number[] {
  const trimmed = input.trim()
  if (!trimmed) throw new Error('Empty ranges')
  const indexes = new Set<number>()
  for (const part of trimmed.split(',')) {
    const token = part.trim()
    if (!token) continue
    if (token.includes('-')) {
      const [a, b] = token.split('-').map((s) => Number(s.trim()))
      if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error(`Invalid range: ${token}`)
      const start = Math.min(a, b)
      const end = Math.max(a, b)
      if (start < 1 || end > pageCount) throw new Error(`Out of bounds: ${token}`)
      for (let p = start; p <= end; p += 1) indexes.add(p - 1)
    } else {
      const n = Number(token)
      if (!Number.isInteger(n) || n < 1 || n > pageCount) throw new Error(`Out of bounds: ${token}`)
      indexes.add(n - 1)
    }
  }
  return Array.from(indexes).sort((x, y) => x - y)
}

export async function mergePdfs(files: ArrayBuffer[]): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib()
  const out = await PDFDocument.create()
  for (let i = 0; i < files.length; i += 1) {
    if (i > 0) await yieldToMain()
    const doc = await PDFDocument.load(files[i], { ignoreEncryption: true })
    const pages = await out.copyPages(doc, doc.getPageIndices())
    pages.forEach((p) => out.addPage(p))
  }
  return out.save()
}

export async function extractPages(
  data: ArrayBuffer,
  pageIndexes: number[],
): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib()
  const src = await PDFDocument.load(data, { ignoreEncryption: true })
  const out = await PDFDocument.create()
  const pages = await out.copyPages(src, pageIndexes)
  pages.forEach((p) => out.addPage(p))
  return out.save()
}

export async function reorderPdf(
  data: ArrayBuffer,
  order: number[],
): Promise<Uint8Array> {
  return extractPages(data, order)
}

export async function getPageCount(data: ArrayBuffer): Promise<number> {
  const { PDFDocument } = await loadPdfLib()
  const doc = await PDFDocument.load(data, { ignoreEncryption: true })
  return doc.getPageCount()
}
