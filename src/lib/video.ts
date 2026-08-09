// ---------------------------------------------------------------------------
// Video export.
//
// The whole trick is that the scene is rasterised TWICE — once for the
// background stack, once for everything else — and then those two bitmaps are
// re-composited per frame under the animated transform. Rasterising the DOM is
// the expensive part (~1–3s), and doing it once instead of once-per-frame is
// what makes a 3s clip export in seconds rather than minutes.
//
// Frames go straight into a WebCodecs encoder via mediabunny, so encoding is
// offline and frame-accurate. Browsers without WebCodecs fall back to a
// real-time MediaRecorder capture, which is lossier but keeps the button
// working.
// ---------------------------------------------------------------------------

import { domToCanvas } from 'modern-screenshot'
import type { VideoCodec } from 'mediabunny'
import type { MotionConfig, VideoSettings } from '@/types'
import { buildMotionTimeline, peakScale, restState } from './motion'
import { downloadBlob } from './utils'

/** H.264 hardware encoders reject odd dimensions, and 4K is a sane ceiling */
const MAX_DIM = 3840

function even(n: number) {
  return Math.max(2, Math.round(n / 2) * 2)
}

export function videoSize(canvasW: number, canvasH: number, scale: number) {
  let w = canvasW * scale
  let h = canvasH * scale
  const over = Math.max(w, h) / MAX_DIM
  if (over > 1) {
    w /= over
    h /= over
  }
  return { w: even(w), h: even(h) }
}

