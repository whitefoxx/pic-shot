// ---------------------------------------------------------------------------
// Motion — predefined scene animations.
//
// A preset is a list of keyframes over normalised time (0..1) that write into
// two "layer" states: `bg` (the background stack) and `fg` (everything else —
// subject, caption, annotations, watermark). GSAP is used purely as the
// tweening / easing / seeking engine over a plain JS object, which is what
// makes one preset drive two very different renderers:
//
//   • the editor stage, by turning the state into a CSS transform
//   • the video exporter, by turning the same state into a 4×4 matrix
//
// Translations are fractions of the canvas size and `perspective` a fraction of
// its longer side, so a preset looks identical at any export resolution.
// ---------------------------------------------------------------------------

import { gsap } from 'gsap'
import type { MotionConfig } from '@/types'

export interface LayerMotion {
  /** translate as a fraction of canvas width / height */
  x: number
  y: number
  scale: number
  /** degrees */
  rotate: number
  rotateX: number
  rotateY: number
  /** perspective distance as a fraction of the canvas' longer side */
  perspective: number
  opacity: number
}

export interface MotionState {
  bg: LayerMotion
  fg: LayerMotion
}

/** the neutral pose — what the scene looks like with no animation at all */
export const REST: Readonly<LayerMotion> = Object.freeze({
  x: 0,
  y: 0,
  scale: 1,
  rotate: 0,
  rotateX: 0,
  rotateY: 0,
  perspective: 1.4,
  opacity: 1,
})

export function restState(): MotionState {
  return { bg: { ...REST }, fg: { ...REST } }
}

export interface MotionKeyframe {
  /** 0..1, position inside the animation body */
  t: number
  fg?: Partial<LayerMotion>
  bg?: Partial<LayerMotion>
  /** easing used to *reach* this keyframe */
  ease?: string
}

export interface MotionPreset {
  id: string
  group: string
  label: string
  frames: MotionKeyframe[]
  /** presets that read as a continuous loop rather than an entrance */
  ambient?: boolean
}

// --- presets ----------------------------------------------------------------

const OUT = 'power3.out'
const SOFT = 'sine.inOut'

