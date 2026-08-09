<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useEditorStore } from '@/stores/editor'
import { useMotionStore } from '@/stores/motion'
import { clamp, loadImageSize, readFileAsDataUrl } from '@/lib/utils'
import SceneRenderer from '@/components/scene/SceneRenderer.vue'
import CropEditor from './CropEditor.vue'
import type { CropRect } from '@/lib/image'
import { ImagePlus } from 'lucide-vue-next'

const store = useEditorStore()
const motion = useMotionStore()
const {
  scene,
  canvasSize,
  contentSize,
  paddingPx,
  captionSpace,
  reflectionSpace,
  fitScale,
  frameUnit,
  selectedAnnotation,
  cropping,
  zoom,
} = storeToRefs(store)

const canvasAspect = computed(() => canvasSize.value.w / canvasSize.value.h)

function applyCrop(crop: CropRect | null) {
  scene.value.image.crop = crop
  cropping.value = false
}

const wrap = ref<HTMLElement | null>(null)
const box = ref({ w: 0, h: 0 })
const pan = ref({ x: 0, y: 0 })
const dragOver = ref(false)

let ro: ResizeObserver | null = null
onMounted(() => {
  ro = new ResizeObserver(([e]) => {
    // a detached element reports 0×0; ignore it so leaving crop mode does not
    // wipe the measurement the fit-to-stage zoom is derived from
    const { width, height } = e.contentRect
    if (!width || !height) return
    box.value = { w: width, h: height }
  })
  if (wrap.value) ro.observe(wrap.value)
  window.addEventListener('paste', onPaste)
})

// the stage is torn down while the crop editor is open — rebind on the new node
watch(wrap, (el) => {
  if (!ro || !el) return
  ro.disconnect()
  ro.observe(el)
})
onBeforeUnmount(() => {
  ro?.disconnect()
  window.removeEventListener('paste', onPaste)
})

const fit = computed(() => {
  const pad = 56
  const availW = Math.max(80, box.value.w - pad)
  const availH = Math.max(80, box.value.h - pad)
  return Math.min(availW / canvasSize.value.w, availH / canvasSize.value.h, 1)
})

const displayScale = computed(() => (zoom.value > 0 ? zoom.value : fit.value))

defineExpose({ fit })

// --- input ------------------------------------------------------------------

async function ingestFile(file: File) {
  if (!file.type.startsWith('image/')) return
  const src = await readFileAsDataUrl(file)
  const { width, height } = await loadImageSize(src)
  store.setImage(src, width, height)
  store.activePanel = 'subject'
}

function onDrop(e: DragEvent) {
  dragOver.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) void ingestFile(file)
}

function onPaste(e: ClipboardEvent) {
  if (cropping.value) return
  const target = e.target as HTMLElement | null
  if (target && /input|textarea/i.test(target.tagName)) return
  if (target?.isContentEditable) return
  const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'))
  if (!item) return
  const file = item.getAsFile()
  if (file) {
    e.preventDefault()
    void ingestFile(file)
  }
}

const fileInput = ref<HTMLInputElement | null>(null)
function pick() {
  fileInput.value?.click()
}
function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) void ingestFile(f)
  ;(e.target as HTMLInputElement).value = ''
}

// --- interaction ------------------------------------------------------------

