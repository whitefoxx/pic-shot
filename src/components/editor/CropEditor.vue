<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Check, RotateCcw, X } from 'lucide-vue-next'
import { CROP_ASPECTS, FULL_CROP, applyAspect, normalizeCrop, type CropRect } from '@/lib/image'
import { clamp, clone } from '@/lib/utils'

const props = defineProps<{
  src: string
  naturalWidth: number
  naturalHeight: number
  crop: CropRect | null
  /** aspect of the current canvas, offered as a "跟随画布" preset */
  canvasAspect: number
}>()

const emit = defineEmits<{
  (e: 'apply', crop: CropRect | null): void
  (e: 'cancel'): void
}>()

const rect = ref<CropRect>(clone(props.crop ?? FULL_CROP))
const aspectId = ref('free')

const aspects = computed(() => [
  ...CROP_ASPECTS,
  { id: 'canvas', label: '跟随画布', value: props.canvasAspect },
])
const aspect = computed(() => aspects.value.find((a) => a.id === aspectId.value)?.value ?? null)

function setAspect(id: string) {
  aspectId.value = id
  const a = aspects.value.find((x) => x.id === id)?.value
  if (a) rect.value = applyAspect(rect.value, a, props.naturalWidth, props.naturalHeight)
}

// --- fit the image into the available area ---------------------------------

const wrap = ref<HTMLElement | null>(null)
const boxSize = ref({ w: 0, h: 0 })
let ro: ResizeObserver | null = null

onMounted(() => {
  ro = new ResizeObserver(([e]) => {
    boxSize.value = { w: e.contentRect.width, h: e.contentRect.height }
  })
  if (wrap.value) ro.observe(wrap.value)
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  ro?.disconnect()
  window.removeEventListener('keydown', onKey)
})

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('cancel')
  if (e.key === 'Enter') emit('apply', isFull.value ? null : rect.value)
}

const imgBox = computed(() => {
  const pad = 72
  const availW = Math.max(60, boxSize.value.w - pad)
  const availH = Math.max(60, boxSize.value.h - pad)
  const ratio = props.naturalHeight / props.naturalWidth || 1
  let w = availW
  let h = w * ratio
  if (h > availH) {
    h = availH
    w = h / ratio
  }
  return { w, h }
})

const outPx = computed(() => ({
  w: Math.round(props.naturalWidth * rect.value.w),
  h: Math.round(props.naturalHeight * rect.value.h),
}))

const isFull = computed(
  () => rect.value.x === 0 && rect.value.y === 0 && rect.value.w === 1 && rect.value.h === 1,
)

// --- dragging ---------------------------------------------------------------

type Handle = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

const imgEl = ref<HTMLElement | null>(null)

