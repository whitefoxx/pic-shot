import type { ImageSubject } from '@/types'

/** the image's pixel size after the crop rectangle is applied */
export function croppedNaturalSize(img: ImageSubject): { w: number; h: number } {
  const w = img.naturalWidth
  const h = img.naturalHeight
  if (!w || !h) return { w: 0, h: 0 }
  if (!img.crop) return { w, h }
  return {
    w: Math.max(1, Math.round(w * img.crop.w)),
    h: Math.max(1, Math.round(h * img.crop.h)),
  }
}

export interface CropRect {
  x: number
  y: number
  w: number
  h: number
}

export const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 }

/** clamp a crop rect so it always stays inside the image */
export function normalizeCrop(c: CropRect): CropRect {
  const w = Math.min(1, Math.max(0.02, c.w))
  const h = Math.min(1, Math.max(0.02, c.h))
  return {
    w,
    h,
    x: Math.min(1 - w, Math.max(0, c.x)),
    y: Math.min(1 - h, Math.max(0, c.y)),
  }
}

/**
 * Fit a crop rect to `aspect` (w/h in image pixels) while keeping its centre,
 * shrinking rather than growing so the result never leaves the image.
 */
export function applyAspect(
  c: CropRect,
  aspect: number,
  imgW: number,
  imgH: number,
): CropRect {
  if (!aspect || !imgW || !imgH) return normalizeCrop(c)
  const cx = c.x + c.w / 2
  const cy = c.y + c.h / 2
  // normalised units are relative to each axis, so convert through pixels
  let pw = c.w * imgW
  let ph = c.h * imgH
  if (pw / ph > aspect) pw = ph * aspect
  else ph = pw / aspect
  // shrink further if the result would overflow either axis
  const scale = Math.min(1, imgW / pw, imgH / ph)
  pw *= scale
  ph *= scale
  const w = pw / imgW
  const h = ph / imgH
  return normalizeCrop({ x: cx - w / 2, y: cy - h / 2, w, h })
}

export const CROP_ASPECTS: { id: string; label: string; value: number | null }[] = [
  { id: 'free', label: '自由', value: null },
  { id: '1-1', label: '1:1', value: 1 },
  { id: '4-3', label: '4:3', value: 4 / 3 },
  { id: '3-2', label: '3:2', value: 3 / 2 },
  { id: '16-9', label: '16:9', value: 16 / 9 },
  { id: '3-4', label: '3:4', value: 3 / 4 },
  { id: '9-16', label: '9:16', value: 9 / 16 },
]