export function videoFileName(base: string, format: VideoSettings['format']) {
  const safe = (base || 'picshot').replace(/[\\/:*?"<>|]/g, '-')
  return `${safe}.${format}`
}

export function hasWebCodecs() {
  return typeof window !== 'undefined' && typeof (window as never as { VideoEncoder?: unknown }).VideoEncoder !== 'undefined'
}

// --- job --------------------------------------------------------------------

export type VideoStage = 'raster' | 'encode' | 'finalize'

export interface VideoJob {
  /** offscreen 1:1 nodes rendering the background-only and foreground-only layers */
  bgNode: HTMLElement
  fgNode: HTMLElement
  canvasW: number
  canvasH: number
  motion: MotionConfig
  settings: VideoSettings
  /** shown wherever no layer covers the frame — videos have no alpha channel */
  backdrop: string
  onProgress?: (stage: VideoStage, progress: number) => void
  signal?: AbortSignal
}

export async function renderVideo(job: VideoJob): Promise<Blob> {
  const { w, h } = videoSize(job.canvasW, job.canvasH, job.settings.scale)
  const base = w / job.canvasW
  const peak = peakScale(job.motion)

  job.onProgress?.('raster', 0)
  // Zooming a layer up magnifies its texture, so rasterise the ones that grow
  // at their peak scale — otherwise a Ken Burns push-in exports as a blur-up.
  const bgCanvas = await rasterLayer(job.bgNode, job, base * peak.bg)
  throwIfAborted(job.signal)
  job.onProgress?.('raster', 0.5)
  const fgCanvas = await rasterLayer(job.fgNode, job, base * peak.fg)
  throwIfAborted(job.signal)
  job.onProgress?.('raster', 1)

  const { LayerCompositor } = await import('./compositor')
  const comp = new LayerCompositor(w, h)
  try {
    const bgTex = comp.addLayer(bgCanvas)
    const fgTex = comp.addLayer(fgCanvas)

    const state = restState()
    const tl = buildMotionTimeline(state, job.motion)
    const total = tl.duration()
    const fps = job.settings.fps
    const frames = Math.max(1, Math.round(total * fps))
    const clear = parseColor(job.backdrop)

    const drawFrame = (i: number) => {
      tl.time(Math.min(total, i / fps), true)
      comp.clear(clear)
      comp.draw(bgTex, state.bg)
      comp.draw(fgTex, state.fg)
    }

    const encode = hasWebCodecs() ? encodeWebCodecs : encodeRealtime
    return await encode({ ...job, width: w, height: h, frames, fps, canvas: comp.canvas, drawFrame })
  } finally {
    comp.dispose()
    // the raster canvases can be tens of megabytes each — let them go now
    bgCanvas.width = bgCanvas.height = 1
    fgCanvas.width = fgCanvas.height = 1
  }
}

export async function saveVideo(blob: Blob, name: string) {
  downloadBlob(blob, name)
}

// --- rasterisation ----------------------------------------------------------

async function rasterLayer(node: HTMLElement, job: VideoJob, scale: number): Promise<HTMLCanvasElement> {
  const capped = Math.min(scale, MAX_DIM / Math.max(job.canvasW, job.canvasH))
  return domToCanvas(node, {
    width: job.canvasW,
    height: job.canvasH,
    scale: Math.max(0.1, capped),
    backgroundColor: null,
    features: { removeControlCharacter: false },
    font: false,
    // see lib/export.ts — img.decode() can park forever in a background tab
    timeout: 1500,
  })
}

// --- encoding ---------------------------------------------------------------

interface EncodeJob extends VideoJob {
  width: number
  height: number
  frames: number
  fps: number
  canvas: HTMLCanvasElement
  drawFrame: (i: number) => void
}

const QUALITY_LEVEL: Record<VideoSettings['quality'], 'very-high' | 'high' | 'medium'> = {
  high: 'very-high',
  medium: 'high',
  low: 'medium',
}

/** the muxer/encoder is ~10× the size of everything else here — load on demand */
type Mediabunny = typeof import('mediabunny')

async function pickCodec(mb: Mediabunny, job: EncodeJob): Promise<VideoCodec | null> {
  const quality = new mb.Quality(QUALITY_LEVEL[job.settings.quality])
  const candidates: VideoCodec[] = job.settings.format === 'mp4' ? ['avc'] : ['vp9', 'vp8']
  for (const codec of candidates) {
    if (await mb.canEncodeVideo(codec, { width: job.width, height: job.height, quality }))
      return codec
  }
  return null
}

async function encodeWebCodecs(job: EncodeJob): Promise<Blob> {
  const mb = await import('mediabunny')
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality, WebMOutputFormat } = mb
  const codec = await pickCodec(mb, job)
  if (!codec) {
    throw new Error(
      job.settings.format === 'mp4'
        ? '这个浏览器不能编码 H.264，换成 WebM 再试'
        : '这个浏览器不能编码 VP9 / VP8',
    )
  }

  const target = new BufferTarget()
  const output = new Output({
    format:
      job.settings.format === 'mp4'
        ? new Mp4OutputFormat({ fastStart: 'in-memory' })
        : new WebMOutputFormat(),
    target,
  })

  const source = new CanvasSource(job.canvas, {
    codec,
    quality: new Quality(QUALITY_LEVEL[job.settings.quality]),
    keyFrameInterval: 1,
  })
  output.addVideoTrack(source, { frameRate: job.fps })
  await output.start()

  const step = 1 / job.fps
  for (let i = 0; i < job.frames; i++) {
    throwIfAborted(job.signal, () => void output.cancel())
    job.drawFrame(i)
    // awaiting respects encoder backpressure and doubles as the yield that
    // keeps the tab responsive during a long export
    await source.add(i * step, step)
    job.onProgress?.('encode', (i + 1) / job.frames)
  }

  job.onProgress?.('finalize', 0)
  await output.finalize()
  const mime = job.settings.format === 'mp4' ? 'video/mp4' : 'video/webm'
  return new Blob([target.buffer!], { type: mime })
}

/**
 * Fallback for browsers without WebCodecs. MediaRecorder timestamps frames off
 * the wall clock, so this has to play the animation in real time — slower and
 * it can drop frames under load, but it produces a playable file.
 */
async function encodeRealtime(job: EncodeJob): Promise<Blob> {
  const mime = pickRecorderMime(job.settings.format)
  if (!mime) throw new Error('这个浏览器不支持视频录制，请换 Chrome / Edge / Safari 试试')

  const stream = job.canvas.captureStream(0)
  const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack
  const rec = new MediaRecorder(stream, { mimeType: mime })
  const chunks: BlobPart[] = []
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data)
  }

  const stopped = new Promise<void>((resolve) => (rec.onstop = () => resolve()))
  rec.start()

  const step = 1000 / job.fps
  const t0 = performance.now()
  for (let i = 0; i < job.frames; i++) {
    throwIfAborted(job.signal, () => rec.stop())
    job.drawFrame(i)
    track.requestFrame()
    job.onProgress?.('encode', (i + 1) / job.frames)
    const due = t0 + (i + 1) * step
    await new Promise((r) => setTimeout(r, Math.max(0, due - performance.now())))
  }

  job.onProgress?.('finalize', 0)
  rec.stop()
  await stopped
  track.stop()
  return new Blob(chunks, { type: mime })
}

function pickRecorderMime(format: VideoSettings['format']): string | null {
  const candidates =
    format === 'mp4'
      ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? null
}

// --- helpers ----------------------------------------------------------------

export class AbortedError extends Error {
  constructor() {
    super('已取消')
    this.name = 'AbortedError'
  }
}

function throwIfAborted(signal?: AbortSignal, cleanup?: () => void) {
  if (!signal?.aborted) return
  cleanup?.()
  throw new AbortedError()
}

/** hex / rgb() → normalised RGB triple for `gl.clearColor` */
function parseColor(input: string): [number, number, number] {
  const s = input.trim()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s)
  if (hex) {
    const v = hex[1]
    const full = v.length === 3 ? v.replace(/./g, (c) => c + c) : v
    return [
      parseInt(full.slice(0, 2), 16) / 255,
      parseInt(full.slice(2, 4), 16) / 255,
      parseInt(full.slice(4, 6), 16) / 255,
    ]
  }
  const rgb = /rgba?\(([^)]+)\)/i.exec(s)
  if (rgb) {
    const [r, g, b] = rgb[1].split(',').map((n) => parseFloat(n) / 255)
    return [r || 0, g || 0, b || 0]
  }
  return [0, 0, 0]
}
