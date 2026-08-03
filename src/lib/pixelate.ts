import { reactive } from 'vue'

/**
 * Mosaic redaction. A CSS filter cannot pixelate, so instead we bake a tiny
 * copy of the source image and let the browser upscale it with
 * `image-rendering: pixelated`. Results are memoised per (src, blocks) because
 * both the on-screen stage and the offscreen export node ask for the same key.
 */
const cache = reactive(new Map<string, string>())
const pending = new Set<string>()
const MAX_ENTRIES = 24

/**
 * Returns the pixelated data URL, or an empty string while it is still being
 * generated (the reactive cache re-renders callers once it lands).
 */
export function pixelatedSrc(src: string | null, blocks: number): string {
  if (!src) return ''
  const key = `${blocks}|${src}`
  const hit = cache.get(key)
  if (hit !== undefined) return hit
  if (!pending.has(key)) {
    pending.add(key)
    void build(src, blocks, key)
  }
  return ''
}

async function build(src: string, blocks: number, key: string) {
  try {
    const img = await load(src)
    const ratio = img.naturalHeight / img.naturalWidth || 1
    const w = Math.max(2, Math.round(blocks))
    const h = Math.max(2, Math.round(w * ratio))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(img, 0, 0, w, h)
    if (cache.size >= MAX_ENTRIES) {
      const oldest = cache.keys().next().value
      if (oldest !== undefined) cache.delete(oldest)
    }
    cache.set(key, canvas.toDataURL('image/png'))
  } catch {
    cache.set(key, '')
  } finally {
    pending.delete(key)
  }
}

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}