export const MOTION_PRESETS: MotionPreset[] = [
  // 滑入 --------------------------------------------------------------------
  {
    id: 'rise',
    group: '滑入',
    label: '上升落定',
    frames: [
      { t: 0, fg: { y: 0.13, scale: 0.97, opacity: 0 } },
      { t: 1, fg: { y: 0, scale: 1, opacity: 1 }, ease: OUT },
    ],
  },
  {
    id: 'drop',
    group: '滑入',
    label: '自上落下',
    frames: [
      { t: 0, fg: { y: -0.13, scale: 0.97, opacity: 0 } },
      { t: 1, fg: { y: 0, scale: 1, opacity: 1 }, ease: OUT },
    ],
  },
  {
    id: 'slide-left',
    group: '滑入',
    label: '自右滑入',
    frames: [
      { t: 0, fg: { x: 0.2, opacity: 0 } },
      { t: 1, fg: { x: 0, opacity: 1 }, ease: OUT },
    ],
  },
  {
    id: 'slide-right',
    group: '滑入',
    label: '自左滑入',
    frames: [
      { t: 0, fg: { x: -0.2, opacity: 0 } },
      { t: 1, fg: { x: 0, opacity: 1 }, ease: OUT },
    ],
  },

  // 淡入 --------------------------------------------------------------------
  {
    id: 'fade',
    group: '淡入',
    label: '纯淡入',
    frames: [
      { t: 0, fg: { opacity: 0 } },
      { t: 1, fg: { opacity: 1 }, ease: 'power1.out' },
    ],
  },
  {
    id: 'fade-zoom',
    group: '淡入',
    label: '淡入放大',
    frames: [
      { t: 0, fg: { opacity: 0, scale: 0.9 } },
      { t: 1, fg: { opacity: 1, scale: 1 }, ease: OUT },
    ],
  },
  {
    id: 'fade-through',
    group: '淡入',
    label: '整体淡入',
    frames: [
      { t: 0, fg: { opacity: 0, scale: 1.04 }, bg: { opacity: 0 } },
      { t: 0.55, bg: { opacity: 1 }, ease: 'power1.out' },
      { t: 1, fg: { opacity: 1, scale: 1 }, ease: OUT },
    ],
  },

  // 翻转 --------------------------------------------------------------------
  {
    id: 'flip-y',
    group: '翻转',
    label: '竖轴翻转',
    frames: [
      { t: 0, fg: { rotateY: -78, opacity: 0, scale: 0.94 } },
      { t: 1, fg: { rotateY: 0, opacity: 1, scale: 1 }, ease: 'power3.out' },
    ],
  },
  {
    id: 'flip-x',
    group: '翻转',
    label: '横轴翻转',
    frames: [
      { t: 0, fg: { rotateX: 72, opacity: 0, scale: 0.94 } },
      { t: 1, fg: { rotateX: 0, opacity: 1, scale: 1 }, ease: 'power3.out' },
    ],
  },
  {
    id: 'flip-overshoot',
    group: '翻转',
    label: '翻转回弹',
    frames: [
      { t: 0, fg: { rotateY: -110, opacity: 0, scale: 0.9 } },
      { t: 0.72, fg: { rotateY: 12, opacity: 1, scale: 1.02 }, ease: 'power4.out' },
      { t: 1, fg: { rotateY: 0, scale: 1 }, ease: SOFT },
    ],
  },

  // 透视 --------------------------------------------------------------------
  {
    id: 'tilt-settle',
    group: '透视',
    label: '倾斜落定',
    frames: [
      { t: 0, fg: { rotateY: 24, rotateX: 14, scale: 0.9, y: 0.05, opacity: 0 } },
      { t: 1, fg: { rotateY: 0, rotateX: 0, scale: 1, y: 0, opacity: 1 }, ease: 'power3.out' },
    ],
  },
  {
    id: 'sweep',
    group: '透视',
    label: '侧掠进场',
    frames: [
      { t: 0, fg: { rotateY: -40, x: -0.16, scale: 0.92, opacity: 0 } },
      { t: 1, fg: { rotateY: 0, x: 0, scale: 1, opacity: 1 }, ease: 'power3.out' },
    ],
  },
  {
    id: 'lay-down',
    group: '透视',
    label: '平躺立起',
    frames: [
      { t: 0, fg: { rotateX: 58, y: 0.1, scale: 0.92, opacity: 0 } },
      { t: 1, fg: { rotateX: 0, y: 0, scale: 1, opacity: 1 }, ease: 'power3.out' },
    ],
  },

  // 环绕 --------------------------------------------------------------------
  {
    id: 'orbit',
    group: '环绕',
    label: '缓慢环绕',
    ambient: true,
    frames: [
      { t: 0, fg: { rotateY: -15 } },
      { t: 0.5, fg: { rotateY: 15 }, ease: SOFT },
      { t: 1, fg: { rotateY: -15 }, ease: SOFT },
    ],
  },
  {
    id: 'sway',
    group: '环绕',
    label: '轻微摇摆',
    ambient: true,
    frames: [
      { t: 0, fg: { rotateY: -8, rotate: -1 } },
      { t: 0.5, fg: { rotateY: 8, rotate: 1 }, ease: SOFT },
      { t: 1, fg: { rotateY: -8, rotate: -1 }, ease: SOFT },
    ],
  },
  {
    id: 'float',
    group: '环绕',
    label: '悬浮呼吸',
    ambient: true,
    frames: [
      { t: 0, fg: { y: 0.012, scale: 0.995 } },
      { t: 0.5, fg: { y: -0.012, scale: 1.005 }, ease: SOFT },
      { t: 1, fg: { y: 0.012, scale: 0.995 }, ease: SOFT },
    ],
  },

  // 纵深 --------------------------------------------------------------------
  {
    id: 'zoom-in',
    group: '纵深',
    label: '推近',
    frames: [
      { t: 0, fg: { scale: 0.68, opacity: 0 } },
      { t: 1, fg: { scale: 1, opacity: 1 }, ease: 'expo.out' },
    ],
  },
  {
    id: 'pull-back',
    group: '纵深',
    label: '拉远',
    frames: [
      { t: 0, fg: { scale: 1.3, opacity: 0 } },
      { t: 1, fg: { scale: 1, opacity: 1 }, ease: 'expo.out' },
    ],
  },
  {
    id: 'pop',
    group: '纵深',
    label: '弹出',
    frames: [
      { t: 0, fg: { scale: 0.78, opacity: 0 } },
      { t: 1, fg: { scale: 1, opacity: 1 }, ease: 'back.out(1.7)' },
    ],
  },
  {
    id: 'punch',
    group: '纵深',
    label: '冲击定格',
    frames: [
      { t: 0, fg: { scale: 1.14, rotate: -1.5, opacity: 0 } },
      { t: 1, fg: { scale: 1, rotate: 0, opacity: 1 }, ease: 'expo.out' },
    ],
  },

  // Ken Burns --------------------------------------------------------------
  {
    id: 'kb-in',
    group: 'Ken Burns',
    label: '背景推近',
    ambient: true,
    frames: [
      { t: 0, bg: { scale: 1 } },
      { t: 1, bg: { scale: 1.16 }, ease: 'none' },
    ],
  },
  {
    id: 'kb-out',
    group: 'Ken Burns',
    label: '背景拉远',
    ambient: true,
    frames: [
      { t: 0, bg: { scale: 1.16 } },
      { t: 1, bg: { scale: 1 }, ease: 'none' },
    ],
  },
  {
    id: 'kb-pan',
    group: 'Ken Burns',
    label: '背景平移',
    ambient: true,
    frames: [
      { t: 0, bg: { scale: 1.16, x: -0.05 } },
      { t: 1, bg: { scale: 1.16, x: 0.05 }, ease: 'none' },
    ],
  },
  {
    id: 'kb-scene',
    group: 'Ken Burns',
    label: '全景推近',
    ambient: true,
    frames: [
      { t: 0, bg: { scale: 1 }, fg: { scale: 1 } },
      { t: 1, bg: { scale: 1.14 }, fg: { scale: 1.08 }, ease: 'none' },
    ],
  },
  {
    id: 'kb-rise',
    group: 'Ken Burns',
    label: '推近 + 上升',
    frames: [
      { t: 0, bg: { scale: 1.14 }, fg: { y: 0.1, opacity: 0 } },
      { t: 1, bg: { scale: 1 }, fg: { y: 0, opacity: 1 }, ease: 'power2.out' },
    ],
  },
]

