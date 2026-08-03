import type { Background } from '@/types'
import { hexToHsl, rgbToHex, shade } from './utils'

type Pixel = [number, number, number]

/**
 * Median-cut quantisation over a downsampled copy of the image. Runs on a
 * 96px thumbnail so it stays well under a frame even for huge screenshots.
 */
export async function extractPalette(src: string, count = 5): Promise<string[]> {
  const pixels = await samplePixels(src)
  if (!pixels.length) return []

  let buckets: Pixel[][] = [pixels]
  while (buckets.length < count) {
    const idx = widestBucket(buckets)
    if (idx < 0) break
    const split = splitBucket(buckets[idx])
    if (!split) break
    buckets.splice(idx, 1, split[0], split[1])
  }

  const colors = buckets
    .filter((b) => b.length)
    .map((b) => ({ hex: averageColor(b), n: b.length }))
    // vivid, well-represented colours first
    .sort((a, b) => score(b.hex, b.n) - score(a.hex, a.n))
    .map((c) => c.hex)

  return dedupe(colors)
}

async function samplePixels(src: string): Promise<Pixel[]> {
  const img = await loadImage(src)
  // 96px was too coarse: accent colours that only cover a badge or a line of
  // text vanish entirely, leaving nothing but the dominant chrome
  const size = 220
  const ratio = img.naturalHeight / img.naturalWidth || 1
  const w = size
  const h = Math.max(1, Math.round(size * ratio))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.drawImage(img, 0, 0, w, h)

  const { data } = ctx.getImageData(0, 0, w, h)

  /**
   * UI screenshots are mostly desaturated chrome — panels, borders, text. Left
   * unfiltered those greys win on area every time and the palette comes back
   * muddy, so the first pass keeps only colourful mid-tones and the thresholds
   * relax only if that leaves too little to work with.
   */
  const passes: { minChroma: number; minL: number; maxL: number }[] = [
    { minChroma: 30, minL: 18, maxL: 244 },
    { minChroma: 14, minL: 14, maxL: 248 },
    { minChroma: 0, minL: 10, maxL: 250 },
    { minChroma: 0, minL: 0, maxL: 255 },
  ]

  for (const { minChroma, minL, maxL } of passes) {
    const out: Pixel[] = []
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200) continue
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const l = (r + g + b) / 3
      if (l < minL || l > maxL) continue
      if (Math.max(r, g, b) - Math.min(r, g, b) < minChroma) continue
      out.push([r, g, b])
    }
    if (out.length >= 120) return out
  }
  return []
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function widestBucket(buckets: Pixel[][]): number {
  let best = -1
  let bestRange = 0
  buckets.forEach((b, i) => {
    if (b.length < 2) return
    const r = channelRanges(b)
    const max = Math.max(r[0], r[1], r[2])
    if (max > bestRange) {
      bestRange = max
      best = i
    }
  })
  return best
}

function channelRanges(b: Pixel[]): [number, number, number] {
  const min: Pixel = [255, 255, 255]
  const max: Pixel = [0, 0, 0]
  for (const p of b) {
    for (let c = 0; c < 3; c++) {
      if (p[c] < min[c]) min[c] = p[c]
      if (p[c] > max[c]) max[c] = p[c]
    }
  }
  return [max[0] - min[0], max[1] - min[1], max[2] - min[2]]
}

function splitBucket(b: Pixel[]): [Pixel[], Pixel[]] | null {
  const r = channelRanges(b)
  const channel = r.indexOf(Math.max(r[0], r[1], r[2]))
  const sorted = [...b].sort((x, y) => x[channel] - y[channel])
  const mid = Math.floor(sorted.length / 2)
  if (!mid || mid === sorted.length) return null
  return [sorted.slice(0, mid), sorted.slice(mid)]
}

function averageColor(b: Pixel[]): string {
  let r = 0
  let g = 0
  let bl = 0
  for (const p of b) {
    r += p[0]
    g += p[1]
    bl += p[2]
  }
  return rgbToHex(r / b.length, g / b.length, bl / b.length)
}

