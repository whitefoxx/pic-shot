<script setup lang="ts">
/**
 * Owns the editor's WebMCP registration *and* the badge that surfaces it.
 *
 * Keeping both here means the tools live exactly as long as the editor chrome
 * does, with no plumbing between the view and the toolbar — and the badge lists
 * the real registry rather than a hand-maintained copy that can drift.
 */
import { computed, ref } from 'vue'
import { onClickOutside } from '@vueuse/core'
import { Bot, X } from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import { useMotionStore } from '@/stores/motion'
import { useExporter } from '@/composables/useExporter'
import { useWebMcp } from '@/composables/useWebMcp'
import { buildEditorTools } from '@/lib/webmcp'

const editor = useEditorStore()
const motion = useMotionStore()
const exporter = useExporter()

const { supported, tools, result } = useWebMcp(() => buildEditorTools({ editor, motion, exporter }))

const open = ref(false)
const panel = ref<HTMLElement | null>(null)
onClickOutside(panel, () => (open.value = false))

const count = computed(() => result.value?.registered.length ?? tools.value.length)
const readOnlyCount = computed(() => tools.value.filter((t) => t.readOnly).length)
</script>

<template>
  <div v-if="supported" ref="panel" class="relative">
    <button
      class="btn btn-soft btn-sm !px-2"
      :title="`这个页面向 AI agent 暴露了 ${count} 个可调用工具`"
      @click="open = !open"
    >
      <Bot :size="15" style="color: var(--color-brand-500)" />
      <span class="hidden xl:inline">AI 可控</span>
      <span class="font-mono text-[11px] tabular-nums" style="color: var(--app-text-dim)">
        {{ count }}
      </span>
    </button>

    <div
      v-if="open"
      class="scroll-thin absolute right-0 z-50 mt-2 max-h-[70vh] w-[380px] overflow-y-auto rounded-xl p-3 shadow-2xl"
      style="background: var(--app-panel); border: 1px solid var(--app-border)"
    >
      <div class="mb-2 flex items-start justify-between gap-2">
        <div>
          <div class="text-[13px] font-semibold" style="color: var(--app-text)">
            WebMCP · {{ count }} 个工具
          </div>
          <div class="mt-0.5 text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
            这个页面把编辑器的能力注册成了 AI agent 可以直接调用的工具，agent
            不用去点按钮就能改图、加标注、导出。其中 {{ readOnlyCount }} 个是只读的。
          </div>
        </div>
        <button class="btn btn-ghost btn-sm !px-1" @click="open = false">
          <X :size="13" />
        </button>
      </div>

      <ul class="space-y-1">
        <li
          v-for="t in tools"
          :key="t.name"
          class="rounded-lg px-2 py-1.5"
          style="background: var(--app-panel-2)"
        >
          <div class="flex items-baseline gap-2">
            <code class="font-mono text-[11.5px]" style="color: var(--color-brand-500)">
              {{ t.name }}
            </code>
            <span class="truncate text-[11.5px]" style="color: var(--app-text-dim)">
              {{ t.title }}
            </span>
            <span
              v-if="t.readOnly"
              class="ml-auto shrink-0 rounded px-1 text-[10px]"
              style="background: var(--app-active); color: var(--app-text-faint)"
            >
              只读
            </span>
          </div>
        </li>
      </ul>

      <p v-if="result?.failed.length" class="mt-2 text-[11px] leading-relaxed" style="color: #f87171">
        {{ result.failed.length }} 个工具注册失败：{{ result.failed.map((f) => f.name).join(', ') }}
      </p>
    </div>
  </div>
</template>
