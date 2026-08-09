<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useEditorStore } from '@/stores/editor'
import { useMotionStore } from '@/stores/motion'
import type { ToolId } from '@/types'
import EditorToolbar from '@/components/editor/EditorToolbar.vue'
import EditorSidebar from '@/components/editor/EditorSidebar.vue'
import StageView from '@/components/editor/StageView.vue'
import SceneRenderer from '@/components/scene/SceneRenderer.vue'
import ToastHost from '@/components/ui/ToastHost.vue'

const route = useRoute()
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
} = storeToRefs(store)

const exportRoot = ref<HTMLElement | null>(null)

/** the geometry every offscreen copy of the scene needs */
const layerProps = computed(() => ({
  scene: scene.value,
  canvasW: canvasSize.value.w,
  canvasH: canvasSize.value.h,
  contentW: contentSize.value.w,
  contentH: contentSize.value.h,
  paddingPx: paddingPx.value,
  captionSpace: captionSpace.value,
  reflectionSpace: reflectionSpace.value,
  fitScale: fitScale.value,
  u: frameUnit.value,
}))

onMounted(() => {
  store.stageEl = exportRoot.value
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

watch(exportRoot, (el) => (store.stageEl = el))

watch(
  () => route.params.tool as string | undefined,
  (tool) => {
    if (tool && tool !== scene.value.tool) store.setTool(tool as ToolId)
  },
  { immediate: true },
)

function onKey(e: KeyboardEvent) {
  const el = e.target as HTMLElement | null
  const typing = !!el && (/input|textarea|select/i.test(el.tagName) || el.isContentEditable)
  const mod = e.metaKey || e.ctrlKey

  if (mod && e.key.toLowerCase() === 'z') {
    if (typing) return
    e.preventDefault()
    e.shiftKey ? store.redo() : store.undo()
    return
  }
  if (mod && e.key.toLowerCase() === 'y') {
    if (typing) return
    e.preventDefault()
    store.redo()
    return
  }
  if (typing) return

  if ((e.key === 'Backspace' || e.key === 'Delete') && selectedAnnotation.value) {
    e.preventDefault()
    store.removeAnnotation(selectedAnnotation.value)
    return
  }
  if (mod && e.key.toLowerCase() === 'd' && selectedAnnotation.value) {
    e.preventDefault()
    store.duplicateAnnotation(selectedAnnotation.value)
    return
  }
  if (e.key === 'Escape') {
    selectedAnnotation.value = null
    return
  }
  if (e.key.startsWith('Arrow') && selectedAnnotation.value) {
    e.preventDefault()
    const step = e.shiftKey ? 2 : 0.4
    const a = scene.value.annotations.find((x) => x.id === selectedAnnotation.value)
    if (!a) return
    if (e.key === 'ArrowLeft') a.x -= step
    if (e.key === 'ArrowRight') a.x += step
    if (e.key === 'ArrowUp') a.y -= step
    if (e.key === 'ArrowDown') a.y += step
  }
}
</script>

<template>
  <div class="flex h-full flex-col">
    <EditorToolbar />
    <div class="flex min-h-0 flex-1">
      <EditorSidebar />
      <StageView class="flex-1" />
    </div>

    <!-- offscreen 1:1 copy used for rasterising -->
    <div
      aria-hidden="true"
      style="position: fixed; top: 0; left: -100000px; pointer-events: none; z-index: -1"
    >
      <div ref="exportRoot">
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
          :transparent-bg="store.exportSettings.transparent && store.exportSettings.format === 'png'"
        />
      </div>

      <!-- background / foreground split, mounted only while a video export is
           running — the exporter rasterises each one and moves them apart -->
      <template v-if="motion.staging">
        <!-- function refs, not `ref="…"`: they are assigned during patch, so
             the store's `await nextTick()` is enough to see them -->
        <div :ref="(el) => (motion.bgLayerEl = el as HTMLElement | null)">
          <SceneRenderer v-bind="layerProps" layer="bg" />
        </div>
        <div :ref="(el) => (motion.fgLayerEl = el as HTMLElement | null)">
          <SceneRenderer v-bind="layerProps" layer="fg" />
        </div>
      </template>
    </div>

    <ToastHost />
  </div>
</template>
