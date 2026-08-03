<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { Upload } from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import { readFileAsDataUrl } from '@/lib/utils'
import type { WatermarkPosition } from '@/types'
import PanelSection from '@/components/ui/PanelSection.vue'
import SliderField from '@/components/ui/SliderField.vue'
import ColorField from '@/components/ui/ColorField.vue'
import SegmentedField from '@/components/ui/SegmentedField.vue'
import SwitchField from '@/components/ui/SwitchField.vue'

const store = useEditorStore()
const { scene } = storeToRefs(store)

const POSITIONS: WatermarkPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'center',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
]

const logoInput = ref<HTMLInputElement | null>(null)
async function onLogo(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  scene.value.watermark.imageSrc = await readFileAsDataUrl(f)
  scene.value.watermark.type = 'image'
  ;(e.target as HTMLInputElement).value = ''
}
</script>

<template>
  <PanelSection title="标题文字">
    <SwitchField v-model="scene.caption.enabled" label="在画布上加标题" />
    <template v-if="scene.caption.enabled">
      <input v-model="scene.caption.title" class="input" placeholder="主标题" />
      <input v-model="scene.caption.subtitle" class="input" placeholder="副标题（可留空）" />
      <SegmentedField
        v-model="scene.caption.position"
        label="位置"
        :options="[
          { value: 'top', label: '顶部' },
          { value: 'bottom', label: '底部' },
        ]"
      />
      <SegmentedField
        v-model="scene.caption.align"
        label="对齐"
        :options="[
          { value: 'left', label: '左' },
          { value: 'center', label: '中' },
          { value: 'right', label: '右' },
        ]"
      />
      <SliderField v-model="scene.caption.titleSize" label="主标题字号" :min="14" :max="90" unit="px" />
      <SliderField v-model="scene.caption.subtitleSize" label="副标题字号" :min="10" :max="48" unit="px" />
      <SliderField v-model="scene.caption.fontWeight" label="字重" :min="300" :max="900" :step="100" />
      <SliderField v-model="scene.caption.gap" label="与图间距" :min="0" :max="120" unit="px" />
      <ColorField v-model="scene.caption.color" label="主标题颜色" />
      <ColorField v-model="scene.caption.subtitleColor" label="副标题颜色" allow-alpha />
    </template>
  </PanelSection>

  <PanelSection title="水印">
    <SwitchField v-model="scene.watermark.enabled" label="启用水印" />
    <template v-if="scene.watermark.enabled">
      <SegmentedField
        v-model="scene.watermark.type"
        :options="[
          { value: 'text', label: '文字' },
          { value: 'image', label: 'Logo' },
        ]"
      />
      <input
        v-if="scene.watermark.type === 'text'"
        v-model="scene.watermark.text"
        class="input"
        placeholder="yoursite.com"
      />
      <template v-else>
        <button class="btn btn-soft btn-sm w-full" @click="logoInput?.click()">
          <Upload :size="13" /> 上传 Logo
        </button>
        <input ref="logoInput" type="file" accept="image/*" class="hidden" @change="onLogo" />
      </template>

      <SwitchField v-model="scene.watermark.tiled" label="平铺满屏" hint="防盗图更彻底" />

      <div v-if="!scene.watermark.tiled">
        <div class="field-label mb-1.5">位置</div>
        <div class="grid w-fit grid-cols-3 gap-1">
          <button
            v-for="p in POSITIONS"
            :key="p"
            class="h-6 w-8 rounded-[5px] transition-colors"
            :style="{
              background:
                scene.watermark.position === p ? 'var(--color-brand-500)' : 'var(--app-panel-2)',
              border: '1px solid var(--app-border)',
            }"
            @click="scene.watermark.position = p"
          />
        </div>
      </div>

      <SliderField v-model="scene.watermark.size" label="大小" :min="8" :max="80" unit="px" />
      <SliderField v-model="scene.watermark.opacity" label="不透明度" :min="5" :max="100" unit="%" />
      <SliderField v-model="scene.watermark.margin" label="边距" :min="0" :max="120" unit="px" />
      <SliderField v-model="scene.watermark.rotate" label="旋转" :min="-90" :max="90" unit="°" :reset="0" />
      <ColorField v-if="scene.watermark.type === 'text'" v-model="scene.watermark.color" label="颜色" />
    </template>
  </PanelSection>
</template>
