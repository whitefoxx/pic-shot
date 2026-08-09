<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import type { Annotation, Scene } from '@/types'
import { baseLayerStyle, grainStyle, patternStyle, vignetteStyle } from '@/lib/background'
import SubjectStack from './SubjectStack.vue'
import AnnotationLayer from './AnnotationLayer.vue'
import WatermarkLayer from './WatermarkLayer.vue'

const props = defineProps<{
  scene: Scene
  canvasW: number
  canvasH: number
  contentW: number
  contentH: number
  paddingPx: number
  captionSpace: number
  reflectionSpace: number
  fitScale: number
  u: number
  interactive?: boolean
  selected?: string | null
  /** hide the background so the export comes out transparent */
  transparentBg?: boolean
  /**
   * Which half of the scene to draw. The video exporter rasterises `bg` and
   * `fg` separately so it can move them independently; everything else uses
   * the default `all`.
   */
  layer?: 'all' | 'bg' | 'fg'
  /** live animation poses, applied as CSS transforms on the two layers */
  motionBg?: Record<string, string>
  motionFg?: Record<string, string>
}>()

const emit = defineEmits<{
  (e: 'measure', size: { w: number; h: number }): void
  (e: 'select', id: string | null): void
  (e: 'update', id: string, patch: Partial<Annotation>): void
  (e: 'commit'): void
  (e: 'subject-pointerdown', ev: PointerEvent): void
}>()

const bg = computed(() => props.scene.background)
const t = computed(() => props.scene.transform)

const canvasStyle = computed(() => ({
  width: `${props.canvasW}px`,
  height: `${props.canvasH}px`,
  borderRadius: props.scene.canvas.radius ? `${props.scene.canvas.radius}px` : undefined,
}))

const subjectScale = computed(() => props.fitScale * (t.value.scale / 100))

const subjectTransform = computed(() => {
  const tr = t.value
  const parts = [
    `translate(${(tr.offsetX / 100) * props.canvasW}px, ${(tr.offsetY / 100) * props.canvasH}px)`,
  ]
  if (tr.tiltX || tr.tiltY) parts.push(`perspective(${tr.perspective}px)`)
  if (tr.tiltX) parts.push(`rotateX(${tr.tiltX}deg)`)
  if (tr.tiltY) parts.push(`rotateY(${tr.tiltY}deg)`)
  if (tr.rotate) parts.push(`rotate(${tr.rotate}deg)`)
  if (subjectScale.value !== 1) parts.push(`scale(${subjectScale.value})`)
  return parts.join(' ')
})

const contentLayerStyle = computed(() => ({
  paddingTop: `${props.paddingPx + (props.scene.caption.position === 'top' ? props.captionSpace : 0)}px`,
  paddingBottom: `${
    props.paddingPx +
    (props.scene.caption.position === 'bottom' ? props.captionSpace : 0) +
    props.reflectionSpace
  }px`,
  paddingLeft: `${props.paddingPx}px`,
  paddingRight: `${props.paddingPx}px`,
}))

/** mosaic only has a source to bake from when the subject is an image */
const canMosaic = computed(() => props.scene.subjectKind === 'image' && !!props.scene.image.src)

const redactions = computed(() =>
  props.scene.annotations.filter((a) => a.kind === 'blur' && a.fill === 'transparent'),
)
const blurLayers = computed(() =>
  redactions.value.filter((a) => !a.pixelate || !canMosaic.value),
)
const mosaicLayers = computed(() => redactions.value.filter((a) => a.pixelate && canMosaic.value))

const reflection = computed(() => props.scene.shadow.reflection)

function clipFor(a: Annotation) {
  const l = Math.min(a.x, a.x + a.w)
  const tp = Math.min(a.y, a.y + a.h)
  const r = l + Math.abs(a.w)
  const b = tp + Math.abs(a.h)
  return `polygon(${l}% ${tp}%, ${r}% ${tp}%, ${r}% ${b}%, ${l}% ${b}%)`
}

// --- auto-height measurement ------------------------------------------------

const stackEl = ref<HTMLElement | null>(null)
let ro: ResizeObserver | null = null

function measure() {
  const el = stackEl.value
  if (!el) return
  // offsetWidth/Height are layout values — unlike getBoundingClientRect they are
  // not affected by the stage zoom or the subject's own transform, so measuring
  // them cannot feed back into the size that produced them.
  emit('measure', { w: el.offsetWidth, h: el.offsetHeight })
}

onMounted(() => {
  if (!props.interactive) return
  ro = new ResizeObserver(() => measure())
  if (stackEl.value) ro.observe(stackEl.value)
  measure()
})

watch(stackEl, (el) => {
  if (!ro || !el) return
  ro.disconnect()
  ro.observe(el)
})

onBeforeUnmount(() => ro?.disconnect())
</script>

