import { domToBlob } from 'modern-screenshot'
import type { ExportSettings } from '@/types'
import { downloadBlob } from './utils'

const MIME: Record<ExportSettings['format'], string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

export interface RenderOptions {
  width: number
  height: number
  settings: ExportSettings
}

/** rasterise a DOM node into a Blob at the requested scale */
export async function renderNode(node: HTMLElement, opts: RenderOptions): Promise<Blob> {
  const { settings, width, height } = opts
  return domToBlob(node, {
    width,
    height,
    scale: settings.scale,
    type: MIME[settings.format],
    quality: settings.quality / 100,
    backgroundColor:
      settings.format === 'jpeg' ? '#ffffff' : settings.transparent ? null : undefined,
    features: { removeControlCharacter: false },
    // fonts are all system stacks — skipping the web-font sweep keeps export fast
    font: false,
    // modern-screenshot awaits img.decode() on every image, but Chrome parks
    // decode callbacks on the frame scheduler — in an occluded/背景 tab they
    // may never fire, and each wait then burns the FULL timeout. The default
    // is 30s, which turned a ~3s export into ~31s. All our resources are
    // data: URLs (nothing actually loads), so a short cap is safe: pixels are
    // decoded synchronously at drawImage time regardless of decode()'s fate.
    timeout: 1500,
  })
}

/** wait for the images inside a node to finish loading, then for one layout flush */
export async function settleNode(node: HTMLElement) {
  const imgs = Array.from(node.querySelectorAll('img'))
  await Promise.all(
    imgs.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise<void>((r) => {
            img.onload = img.onerror = () => r()
          }),
    ),
  )
  // double-rAF lets the layout flush, but rAF never fires in an occluded tab —
  // race it against a timer so export can't deadlock in the background
  await Promise.race([
    new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    new Promise((r) => setTimeout(r, 200)),
  ])
}

export function exportFileName(settings: ExportSettings): string {
  const base = (settings.fileName || 'picshot').replace(/[\\/:*?"<>|]/g, '-')
  const ext = settings.format === 'jpeg' ? 'jpg' : settings.format
  return `${base}.${ext}`
}

export async function saveBlob(blob: Blob, settings: ExportSettings) {
  downloadBlob(blob, exportFileName(settings))
}

export async function copyBlobToClipboard(blob: Blob): Promise<void> {
  // Safari/Chrome only accept image/png in the async clipboard
  let png = blob
  if (blob.type !== 'image/png') png = await convertToPng(blob)
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
}

function convertToPng(blob: Blob): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      const ctx = c.getContext('2d')
      if (!ctx) return reject(new Error('no 2d context'))
      ctx.drawImage(img, 0, 0)
      c.toBlob((b) => {
        URL.revokeObjectURL(url)
        b ? resolve(b) : reject(new Error('toBlob failed'))
      }, 'image/png')
    }
    img.onerror = reject
    img.src = url
  })
}
