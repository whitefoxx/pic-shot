<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { ClipboardCopy, Download, ExternalLink } from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import { useExporter } from '@/composables/useExporter'
import PanelSection from '@/components/ui/PanelSection.vue'
import SegmentedField from '@/components/ui/SegmentedField.vue'
import SliderField from '@/components/ui/SliderField.vue'
import SwitchField from '@/components/ui/SwitchField.vue'

const store = useEditorStore()
const { exportSettings, canvasSize, isExporting } = storeToRefs(store)
const { download, copy, preview } = useExporter()

const outSize = computed(() => ({
  w: Math.round(canvasSize.value.w * exportSettings.value.scale),
  h: Math.round(canvasSize.value.h * exportSettings.value.scale),
}))

const SCALES = [1, 2, 3, 4]
</script>

<template>
  <PanelSection title="导出">
    <SegmentedField
      v-model="exportSettings.format"
      label="格式"
      :options="[
        { value: 'png', label: 'PNG' },
        { value: 'jpeg', label: 'JPG' },
        { value: 'webp', label: 'WebP' },
      ]"
    />

    <div>
      <div class="field-label mb-1.5">倍率</div>
      <div class="grid grid-cols-4 gap-1.5">
        <button
          v-for="s in SCALES"
          :key="s"
          class="btn btn-soft btn-sm"
          :style="
            exportSettings.scale === s
              ? { borderColor: 'var(--color-brand-500)', background: 'var(--app-active)' }
              : {}
          "
          @click="exportSettings.scale = s"
        >
          {{ s }}×
        </button>
      </div>
    </div>

    <SliderField
      v-if="exportSettings.format !== 'png'"
      v-model="exportSettings.quality"
      label="画质"
      :min="40"
      :max="100"
      unit="%"
      :reset="92"
    />

    <SwitchField
      v-if="exportSettings.format === 'png'"
      v-model="exportSettings.transparent"
      label="透明背景"
      hint="忽略背景层，只导出主体"
    />

    <div>
      <div class="field-label mb-1.5">文件名</div>
      <input v-model="exportSettings.fileName" class="input" placeholder="picshot" />
    </div>

    <div
      class="rounded-lg px-2.5 py-2 font-mono text-[11.5px]"
      style="background: var(--app-panel-2); color: var(--app-text-dim)"
    >
      输出 {{ outSize.w }} × {{ outSize.h }} px
    </div>

    <button class="btn btn-primary btn-md w-full" :disabled="isExporting" @click="download">
      <Download :size="15" />
      {{ isExporting ? '正在生成…' : '下载图片' }}
    </button>
    <div class="grid grid-cols-2 gap-1.5">
      <button class="btn btn-soft btn-sm" :disabled="isExporting" @click="copy">
        <ClipboardCopy :size="13" /> 复制
      </button>
      <button class="btn btn-soft btn-sm" :disabled="isExporting" @click="preview">
        <ExternalLink :size="13" /> 新标签打开
      </button>
    </div>
    <p class="text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
      所有处理都在你的浏览器里完成，图片不会上传到任何服务器。
    </p>
  </PanelSection>
</template>