<template>
  <div class="ps-canvas relative overflow-hidden" :style="canvasStyle">
    <!-- ── background ─────────────────────────────────── -->
    <div
      v-if="layer !== 'fg' && !transparentBg && bg.kind !== 'transparent'"
      class="absolute inset-0"
      :style="motionBg"
    >
      <div class="absolute inset-0" :style="baseLayerStyle(bg)" />
      <div v-if="bg.kind === 'image' && bg.imageSrc" class="absolute inset-0 overflow-hidden">
        <img
          :src="bg.imageSrc"
          alt=""
          class="h-full w-full"
          :style="{
            objectFit: bg.imageFit === 'repeat' ? 'none' : bg.imageFit,
            filter: `blur(${bg.imageBlur}px) brightness(${bg.imageBrightness}%)`,
            transform: `scale(${bg.imageScale / 100})`,
          }"
        />
      </div>
      <div v-if="patternStyle(bg)" class="absolute inset-0" :style="patternStyle(bg)!" />
      <div v-if="vignetteStyle(bg)" class="absolute inset-0" :style="vignetteStyle(bg)!" />
      <div v-if="grainStyle(bg)" class="absolute inset-0" :style="grainStyle(bg)!" />
    </div>

    <!-- everything that is not the background moves as one block, so the whole
         composition animates together and the exporter only needs two rasters -->
    <div v-if="layer !== 'bg'" class="absolute inset-0" :style="motionFg">
      <!-- ── caption ────────────────────────────────────── -->
      <div
        v-if="scene.caption.enabled"
        class="absolute inset-x-0 flex flex-col"
        :style="{
          [scene.caption.position === 'top' ? 'top' : 'bottom']: `${paddingPx * 0.6}px`,
          padding: `0 ${paddingPx}px`,
          alignItems:
            scene.caption.align === 'center'
              ? 'center'
              : scene.caption.align === 'right'
                ? 'flex-end'
                : 'flex-start',
          textAlign: scene.caption.align,
          gap: `${scene.caption.gap * 0.25}px`,
        }"
      >
        <div
          :style="{
            color: scene.caption.color,
            fontSize: `${scene.caption.titleSize}px`,
            fontWeight: scene.caption.fontWeight,
            lineHeight: 1.25,
            letterSpacing: '-0.02em',
          }"
        >
          {{ scene.caption.title }}
        </div>
        <div
          v-if="scene.caption.subtitle"
          :style="{
            color: scene.caption.subtitleColor,
            fontSize: `${scene.caption.subtitleSize}px`,
            lineHeight: 1.4,
          }"
        >
          {{ scene.caption.subtitle }}
        </div>
      </div>

      <!-- ── subject ────────────────────────────────────── -->
      <div
        class="absolute inset-0 flex items-center justify-center"
        :style="contentLayerStyle"
        @pointerdown="emit('subject-pointerdown', $event)"
      >
        <div :style="{ transform: subjectTransform, transformStyle: 'preserve-3d' }">
          <div ref="stackEl" class="relative">
            <SubjectStack :scene="scene" :width="contentW" :u="u" with-shadow />

            <!-- mirrored copy sitting directly under the subject -->
            <div
              v-if="reflection"
              class="pointer-events-none absolute inset-x-0 overflow-hidden"
              :style="{
                top: '100%',
                height: `${contentH * 0.55}px`,
                opacity: reflection / 100,
                maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.85), transparent 92%)',
                WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.85), transparent 92%)',
              }"
            >
              <div :style="{ height: `${contentH}px`, transform: 'scaleY(-1)' }">
                <SubjectStack :scene="scene" :width="contentW" :u="u" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ── blurred duplicates for redaction ───────────── -->
      <div
        v-for="a in blurLayers"
        :key="a.id"
        class="pointer-events-none absolute inset-0 flex items-center justify-center"
        :style="{ ...contentLayerStyle, filter: `blur(${a.blurAmount}px)`, clipPath: clipFor(a) }"
      >
        <div :style="{ transform: subjectTransform, transformStyle: 'preserve-3d' }">
          <SubjectStack :scene="scene" :width="contentW" :u="u" />
        </div>
      </div>

      <!-- ── mosaic duplicates for redaction ────────────── -->
      <div
        v-for="a in mosaicLayers"
        :key="a.id"
        class="pointer-events-none absolute inset-0 flex items-center justify-center"
        :style="{ ...contentLayerStyle, clipPath: clipFor(a) }"
      >
        <div :style="{ transform: subjectTransform, transformStyle: 'preserve-3d' }">
          <SubjectStack :scene="scene" :width="contentW" :u="u" :pixel-blocks="a.pixelate" />
        </div>
      </div>

      <!-- ── annotations ────────────────────────────────── -->
      <AnnotationLayer
        :annotations="scene.annotations"
        :canvas-w="canvasW"
        :canvas-h="canvasH"
        :interactive="interactive"
        :selected="selected"
        @select="emit('select', $event)"
        @update="(id, p) => emit('update', id, p)"
        @commit="emit('commit')"
      />

      <!-- ── watermark ──────────────────────────────────── -->
      <WatermarkLayer :watermark="scene.watermark" :canvas-w="canvasW" />
    </div>
  </div>
</template>
