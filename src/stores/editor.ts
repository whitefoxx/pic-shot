import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import type { Annotation, AnnotationKind, ExportSettings, Scene, ToolId } from '@/types'
import { createScene, DEFAULT_EXPORT, SHADOW_PRESETS } from '@/lib/defaults'
import { findRatio } from '@/lib/canvasSizes'
import { deviceOuterSize, getDevice } from '@/lib/devices'
import { getFrame } from '@/lib/frames'
import { croppedNaturalSize } from '@/lib/image'
import { clamp, clone, deepMerge, uid } from '@/lib/utils'

const STORAGE_KEY = 'picshot.scene.v1'
const EXPORT_KEY = 'picshot.export.v1'
const MAX_HISTORY = 80
/**
 * Undo snapshots are full scene JSON strings; with a pasted screenshot each one
 * carries the whole base64 image, so 80 entries can mean gigabytes. Cap the
 * total character count (UTF-16 → ×2 for bytes) and drop the oldest first.
 */
const MAX_HISTORY_CHARS = 48_000_000

/** how wide the canvas gets in `auto` mode, before padding */
const AUTO_MIN = 420
const AUTO_MAX = 1600

export const useEditorStore = defineStore('editor', () => {
  const scene = ref<Scene>(loadScene())
  const exportSettings = ref<ExportSettings>(loadExport())

  const selectedAnnotation = ref<string | null>(null)
  const activePanel = ref<string>('subject')
  /** the stage swaps to the crop editor while this is on */
  const cropping = ref(false)
  const zoom = ref<number>(0) // 0 = fit
  const isExporting = ref(false)
  const stageEl = shallowRef<HTMLElement | null>(null)

  // -- history --------------------------------------------------------------
  const past = ref<string[]>([])
  const future = ref<string[]>([])
  let suspend = false
  let lastSerialized = JSON.stringify(scene.value)
  let timer: ReturnType<typeof setTimeout> | null = null

  watch(
    scene,
    () => {
      if (suspend) return
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        const next = JSON.stringify(scene.value)
        if (next === lastSerialized) return
        past.value.push(lastSerialized)
        trimHistory(past.value)
        future.value = []
        lastSerialized = next
        try {
          localStorage.setItem(STORAGE_KEY, next)
        } catch {
          /* quota — ignore */
        }
      }, 320)
    },
    { deep: true },
  )

  watch(
    exportSettings,
    (v) => {
      try {
        localStorage.setItem(EXPORT_KEY, JSON.stringify(v))
      } catch {
        /* ignore */
      }
    },
    { deep: true },
  )

  const canUndo = computed(() => past.value.length > 0)
  const canRedo = computed(() => future.value.length > 0)

  function applySerialized(s: string) {
    suspend = true
    scene.value = JSON.parse(s)
    lastSerialized = s
    selectedAnnotation.value = null
    // the watcher is suspended, so persist the restored state ourselves —
    // otherwise a reload after undo silently resurrects the undone version
    try {
      localStorage.setItem(STORAGE_KEY, s)
    } catch {
      /* quota — ignore */
    }
    setTimeout(() => (suspend = false), 0)
  }

  /**
   * Commit any change still sitting in the debounce window. Without this an
   * undo issued right after an edit skips that edit entirely — the snapshot
   * only lands 320ms after the last change.
   */
  function flushPending() {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    const next = JSON.stringify(scene.value)
    if (next === lastSerialized) return
    past.value.push(lastSerialized)
    trimHistory(past.value)
    future.value = []
    lastSerialized = next
  }

  function undo() {
    flushPending()
    const prev = past.value.pop()
    if (!prev) return
    future.value.push(JSON.stringify(scene.value))
    applySerialized(prev)
  }

  function redo() {
    flushPending()
    const next = future.value.pop()
    if (!next) return
    past.value.push(JSON.stringify(scene.value))
    trimHistory(past.value)
    applySerialized(next)
  }

  // -- derived canvas size --------------------------------------------------

  /** natural pixel size of the subject before any transform */
  const subjectNatural = computed<{ w: number; h: number }>(() => {
    const s = scene.value
    const device = getDevice(s.frame.device)
    if (device) return deviceOuterSize(device)
    if (s.subjectKind === 'image' && s.image.naturalWidth) {
      const nat = croppedNaturalSize(s.image)
      const ratio = nat.h / nat.w
      const w = clamp(nat.w, AUTO_MIN, AUTO_MAX)
      return { w, h: Math.round(w * ratio + frameBarHeight(w)) }
    }
    if (s.subjectKind === 'code') return { w: 860, h: 0 } // height measured at runtime
    if (s.subjectKind === 'social') return { w: 620, h: 0 }
    if (s.subjectKind === 'qr') return { w: s.qr.size, h: 0 }
    return { w: 1000, h: 640 }
  })

  /** proportional unit used by the window chrome so it scales with the content */
  const frameUnit = computed(() => clamp(subjectWidth.value / 1000, 0.6, 1.5))
  const subjectWidth = computed(() => {
    const s = scene.value
    if (s.subjectKind === 'image' && s.image.naturalWidth)
      return clamp(croppedNaturalSize(s.image).w, AUTO_MIN, AUTO_MAX)
    if (s.subjectKind === 'code') return 860
    if (s.subjectKind === 'social') return 620
    if (s.subjectKind === 'qr') return s.qr.size
    return 1000
  })

  function frameBarHeight(width: number) {
    const spec = getFrame(scene.value.frame.window)
    return spec.bar * clamp(width / 1000, 0.6, 1.5)
  }

  /** measured content size reported by the renderer (for auto-height subjects) */
  const measured = ref<{ w: number; h: number }>({ w: 1000, h: 640 })

  const contentSize = computed(() => {
    const nat = subjectNatural.value
    if (nat.h > 0) return nat
    return { w: nat.w, h: measured.value.h || 480 }
  })

  const canvasSize = computed<{ w: number; h: number }>(() => {
    const c = scene.value.canvas
    if (c.mode === 'custom') {
      return { w: clamp(c.width, 32, 8000), h: clamp(c.height, 32, 8000) }
    }
    if (c.mode === 'ratio') {
      const r = findRatio(c.ratioId)
      if (r && r.w) return { w: r.w, h: r.h }
    }
    // auto — canvas hugs the content plus padding
    const { w, h } = contentSize.value
    const t = scene.value.transform
    const sc = t.scale / 100
    const cw = w * sc
    const ch = h * sc
    // geometric mean rather than the short side: a tall phone mockup would
    // otherwise get a comically thin margin next to a wide desktop screenshot
    const pad = (t.padding / 100) * Math.sqrt(cw * ch)
    return {
      w: Math.max(64, Math.round(cw + pad * 2)),
      h: Math.max(64, Math.round(ch + pad * 2 + captionSpace.value + reflectionSpace.value)),
    }
  })

  /** vertical room the mirrored copy needs below the subject */
  const reflectionSpace = computed(() => {
    const r = scene.value.shadow.reflection
    if (!r) return 0
    return contentSize.value.h * (scene.value.transform.scale / 100) * 0.55 * (r / 100)
  })

  /** vertical room reserved for the caption block */
  const captionSpace = computed(() => {
    const c = scene.value.caption
    if (!c.enabled) return 0
    return c.titleSize * 1.35 + (c.subtitle ? c.subtitleSize * 1.5 : 0) + c.gap
  })

  /** padding in px inside the canvas */
  const paddingPx = computed(() => {
    const { w, h } = canvasSize.value
    return (scene.value.transform.padding / 100) * Math.sqrt(w * h)
  })

  /** how much the subject must shrink to fit inside the padded canvas */
  const fitScale = computed(() => {
    if (scene.value.canvas.mode === 'auto') return 1
    const { w: cw, h: ch } = canvasSize.value
    const pad = paddingPx.value
    const availW = Math.max(1, cw - pad * 2)
    const availH = Math.max(1, ch - pad * 2 - captionSpace.value - reflectionSpace.value)
    const { w, h } = contentSize.value
    return Math.min(1, availW / w, availH / h)
  })

  // -- mutations ------------------------------------------------------------

  function patch(p: Record<string, unknown>) {
    deepMerge(scene.value as unknown as Record<string, any>, p)
  }

  function resetScene(tool?: ToolId) {
    flushPending()
    past.value.push(JSON.stringify(scene.value))
    trimHistory(past.value)
    future.value = []
    scene.value = createScene(tool ?? scene.value.tool)
    lastSerialized = JSON.stringify(scene.value)
    // the debounced watcher sees next === lastSerialized and skips the write
    try {
      localStorage.setItem(STORAGE_KEY, lastSerialized)
    } catch {
      /* quota — ignore */
    }
  }

  function setTool(tool: ToolId) {
    scene.value.tool = tool
    if (tool === 'code') scene.value.subjectKind = 'code'
    else if (tool === 'social') scene.value.subjectKind = 'social'
    else if (tool === 'qr') scene.value.subjectKind = 'qr'
    else if (tool === 'canvas') scene.value.subjectKind = 'none'
    else scene.value.subjectKind = 'image'

    if (tool === 'device' && scene.value.frame.device === 'none') {
      scene.value.frame.device = 'iphone-16-pro'
      scene.value.frame.window = 'none'
    }
    if (tool === 'code' || tool === 'social' || tool === 'qr' || tool === 'canvas') {
      scene.value.frame.window = 'none'
      scene.value.frame.device = 'none'
    }
  }

  function applyShadowPreset(name: keyof typeof SHADOW_PRESETS) {
    const p = SHADOW_PRESETS[name]
    if (!p) return
    scene.value.shadow = { ...scene.value.shadow, ...p, preset: name as never }
  }

  function setImage(src: string, w: number, h: number) {
    scene.value.subjectKind = 'image'
    scene.value.image.src = src
    scene.value.image.naturalWidth = w
    scene.value.image.naturalHeight = h
    scene.value.image.crop = null
  }

  // -- annotations ----------------------------------------------------------

  function addAnnotation(kind: AnnotationKind, init: Partial<Annotation> = {}): Annotation {
    const base: Annotation = {
      id: uid(kind),
      kind,
      x: 30,
      y: 40,
      w: 24,
      h: 12,
      rotate: 0,
      color: '#ef4444',
      fill: 'transparent',
      strokeWidth: 4,
      opacity: 100,
      text: kind === 'text' ? '双击编辑文字' : '',
      fontSize: 28,
      fontWeight: 700,
      fontFamily: 'sans',
      align: 'center',
      background: 'transparent',
      padding: 10,
      radius: 10,
      blurAmount: 10,
      pixelate: 0,
      curve: 0,
      src: null,
      ...init,
    }
    if (kind === 'badge') {
      base.w = 7
      base.h = 7
      base.text = String(scene.value.annotations.filter((a) => a.kind === 'badge').length + 1)
      base.fill = '#ef4444'
      base.color = '#ffffff'
    }
    if (kind === 'text') {
      base.w = 36
      base.h = 10
      base.color = '#ffffff'
    }
    if (kind === 'arrow' || kind === 'line') {
      base.w = 24
      base.h = 16
    }
    if (kind === 'highlight') {
      base.fill = '#fde047'
      base.color = 'transparent'
      base.opacity = 45
    }
    if (kind === 'blur') {
      base.w = 22
      base.h = 10
    }
    if (kind === 'emoji') {
      base.text = '🔥'
      base.w = 10
      base.h = 10
    }
    scene.value.annotations.push(base)
    selectedAnnotation.value = base.id
    return base
  }

  function updateAnnotation(id: string, p: Partial<Annotation>) {
    const a = scene.value.annotations.find((x) => x.id === id)
    if (a) Object.assign(a, p)
  }

  function removeAnnotation(id: string) {
    scene.value.annotations = scene.value.annotations.filter((a) => a.id !== id)
    if (selectedAnnotation.value === id) selectedAnnotation.value = null
  }

  function duplicateAnnotation(id: string) {
    const a = scene.value.annotations.find((x) => x.id === id)
    if (!a) return
    const copy = { ...clone(a), id: uid(a.kind), x: a.x + 3, y: a.y + 3 }
    scene.value.annotations.push(copy)
    selectedAnnotation.value = copy.id
  }

  function reorderAnnotation(id: string, dir: 1 | -1) {
    const list = scene.value.annotations
    const i = list.findIndex((a) => a.id === id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
  }

  return {
    scene,
    exportSettings,
    selectedAnnotation,
    activePanel,
    zoom,
    isExporting,
    stageEl,
    measured,
    canUndo,
    canRedo,
    undo,
    redo,
    canvasSize,
    contentSize,
    paddingPx,
    captionSpace,
    reflectionSpace,
    fitScale,
    frameUnit,
    cropping,
    patch,
    resetScene,
    setTool,
    applyShadowPreset,
    setImage,
    addAnnotation,
    updateAnnotation,
    removeAnnotation,
    duplicateAnnotation,
    reorderAnnotation,
  }
})

function trimHistory(list: string[]) {
  let total = 0
  for (const s of list) total += s.length
  while (list.length > MAX_HISTORY || (total > MAX_HISTORY_CHARS && list.length > 1)) {
    total -= list.shift()!.length
  }
}

function loadScene(): Scene {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Scene
      if (parsed.version === 1) return deepMerge(createScene(parsed.tool), parsed as never)
    }
  } catch {
    /* ignore */
  }
  return createScene()
}

function loadExport(): ExportSettings {
  try {
    const raw = localStorage.getItem(EXPORT_KEY)
    if (raw) return { ...DEFAULT_EXPORT, ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_EXPORT }
}