function start(ev: PointerEvent, mode: Handle) {
  ev.preventDefault()
  ev.stopPropagation()
  const box = imgEl.value?.getBoundingClientRect()
  if (!box) return
  const sx = ev.clientX
  const sy = ev.clientY
  const o = clone(rect.value)
  const a = aspect.value

  /** derive the locked-axis size, in normalised units */
  const hFromW = (w: number) => (w * props.naturalWidth) / ((a || 1) * props.naturalHeight)
  const wFromH = (h: number) => (h * props.naturalHeight * (a || 1)) / props.naturalWidth

  const onMove = (e: PointerEvent) => {
    const dx = (e.clientX - sx) / box.width
    const dy = (e.clientY - sy) / box.height

    if (mode === 'move') {
      rect.value = {
        ...o,
        x: clamp(o.x + dx, 0, 1 - o.w),
        y: clamp(o.y + dy, 0, 1 - o.h),
      }
      return
    }

    let { x, y, w, h } = o
    const east = mode.includes('e')
    const west = mode.includes('w')
    const north = mode.startsWith('n')
    const south = mode.startsWith('s')

    if (east) w = o.w + dx
    if (west) {
      w = o.w - dx
      x = o.x + dx
    }
    if (south) h = o.h + dy
    if (north) {
      h = o.h - dy
      y = o.y + dy
    }

    if (a) {
      // one axis drives the other; keep the anchored edge pinned
      if (east || west) {
        h = hFromW(w)
        if (north) y = o.y + o.h - h
        else if (!south) y = o.y + (o.h - h) / 2
      } else {
        w = wFromH(h)
        if (west) x = o.x + o.w - w
        else if (!east) x = o.x + (o.w - w) / 2
      }
      // an aspect-locked rect can't be clamped without breaking the ratio,
      // so an out-of-bounds drag is simply refused
      if (w < 0.03 || h < 0.03 || x < -0.001 || y < -0.001 || x + w > 1.001 || y + h > 1.001) {
        return
      }
      rect.value = { x, y, w, h }
      return
    }

    rect.value = normalizeCrop({ x, y, w, h })
  }

  const onUp = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

const HANDLES: { mode: Handle; style: Record<string, string>; cursor: string }[] = [
  { mode: 'nw', style: { left: '0', top: '0' }, cursor: 'nwse-resize' },
  { mode: 'n', style: { left: '50%', top: '0' }, cursor: 'ns-resize' },
  { mode: 'ne', style: { left: '100%', top: '0' }, cursor: 'nesw-resize' },
  { mode: 'e', style: { left: '100%', top: '50%' }, cursor: 'ew-resize' },
  { mode: 'se', style: { left: '100%', top: '100%' }, cursor: 'nwse-resize' },
  { mode: 's', style: { left: '50%', top: '100%' }, cursor: 'ns-resize' },
  { mode: 'sw', style: { left: '0', top: '100%' }, cursor: 'nesw-resize' },
  { mode: 'w', style: { left: '0', top: '50%' }, cursor: 'ew-resize' },
]
</script>

<template>
  <div
    ref="wrap"
    class="relative flex h-full w-full flex-col items-center justify-center"
    style="background: var(--app-stage)"
  >
    <!-- toolbar -->
    <div
      class="absolute top-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-xl px-1.5 py-1.5"
      style="background: var(--app-panel); border: 1px solid var(--app-border); box-shadow: var(--app-shadow)"
    >
      <button
        v-for="a in aspects"
        :key="a.id"
        class="rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors"
        :style="
          aspectId === a.id
            ? { background: 'var(--app-active)', color: 'var(--app-text)' }
            : { color: 'var(--app-text-dim)' }
        "
        @click="setAspect(a.id)"
      >
        {{ a.label }}
      </button>
      <span class="mx-1 h-4 w-px" style="background: var(--app-border)" />
      <button
        class="btn btn-ghost btn-sm !px-2"
        title="重置"
        @click="
          () => {
            rect = { ...FULL_CROP }
            aspectId = 'free'
          }
        "
      >
        <RotateCcw :size="14" />
      </button>
    </div>

    <!-- image + crop rect -->
    <div
      ref="imgEl"
      class="relative select-none"
      :style="{ width: `${imgBox.w}px`, height: `${imgBox.h}px` }"
    >
      <img :src="src" alt="" draggable="false" class="block h-full w-full" />

      <!-- dimmed outside -->
      <div
        class="pointer-events-none absolute inset-0"
        :style="{
          background: 'rgba(6,8,12,0.66)',
          clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0,
            ${rect.x * 100}% ${rect.y * 100}%,
            ${rect.x * 100}% ${(rect.y + rect.h) * 100}%,
            ${(rect.x + rect.w) * 100}% ${(rect.y + rect.h) * 100}%,
            ${(rect.x + rect.w) * 100}% ${rect.y * 100}%,
            ${rect.x * 100}% ${rect.y * 100}%)`,
        }"
      />

      <!-- crop window -->
      <div
        class="absolute cursor-move"
        :style="{
          left: `${rect.x * 100}%`,
          top: `${rect.y * 100}%`,
          width: `${rect.w * 100}%`,
          height: `${rect.h * 100}%`,
          boxShadow: '0 0 0 1.5px rgba(255,255,255,0.9)',
        }"
        @pointerdown="start($event, 'move')"
      >
        <!-- rule of thirds -->
        <div class="pointer-events-none absolute inset-0 opacity-45">
          <div class="absolute inset-y-0 left-1/3 w-px bg-white" />
          <div class="absolute inset-y-0 left-2/3 w-px bg-white" />
          <div class="absolute inset-x-0 top-1/3 h-px bg-white" />
          <div class="absolute inset-x-0 top-2/3 h-px bg-white" />
        </div>

        <span
          v-for="hd in HANDLES"
          :key="hd.mode"
          class="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-[3px] border-2 border-white"
          :style="{ ...hd.style, cursor: hd.cursor, background: 'var(--color-brand-500)' }"
          @pointerdown="start($event, hd.mode)"
        />
      </div>
    </div>

    <!-- footer -->
    <div
      class="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl px-2 py-1.5"
      style="background: var(--app-panel); border: 1px solid var(--app-border); box-shadow: var(--app-shadow)"
    >
      <span class="px-1 font-mono text-[11.5px] tabular-nums" style="color: var(--app-text-dim)">
        {{ outPx.w }} × {{ outPx.h }}
      </span>
      <button class="btn btn-soft btn-sm" @click="emit('cancel')">
        <X :size="13" /> 取消
      </button>
      <button class="btn btn-primary btn-sm" @click="emit('apply', isFull ? null : rect)">
        <Check :size="13" /> 应用裁剪
      </button>
    </div>
  </div>
</template>