function onSubjectPointerDown(ev: PointerEvent) {
  if (ev.button !== 0) return
  const startX = ev.clientX
  const startY = ev.clientY
  const ox = scene.value.transform.offsetX
  const oy = scene.value.transform.offsetY
  let moved = false
  const onMove = (e: PointerEvent) => {
    const dx = ((e.clientX - startX) / displayScale.value / canvasSize.value.w) * 100
    const dy = ((e.clientY - startY) / displayScale.value / canvasSize.value.h) * 100
    if (Math.abs(dx) + Math.abs(dy) > 0.2) moved = true
    scene.value.transform.offsetX = Math.round((ox + dx) * 10) / 10
    scene.value.transform.offsetY = Math.round((oy + dy) * 10) / 10
  }
  const onUp = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    if (!moved) selectedAnnotation.value = null
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

function onPanStart(ev: PointerEvent) {
  if (ev.button !== 1 && !(ev.button === 0 && ev.altKey)) return
  ev.preventDefault()
  const sx = ev.clientX - pan.value.x
  const sy = ev.clientY - pan.value.y
  const onMove = (e: PointerEvent) => {
    pan.value = { x: e.clientX - sx, y: e.clientY - sy }
  }
  const onUp = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

function onWheel(e: WheelEvent) {
  if (!e.ctrlKey && !e.metaKey) return
  e.preventDefault()
  const next = (zoom.value || fit.value) * (e.deltaY > 0 ? 0.92 : 1.08)
  zoom.value = clamp(next, 0.05, 4)
}
</script>

<template>
  <CropEditor
    v-if="cropping && scene.image.src"
    :src="scene.image.src"
    :natural-width="scene.image.naturalWidth"
    :natural-height="scene.image.naturalHeight"
    :crop="scene.image.crop"
    :canvas-aspect="canvasAspect"
    @apply="applyCrop"
    @cancel="cropping = false"
  />

  <div
    v-else
    ref="wrap"
    class="relative flex h-full w-full items-center justify-center overflow-hidden"
    style="background: var(--app-stage)"
    @dragover.prevent="dragOver = true"
    @dragleave="dragOver = false"
    @drop.prevent="onDrop"
    @pointerdown="onPanStart"
    @click.self="selectedAnnotation = null"
    @wheel="onWheel"
  >
    <!-- subtle grid -->
    <div
      class="pointer-events-none absolute inset-0 opacity-[0.45]"
      style="
        background-image:
          linear-gradient(var(--app-border) 1px, transparent 1px),
          linear-gradient(90deg, var(--app-border) 1px, transparent 1px);
        background-size: 28px 28px;
        mask-image: radial-gradient(circle at 50% 50%, black 20%, transparent 78%);
      "
    />

    <div
      class="relative"
      :style="{
        transform: `translate(${pan.x}px, ${pan.y}px) scale(${displayScale})`,
        transformOrigin: 'center',
        transition: 'none',
        filter: 'drop-shadow(0 20px 50px rgba(0,0,0,.35))',
      }"
    >
      <div class="checkerboard" :style="{ borderRadius: `${scene.canvas.radius}px` }">
        <SceneRenderer
          :scene="scene"
          :canvas-w="canvasSize.w"
          :canvas-h="canvasSize.h"
          :content-w="contentSize.w"
          :content-h="contentSize.h"
          :padding-px="paddingPx"
          :caption-space="captionSpace"
          :reflection-space="reflectionSpace"
          :fit-scale="fitScale"
          :u="frameUnit"
          :motion-bg="motion.bgStyle"
          :motion-fg="motion.fgStyle"
          interactive
          :selected="selectedAnnotation"
          @measure="store.measured = $event"
          @select="selectedAnnotation = $event"
          @update="(id, p) => store.updateAnnotation(id, p)"
          @subject-pointerdown="onSubjectPointerDown"
        />
      </div>
    </div>

    <!-- empty state -->
    <button
      v-if="scene.subjectKind === 'image' && !scene.image.src"
      class="absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center gap-3"
      @click="pick"
    >
      <div
        class="flex flex-col items-center gap-3 rounded-2xl px-10 py-8 backdrop-blur-sm"
        style="background: rgb(0 0 0 / 0.35); border: 1.5px dashed rgb(255 255 255 / 0.28)"
      >
        <ImagePlus :size="30" class="text-white/80" />
        <div class="text-center">
          <div class="text-[15px] font-semibold text-white">拖入图片，或点击上传</div>
          <div class="mt-1 text-[12.5px] text-white/60">也可以直接 ⌘V 粘贴剪贴板里的截图</div>
        </div>
      </div>
    </button>

    <!-- drop overlay -->
    <div
      v-if="dragOver"
      class="pointer-events-none absolute inset-3 z-20 rounded-2xl"
      style="border: 2px dashed var(--color-brand-500); background: rgb(99 102 241 / 0.1)"
    />

    <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFile" />

    <!-- zoom readout (above the empty-state overlay so it stays clickable) -->
    <div
      class="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full px-1 py-1 text-[11px] backdrop-blur"
      style="background: var(--app-panel); border: 1px solid var(--app-border)"
    >
      <button class="btn btn-ghost btn-sm !h-6 !px-2" @click="zoom = clamp((zoom || fit) * 0.9, 0.05, 4)">
        −
      </button>
      <button
        class="w-14 font-mono tabular-nums"
        style="color: var(--app-text-dim)"
        @click="zoom = 0"
      >
        {{ Math.round(displayScale * 100) }}%
      </button>
      <button class="btn btn-ghost btn-sm !h-6 !px-2" @click="zoom = clamp((zoom || fit) * 1.1, 0.05, 4)">
        +
      </button>
      <span class="mx-0.5 h-3.5 w-px" style="background: var(--app-border)" />
      <button
        class="btn btn-ghost btn-sm !h-6 !px-2 !text-[11px]"
        @click="
          () => {
            zoom = 0
            pan = { x: 0, y: 0 }
          }
        "
      >
        适应
      </button>
      <span class="pr-2 pl-1 font-mono tabular-nums" style="color: var(--app-text-faint)">
        {{ canvasSize.w }}×{{ canvasSize.h }}
      </span>
    </div>
  </div>
</template>
