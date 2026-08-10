<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { RouterLink } from 'vue-router'
import {
  ChevronLeft,
  ClipboardCopy,
  Download,
  Moon,
  Redo2,
  RotateCcw,
  Sun,
  Undo2,
} from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import { useExporter } from '@/composables/useExporter'
import { useTheme } from '@/composables/useTheme'
import { TOOLS } from '@/lib/tools'
import WebMcpStatus from './WebMcpStatus.vue'

const store = useEditorStore()
const { scene, canUndo, canRedo, isExporting } = storeToRefs(store)
const { download, copy } = useExporter()
const { isDark, toggle } = useTheme()

function reset() {
  if (window.confirm('清空当前画布，回到默认设置？')) store.resetScene()
}
</script>

<template>
  <header
    class="flex h-13 shrink-0 items-center gap-2 px-3"
    style="background: var(--app-panel); border-bottom: 1px solid var(--app-border)"
  >
    <RouterLink to="/" class="btn btn-ghost btn-sm !px-1.5" title="返回首页">
      <ChevronLeft :size="17" />
    </RouterLink>

    <RouterLink to="/" class="flex items-center gap-2 pr-1">
      <img src="/favicon.svg" alt="" class="h-6 w-6" />
      <span class="text-[14px] font-semibold tracking-tight">PicShot</span>
    </RouterLink>

    <span class="mx-1 h-5 w-px" style="background: var(--app-border)" />

    <!-- tool switcher -->
    <nav class="flex items-center gap-0.5">
      <RouterLink
        v-for="t in TOOLS"
        :key="t.id"
        :to="`/editor/${t.id}`"
        class="btn btn-sm"
        :class="scene.tool === t.id ? 'btn-soft' : 'btn-ghost'"
        :style="
          scene.tool === t.id
            ? { borderColor: 'var(--color-brand-500)', color: 'var(--app-text)' }
            : {}
        "
      >
        <component :is="t.icon" :size="14" />
        <span class="hidden lg:inline">{{ t.name }}</span>
      </RouterLink>
    </nav>

    <div class="flex-1" />

    <button class="btn btn-ghost btn-sm !px-2" :disabled="!canUndo" title="撤销 ⌘Z" @click="store.undo()">
      <Undo2 :size="15" />
    </button>
    <button class="btn btn-ghost btn-sm !px-2" :disabled="!canRedo" title="重做 ⌘⇧Z" @click="store.redo()">
      <Redo2 :size="15" />
    </button>
    <button class="btn btn-ghost btn-sm !px-2" title="重置" @click="reset">
      <RotateCcw :size="15" />
    </button>
    <button class="btn btn-ghost btn-sm !px-2" title="切换明暗" @click="toggle">
      <component :is="isDark ? Sun : Moon" :size="15" />
    </button>

    <WebMcpStatus />

    <span class="mx-1 h-5 w-px" style="background: var(--app-border)" />

    <button class="btn btn-soft btn-md" :disabled="isExporting" title="复制到剪贴板" @click="copy">
      <ClipboardCopy :size="15" />
      <span class="hidden xl:inline">复制</span>
    </button>
    <button class="btn btn-primary btn-md" :disabled="isExporting" @click="download">
      <Download :size="15" />
      {{ isExporting ? '生成中…' : '导出' }}
    </button>
  </header>
</template>
