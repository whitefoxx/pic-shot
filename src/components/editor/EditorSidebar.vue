<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import {
  AppWindow,
  Code2,
  Crop,
  Download,
  Image as ImageIcon,
  Film,
  Move3d,
  Palette,
  PenLine,
  QrCode,
  Sparkles,
  MessageSquare,
  Type,
} from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import SubjectPanel from './panels/SubjectPanel.vue'
import TemplatesPanel from './panels/TemplatesPanel.vue'
import BackgroundPanel from './panels/BackgroundPanel.vue'
import FramePanel from './panels/FramePanel.vue'
import TransformPanel from './panels/TransformPanel.vue'
import AnnotatePanel from './panels/AnnotatePanel.vue'
import TextPanel from './panels/TextPanel.vue'
import CanvasPanel from './panels/CanvasPanel.vue'
import MotionPanel from './panels/MotionPanel.vue'
import ExportPanel from './panels/ExportPanel.vue'

const store = useEditorStore()
const { scene, activePanel } = storeToRefs(store)

const subjectIcon = computed(() => {
  switch (scene.value.subjectKind) {
    case 'code':
      return Code2
    case 'social':
      return MessageSquare
    case 'qr':
      return QrCode
    default:
      return ImageIcon
  }
})

const subjectLabel = computed(() => {
  switch (scene.value.subjectKind) {
    case 'code':
      return '代码'
    case 'social':
      return '内容'
    case 'qr':
      return '二维码'
    case 'none':
      return '内容'
    default:
      return '图片'
  }
})

const TABS = computed(() => [
  { id: 'subject', label: subjectLabel.value, icon: subjectIcon.value, comp: SubjectPanel },
  { id: 'templates', label: '风格', icon: Sparkles, comp: TemplatesPanel },
  { id: 'background', label: '背景', icon: Palette, comp: BackgroundPanel },
  { id: 'frame', label: '外壳', icon: AppWindow, comp: FramePanel },
  { id: 'transform', label: '变换', icon: Move3d, comp: TransformPanel },
  { id: 'annotate', label: '标注', icon: PenLine, comp: AnnotatePanel },
  { id: 'text', label: '文字', icon: Type, comp: TextPanel },
  { id: 'canvas', label: '画布', icon: Crop, comp: CanvasPanel },
  { id: 'motion', label: '动效', icon: Film, comp: MotionPanel },
  { id: 'export', label: '导出', icon: Download, comp: ExportPanel },
])

const active = computed(() => TABS.value.find((t) => t.id === activePanel.value) ?? TABS.value[0])
</script>

<template>
  <div class="flex h-full">
    <!-- icon rail -->
    <nav
      class="flex w-[58px] shrink-0 flex-col items-center gap-0.5 py-2"
      style="background: var(--app-panel); border-right: 1px solid var(--app-border)"
    >
      <button
        v-for="t in TABS"
        :key="t.id"
        class="flex w-[46px] flex-col items-center gap-1 rounded-xl py-2 transition-colors"
        :style="
          activePanel === t.id
            ? { background: 'var(--app-active)', color: 'var(--app-text)' }
            : { color: 'var(--app-text-faint)' }
        "
        @click="activePanel = t.id"
      >
        <component :is="t.icon" :size="17" />
        <span class="text-[10px] leading-none">{{ t.label }}</span>
      </button>
    </nav>

    <!-- panel -->
    <div
      class="scroll-thin w-[286px] shrink-0 overflow-y-auto"
      style="background: var(--app-panel); border-right: 1px solid var(--app-border)"
    >
      <component :is="active.comp" :key="active.id" />
    </div>
  </div>
</template>
