<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { ArrowLeftRight } from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import { RATIO_GROUPS, RATIO_PRESETS } from '@/lib/canvasSizes'
import PanelSection from '@/components/ui/PanelSection.vue'
import SliderField from '@/components/ui/SliderField.vue'

const store = useEditorStore()
const { scene, canvasSize } = storeToRefs(store)
const group = ref(RATIO_GROUPS[0])

function pick(id: string) {
  const r = RATIO_PRESETS.find((x) => x.id === id)
  if (!r) return
  scene.value.canvas.ratioId = id
  scene.value.canvas.mode = id === 'auto' ? 'auto' : 'ratio'
  if (r.w) {
    scene.value.canvas.width = r.w
    scene.value.canvas.height = r.h
  }
}

function goCustom() {
  scene.value.canvas.mode = 'custom'
  scene.value.canvas.width = canvasSize.value.w
  scene.value.canvas.height = canvasSize.value.h
}

function swap() {
  const { width, height } = scene.value.canvas
  scene.value.canvas.width = height
  scene.value.canvas.height = width
  scene.value.canvas.mode = 'custom'
}
</script>

<template>
  <PanelSection title="画布尺寸">
    <div class="flex gap-1">
      <button
        v-for="g in RATIO_GROUPS"
        :key="g"
        class="rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors"
        :style="
          group === g
            ? { background: 'var(--app-active)', color: 'var(--app-text)' }
            : { color: 'var(--app-text-faint)' }
        "
        @click="group = g"
      >
        {{ g }}
      </button>
    </div>
    <div class="grid grid-cols-2 gap-1.5">
      <button
        v-for="r in RATIO_PRESETS.filter((x) => x.group === group)"
        :key="r.id"
        class="btn btn-soft !h-auto !justify-start !px-2 !py-1.5 !text-[11.5px]"
        :style="
          scene.canvas.mode !== 'custom' && scene.canvas.ratioId === r.id
            ? { borderColor: 'var(--color-brand-500)', background: 'var(--app-active)' }
            : {}
        "
        @click="pick(r.id)"
      >
        <span class="flex min-w-0 flex-col items-start">
          <span class="truncate">{{ r.name }}</span>
          <span class="font-mono text-[10px]" style="color: var(--app-text-faint)">
            {{ r.w ? `${r.w}×${r.h}` : (r.hint ?? '') }}
          </span>
        </span>
      </button>
    </div>

    <div class="pt-1">
      <div class="field-label mb-1.5">自定义</div>
      <div class="flex items-center gap-1.5">
        <input
          v-model.number="scene.canvas.width"
          type="number"
          class="input"
          @focus="goCustom"
          @input="scene.canvas.mode = 'custom'"
        />
        <button class="btn btn-ghost btn-sm !px-1" title="交换宽高" @click="swap">
          <ArrowLeftRight :size="13" />
        </button>
        <input
          v-model.number="scene.canvas.height"
          type="number"
          class="input"
          @focus="goCustom"
          @input="scene.canvas.mode = 'custom'"
        />
      </div>
      <button
        v-if="scene.canvas.mode === 'custom'"
        class="btn btn-ghost btn-sm mt-1.5 w-full"
        @click="pick('auto')"
      >
        回到自动尺寸
      </button>
    </div>

    <SliderField v-model="scene.canvas.radius" label="画布圆角" :min="0" :max="80" unit="px" :reset="0" />
  </PanelSection>
</template>
