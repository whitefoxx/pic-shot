import { defineStore } from 'pinia'
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import type { VideoSettings } from '@/types'
import { DEFAULT_VIDEO } from '@/lib/defaults'
import { settleNode } from '@/lib/export'
import {
  buildMotionTimeline,
  layerStyle,
  motionDuration,
  restState,
  type MotionState,
} from '@/lib/motion'
import { AbortedError, renderVideo, saveVideo, videoFileName, videoSize } from '@/lib/video'
import { useEditorStore } from './editor'

const VIDEO_KEY = 'picshot.video.v1'

export interface VideoResult {
  fileName: string
  format: VideoSettings['format']
  bytes: number
  width: number
  height: number
  durationSeconds: number
  fps: number
}

/**
 * Playback + video export.
 *
 * The animated pose lives in a plain (non-reactive) object that GSAP writes to
 * 60× a second; `version` is what Vue actually watches. Proxying the pose
 * through `reactive()` instead would make every tween property a separate
 * reactive write, for no benefit — the whole object is consumed at once.
 */
export const useMotionStore = defineStore('motion', () => {
  const editor = useEditorStore()

  const state: MotionState = restState()
  const version = ref(0)

  /** the stage shows the animated pose only while previewing */
  const active = ref(false)
  const playing = ref(false)
  const time = ref(0)
  const duration = ref(0)

  const videoSettings = ref<VideoSettings>(loadVideo())
  const exporting = ref(false)
  const progress = ref(0)
  const progressLabel = ref('')

  /** mounts the offscreen per-layer renderers the exporter rasterises */
  const staging = ref(false)
  const bgLayerEl = shallowRef<HTMLElement | null>(null)
  const fgLayerEl = shallowRef<HTMLElement | null>(null)

  let tl: ReturnType<typeof buildMotionTimeline> | null = null
  let abort: AbortController | null = null

  const cfg = computed(() => editor.scene.motion)
  const hasMotion = computed(() => cfg.value.preset !== 'none')
  const maxDim = computed(() => Math.max(editor.canvasSize.w, editor.canvasSize.h))

  const outSize = computed(() =>
    videoSize(editor.canvasSize.w, editor.canvasSize.h, videoSettings.value.scale),
  )
  const totalDuration = computed(() => motionDuration(cfg.value))

  const bgStyle = computed(() => {
    void version.value
    return active.value ? layerStyle(state.bg, maxDim.value) : undefined
  })
  const fgStyle = computed(() => {
    void version.value
    return active.value ? layerStyle(state.fg, maxDim.value) : undefined
  })

  // -- timeline -------------------------------------------------------------

  function rebuild() {
    tl?.kill()
    tl = buildMotionTimeline(state, cfg.value)
    tl.repeat(cfg.value.loop ? -1 : 0)
    tl.eventCallback('onUpdate', () => {
      time.value = tl ? tl.time() : 0
      version.value++
    })
    tl.eventCallback('onComplete', () => {
      playing.value = false
    })
    duration.value = tl.duration()
    time.value = 0
    playing.value = false
    tl.time(0, true)
    version.value++
  }

  // Any edit to the motion config invalidates the timeline. Picking a preset
  // previews it immediately; re-timing something already on screen keeps it on
  // screen — otherwise a paused preview would snap to frame 0, which for most
  // presets means the subject vanishing mid-drag.
  let prevPreset = cfg.value.preset
  watch(
    () => JSON.stringify(cfg.value),
    () => {
      const presetChanged = cfg.value.preset !== prevPreset
      prevPreset = cfg.value.preset
      const wasLive = active.value
      rebuild()
      if (!hasMotion.value) {
        active.value = false
        return
      }
      if (presetChanged || wasLive) play()
    },
  )

  // the canvas can resize under a paused preview; the pose is size-relative so
  // only the CSS needs re-deriving
  watch(maxDim, () => version.value++)

  function ensure() {
    if (!tl) rebuild()
    return tl!
  }

  function play() {
    if (!hasMotion.value) return
    const t = ensure()
    active.value = true
    playing.value = true
    t.play(0)
  }

  function pause() {
    tl?.pause()
    playing.value = false
  }

  function toggle() {
    playing.value ? pause() : play()
  }

  function seek(t: number) {
    const timeline = ensure()
    active.value = true
    timeline.pause()
    playing.value = false
    // NOT `time(t, true)`: suppressing events skips onUpdate, which is what
    // publishes the new pose to Vue — the timeline would move while the stage
    // and the time readout stayed on the previous frame
    timeline.time(Math.max(0, Math.min(timeline.duration(), t)))
  }

  /** back to the static scene — what the image exporter and the panels show */
  function stop() {
    tl?.pause(0)
    playing.value = false
    active.value = false
    time.value = 0
  }

  // -- video export ---------------------------------------------------------

  async function exportVideo(): Promise<VideoResult | null> {
    if (exporting.value) return null
    exporting.value = true
    progress.value = 0
    progressLabel.value = '准备画面…'
    // the preview would keep mutating the DOM the exporter is about to
    // rasterise, and its pose must not be baked into the frames
    stop()
    abort = new AbortController()

    try {
      staging.value = true
      await nextTick()
      const bg = bgLayerEl.value
      const fg = fgLayerEl.value
      if (!bg || !fg) throw new Error('导出图层还没准备好，稍等一下再试')
      await Promise.all([settleNode(bg), settleNode(fg)])

      const blob = await renderVideo({
        bgNode: bg,
        fgNode: fg,
        canvasW: editor.canvasSize.w,
        canvasH: editor.canvasSize.h,
        motion: cfg.value,
        settings: videoSettings.value,
        backdrop: editor.scene.background.color,
        signal: abort.signal,
        onProgress: (stage, p) => {
          if (stage === 'raster') {
            progress.value = p * 0.25
            progressLabel.value = '渲染画面…'
          } else if (stage === 'encode') {
            progress.value = 0.25 + p * 0.7
            progressLabel.value = `编码 ${Math.round(p * 100)}%`
          } else {
            progress.value = 0.97
            progressLabel.value = '封装文件…'
          }
        },
      })

      const fileName = videoFileName(editor.exportSettings.fileName, videoSettings.value.format)
      await saveVideo(blob, fileName)
      return {
        fileName,
        format: videoSettings.value.format,
        bytes: blob.size,
        width: outSize.value.w,
        height: outSize.value.h,
        durationSeconds: Math.round(totalDuration.value * 100) / 100,
        fps: videoSettings.value.fps,
      }
    } finally {
      staging.value = false
      exporting.value = false
      progress.value = 0
      progressLabel.value = ''
      abort = null
    }
  }

  function cancelExport() {
    abort?.abort()
  }

  // so the panel can show a real length before anything has been played
  rebuild()

  watch(
    videoSettings,
    (v) => {
      try {
        localStorage.setItem(VIDEO_KEY, JSON.stringify(v))
      } catch {
        /* quota — ignore */
      }
    },
    { deep: true },
  )

  return {
    // playback
    active,
    playing,
    time,
    duration,
    totalDuration,
    hasMotion,
    bgStyle,
    fgStyle,
    play,
    pause,
    toggle,
    seek,
    stop,
    rebuild,
    // video
    videoSettings,
    outSize,
    exporting,
    progress,
    progressLabel,
    staging,
    bgLayerEl,
    fgLayerEl,
    exportVideo,
    cancelExport,
  }
})

export { AbortedError }

function loadVideo(): VideoSettings {
  try {
    const raw = localStorage.getItem(VIDEO_KEY)
    if (raw) return { ...DEFAULT_VIDEO, ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_VIDEO }
}