/** favour saturated colours that also cover a decent share of the image */
function score(hex: string, n: number): number {
  const [, s, l] = hexToHsl(hex)
  const midness = 1 - Math.abs(l - 0.5) * 1.2
  return (s * 0.75 + midness * 0.25) * Math.log10(n + 10)
}

function dedupe(colors: string[], minDistance = 26): string[] {
  const out: string[] = []
  for (const c of colors) {
    const [h1, s1, l1] = hexToHsl(c)
    const clash = out.some((o) => {
      const [h2, s2, l2] = hexToHsl(o)
      let dh = Math.abs(h1 - h2)
      if (dh > 180) dh = 360 - dh
      return dh + Math.abs(s1 - s2) * 120 + Math.abs(l1 - l2) * 120 < minDistance
    })
    if (!clash) out.push(c)
  }
  return out
}

// ---------------------------------------------------------------------------
// turning a palette into ready-made backgrounds
// ---------------------------------------------------------------------------

export interface GeneratedBackground {
  id: string
  name: string
  patch: Partial<Background>
  swatch: string
}

const POSITIONS: [number, number][] = [
  [18, 18],
  [86, 14],
  [74, 86],
  [12, 88],
  [50, 50],
]

export function paletteBackgrounds(colors: string[]): GeneratedBackground[] {
  if (colors.length < 2) return []
  const c = colors.slice(0, 5)
  const out: GeneratedBackground[] = []

  // 1 — mesh built from the palette over a darkened base
  const meshLayers = c
    .slice(0, 4)
    .map((col, i) => `radial-gradient(at ${POSITIONS[i][0]}% ${POSITIONS[i][1]}%, ${col} 0px, transparent 62%)`)
  out.push({
    id: 'gen-mesh',
    name: '同色网格',
    patch: { kind: 'mesh', color: shade(c[0], -0.4, 0.25), mesh: meshLayers },
    swatch: `linear-gradient(135deg, ${c.slice(0, 3).join(',')})`,
  })

  // 2 — plain two-stop gradient between the two most distinct hues
  out.push({
    id: 'gen-linear',
    name: '双色渐变',
    patch: {
      kind: 'linear',
      angle: 135,
      stops: [
        { color: c[0], pos: 0 },
        { color: c[1], pos: 100 },
      ],
      mesh: [],
    },
    swatch: `linear-gradient(135deg, ${c[0]}, ${c[1]})`,
  })

  // 3 — dark, so a light screenshot pops off it
  const dark = c.slice(0, 3).map((x) => shade(x, -0.34, 0.3))
  out.push({
    id: 'gen-dark',
    name: '深色版',
    patch: {
      kind: 'mesh',
      color: shade(c[0], -0.62, 0.35),
      mesh: dark.map(
        (col, i) => `radial-gradient(at ${POSITIONS[i][0]}% ${POSITIONS[i][1]}%, ${col} 0px, transparent 65%)`,
      ),
    },
    swatch: `linear-gradient(135deg, ${dark.join(',')})`,
  })

  // 4 — pastel, for dark screenshots
  const soft = c.slice(0, 3).map((x) => shade(x, 0.3, 0.35))
  out.push({
    id: 'gen-soft',
    name: '柔和版',
    patch: {
      kind: 'mesh',
      color: shade(c[0], 0.44, 0.2),
      mesh: soft.map(
        (col, i) => `radial-gradient(at ${POSITIONS[i][0]}% ${POSITIONS[i][1]}%, ${col} 0px, transparent 65%)`,
      ),
    },
    swatch: `linear-gradient(135deg, ${soft.join(',')})`,
  })

  // 5 — flat: the single most usable colour
  out.push({
    id: 'gen-solid',
    name: '纯色',
    patch: { kind: 'solid', color: shade(c[0], -0.12, 0.2) },
    swatch: shade(c[0], -0.12, 0.2),
  })

  return out
}
