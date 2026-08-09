<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import type { CodeSubject } from '@/types'
import { highlightCode, tokenStyle, type HighlightResult } from '@/lib/highlighter'

const props = defineProps<{ code: CodeSubject; width: number }>()

const result = ref<HighlightResult | null>(null)

// grammar/theme loads are async — a slow early run must not overwrite a newer one
let runSeq = 0
watchEffect(async () => {
  const { code, lang, theme } = props.code
  const seq = ++runSeq
  let next: HighlightResult
  try {
    next = await highlightCode(code, lang, theme)
  } catch {
    next = { lines: code.split('\n').map((l) => [{ content: l, offset: 0 } as never]), fg: '#ddd', bg: '#151515' }
  }
  if (seq === runSeq) result.value = next
})

const bg = computed(() => result.value?.bg ?? '#151515')
const fg = computed(() => result.value?.fg ?? '#dddddd')
const isDark = computed(() => {
  const hex = bg.value.replace('#', '')
  if (hex.length < 6) return true
  const n = parseInt(hex.slice(0, 6), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return (r * 299 + g * 587 + b * 114) / 1000 < 128
})

const gutterWidth = computed(() => {
  const total = (result.value?.lines.length ?? 1) + props.code.startLine - 1
  return `${String(total).length + 0.5}ch`
})

const highlighted = computed(() => new Set(props.code.highlightLines))
</script>

<template>
  <div
    class="relative overflow-hidden"
    :style="{ width: `${width}px`, background: bg, color: fg }"
  >
    <!-- title bar -->
    <div
      v-if="code.showFileName"
      class="flex items-center gap-2.5"
      :style="{
        padding: `${code.padding * 0.5}px ${code.padding}px`,
        borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)'}`,
      }"
    >
      <span class="flex gap-1.5">
        <span
          v-for="c in ['#ff5f57', '#febc2e', '#28c840']"
          :key="c"
          class="h-2.5 w-2.5 rounded-full"
          :style="{ background: c }"
        />
      </span>
      <span
        class="truncate font-mono"
        :style="{ fontSize: `${code.fontSize * 0.82}px`, opacity: 0.62 }"
      >
        {{ code.fileName }}
      </span>
    </div>

    <div
      class="font-mono"
      :style="{
        padding: `${code.padding}px`,
        fontSize: `${code.fontSize}px`,
        lineHeight: code.lineHeight,
        tabSize: code.tabSize,
      }"
    >
      <div
        v-for="(line, i) in result?.lines ?? []"
        :key="i"
        class="flex"
        :style="
          highlighted.has(i + 1)
            ? {
                background: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)',
                boxShadow: `inset 2px 0 0 ${fg}`,
                marginInline: `-${code.padding}px`,
                paddingInline: `${code.padding}px`,
              }
            : undefined
        "
      >
        <span
          v-if="code.showLineNumbers"
          class="shrink-0 text-right select-none"
          :style="{ width: gutterWidth, marginRight: '1.4ch', opacity: 0.32 }"
        >
          {{ i + code.startLine }}
        </span>
        <span
          class="min-w-0"
          :style="{
            whiteSpace: code.wrap ? 'pre-wrap' : 'pre',
            wordBreak: code.wrap ? 'break-word' : 'normal',
          }"
        >
          <span v-for="(t, j) in line" :key="j" :style="tokenStyle(t)">{{ t.content }}</span>
          <span v-if="!line.length">&nbsp;</span>
        </span>
      </div>
    </div>
  </div>
</template>