export const MOTION_GROUPS = Array.from(new Set(MOTION_PRESETS.map((p) => p.group)))

export function getPreset(id: string): MotionPreset | null {
  return MOTION_PRESETS.find((p) => p.id === id) ?? null
}

/** easing overrides offered in the UI; `auto` keeps each keyframe's own curve */
export const MOTION_EASES = [
  { value: 'auto', label: '预设自带' },
  { value: 'power2.out', label: '平滑' },
  { value: 'power4.out', label: '快收尾' },
  { value: 'expo.out', label: '极速收' },
  { value: 'back.out(1.7)', label: '回弹' },
  { value: 'elastic.out(1,0.55)', label: '弹性' },
  { value: 'sine.inOut', label: '匀顺' },
  { value: 'none', label: '线性' },
]

// --- timeline ---------------------------------------------------------------

/**
 * Ambient presets end where they started so they can loop. Padding them with a
 * still head and tail would put a visible hitch at the seam, so they ignore
 * delay/hold entirely.
 */
export function usesPadding(presetId: string): boolean {
  const p = getPreset(presetId)
  return !!p && !p.ambient
}

/** the length of the exported video, in seconds */
export function motionDuration(cfg: MotionConfig): number {
  const body = Math.max(0.2, cfg.duration)
  if (!usesPadding(cfg.preset)) return body
  return Math.max(0.2, cfg.delay + cfg.duration + cfg.hold)
}

