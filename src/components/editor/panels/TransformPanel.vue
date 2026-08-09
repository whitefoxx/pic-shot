<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { RotateCcw } from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import PanelSection from '@/components/ui/PanelSection.vue'
import SliderField from '@/components/ui/SliderField.vue'
import ColorField from '@/components/ui/ColorField.vue'
import SegmentedField from '@/components/ui/SegmentedField.vue'

const store = useEditorStore()
const { scene } = storeToRefs(store)

const TILTS: { label: string; x: number; y: number; r: number }[] = [
  { label: '正视', x: 0, y: 0, r: 0 },
  { label: '左倾', x: 6, y: 14, r: -2 },
  { label: '右倾', x: 6, y: -14, r: 2 },
  { label: '仰视', x: -14, y: 0, r: 0 },
  { label: '俯视', x: 16, y: 0, r: 0 },
  { label: '斜置', x: 12, y: 18, r: -6 },
]

function applyTilt(t: (typeof TILTS)[number]) {
  scene.value.transform.tiltX = t.x
  scene.value.transform.tiltY = t.y
  scene.value.transform.rotate = t.r
}

function resetTransform() {
  Object.assign(scene.value.transform, {
    scale: 100,
    offsetX: 0,
    offsetY: 0,
    rotate: 0,
    tiltX: 0,
    tiltY: 0,
  })
}
</script>

<template>
  <PanelSection title="布局">
    <SliderField v-model="scene.transform.padding" label="外边距" :min="0" :max="40" unit="%" :reset="9" />
    <SliderField v-model="scene.transform.radius" label="圆角" :min="0" :max="60" unit="px" :reset="12" />
    <SliderField v-model="scene.transform.scale" label="缩放" :min="20" :max="200" unit="%" :reset="100" />
    <div class="grid grid-cols-2 gap-2">
      <SliderField v-model="scene.transform.offsetX" label="水平位移" :min="-50" :max="50" :step="0.5" unit="%" :reset="0" />
      <SliderField v-model="scene.transform.offsetY" label="垂直位移" :min="-50" :max="50" :step="0.5" unit="%" :reset="0" />
    </div>
    <p class="text-[11.5px]" style="color: var(--app-text-faint)">在画布上直接拖动图像也能改位置。</p>
  </PanelSection>

  <PanelSection title="3D 变换">
    <div class="grid grid-cols-3 gap-1.5">
      <button
        v-for="t in TILTS"
        :key="t.label"
        class="btn btn-soft btn-sm !px-1 !text-[11.5px]"
        @click="applyTilt(t)"
      >
        {{ t.label }}
      </button>
    </div>
    <SliderField v-model="scene.transform.rotate" label="平面旋转" :min="-45" :max="45" :step="0.5" unit="°" :reset="0" />
    <SliderField v-model="scene.transform.tiltX" label="俯仰 X" :min="-45" :max="45" unit="°" :reset="0" />
    <SliderField v-model="scene.transform.tiltY" label="偏转 Y" :min="-45" :max="45" unit="°" :reset="0" />
    <SliderField v-model="scene.transform.perspective" label="透视距离" :min="400" :max="4000" :step="50" unit="px" :reset="1400" />
    <button class="btn btn-soft btn-sm w-full" @click="resetTransform">
      <RotateCcw :size="13" /> 重置变换
    </button>
  </PanelSection>

  <PanelSection title="阴影">
    <SegmentedField
      :model-value="scene.shadow.preset"
      :options="[
        { value: 'none', label: '无' },
        { value: 'soft', label: '柔和' },
        { value: 'medium', label: '中等' },
        { value: 'hard', label: '硬边' },
        { value: 'glow', label: '发光' },
        { value: 'long', label: '长投' },
      ]"
      @update:model-value="store.applyShadowPreset($event as never)"
    />
    <SliderField v-model="scene.shadow.blur" label="模糊" :min="0" :max="200" :reset="60" />
    <SliderField v-model="scene.shadow.spread" label="扩散" :min="-40" :max="60" :reset="0" />
    <SliderField v-model="scene.shadow.opacity" label="浓度" :min="0" :max="100" unit="%" :reset="40" />
    <div class="grid grid-cols-2 gap-2">
      <SliderField v-model="scene.shadow.x" label="水平" :min="-120" :max="120" :reset="0" />
      <SliderField v-model="scene.shadow.y" label="垂直" :min="-120" :max="120" :reset="24" />
    </div>
    <ColorField v-model="scene.shadow.color" label="阴影颜色" />
    <SliderField
      v-model="scene.shadow.reflection"
      label="倒影"
      :min="0"
      :max="80"
      unit="%"
      :reset="0"
    />
    <p
      v-if="scene.shadow.reflection > 0"
      class="text-[11.5px] leading-relaxed"
      style="color: var(--app-text-faint)"
    >
      画布会自动在下方留出倒影的空间。
    </p>
  </PanelSection>

  <PanelSection title="描边与内衬">
    <SliderField v-model="scene.transform.inset" label="内衬厚度" :min="0" :max="8" :step="0.1" unit="%" :reset="0" />
    <ColorField v-if="scene.transform.inset > 0" v-model="scene.transform.insetColor" label="内衬颜色" allow-alpha />
    <SliderField v-model="scene.transform.borderWidth" label="外描边" :min="0" :max="20" unit="px" :reset="0" />
    <ColorField v-if="scene.transform.borderWidth > 0" v-model="scene.transform.borderColor" label="描边颜色" allow-alpha />
  </PanelSection>
</template>