/**
 * Build a paused GSAP timeline that writes into `state`. The timeline is always
 * exactly `motionDuration(cfg)` long — the trailing hold is a no-op tween so a
 * seek to the very end still lands on the settled pose.
 */
export function buildMotionTimeline(state: MotionState, cfg: MotionConfig): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true })
  const total = motionDuration(cfg)
  const preset = getPreset(cfg.preset)

  Object.assign(state.fg, REST)
  Object.assign(state.bg, REST)

  if (!preset) {
    tl.to({}, { duration: total })
    return tl
  }

  const frames = [...preset.frames].sort((a, b) => a.t - b.t)
  const body = Math.max(0.05, cfg.duration)
  const head = preset.ambient ? 0 : Math.max(0, cfg.delay)
  const first = frames[0]

  tl.set(state.fg, { ...REST, ...first.fg }, 0)
  tl.set(state.bg, { ...REST, ...first.bg }, 0)

  let prev = first.t
  for (const f of frames.slice(1)) {
    const at = head + prev * body
    const dur = Math.max(0.001, (f.t - prev) * body)
    const ease = cfg.ease === 'auto' ? (f.ease ?? 'power2.out') : cfg.ease
    if (f.fg) tl.to(state.fg, { ...f.fg, duration: dur, ease }, at)
    if (f.bg) tl.to(state.bg, { ...f.bg, duration: dur, ease }, at)
    prev = f.t
  }

  // pad to the full length so `hold` (and any keyframe stopping before t=1)
  // still occupies real time instead of being trimmed away
  if (tl.duration() < total) tl.to({}, { duration: total - tl.duration() }, tl.duration())
  return tl
}

/**
 * Largest scale either layer reaches over the whole timeline. The exporter
 * rasterises at that factor so a zoom-in does not turn into a blur-up.
 */
export function peakScale(cfg: MotionConfig): { bg: number; fg: number } {
  const state = restState()
  const tl = buildMotionTimeline(state, cfg)
  let bg = 1
  let fg = 1
  const total = tl.duration()
  for (let i = 0; i <= 24; i++) {
    tl.time((i / 24) * total, true)
    bg = Math.max(bg, state.bg.scale)
    fg = Math.max(fg, state.fg.scale)
  }
  tl.kill()
  return { bg: Math.min(bg, 2), fg: Math.min(fg, 2) }
}

// --- CSS projection ---------------------------------------------------------

/**
 * The CSS equivalent of the matrix the exporter builds. Function order matters:
 * `perspective()` must come first so it projects everything after it, matching
 * `P · T · Rx · Ry · Rz · S` on the GPU side.
 */
export function layerTransform(m: LayerMotion, maxDim: number): string {
  const parts: string[] = []
  if (m.rotateX || m.rotateY) parts.push(`perspective(${(m.perspective * maxDim).toFixed(1)}px)`)
  if (m.x || m.y) parts.push(`translate(${(m.x * 100).toFixed(4)}%, ${(m.y * 100).toFixed(4)}%)`)
  if (m.rotateX) parts.push(`rotateX(${m.rotateX.toFixed(3)}deg)`)
  if (m.rotateY) parts.push(`rotateY(${m.rotateY.toFixed(3)}deg)`)
  if (m.rotate) parts.push(`rotate(${m.rotate.toFixed(3)}deg)`)
  if (m.scale !== 1) parts.push(`scale(${m.scale.toFixed(5)})`)
  return parts.length ? parts.join(' ') : 'none'
}

export function layerStyle(m: LayerMotion, maxDim: number): Record<string, string> {
  return {
    transform: layerTransform(m, maxDim),
    opacity: String(m.opacity),
    transformOrigin: '50% 50%',
  }
}
