<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ label?: string; swatches?: string[]; allowAlpha?: boolean }>()
const model = defineModel<string>({ required: true })

const DEFAULT_SWATCHES = [
  '#ffffff',
  '#e5e7eb',
  '#94a3b8',
  '#0f172a',
  '#000000',
  '#ef4444',
  '#f59e0b',
  '#22c55e',
  '#06b6d4',
  '#6366f1',
  '#a855f7',
  '#ec4899',
]

const list = computed(() => props.swatches ?? DEFAULT_SWATCHES)

/** <input type=color> only accepts #rrggbb */
const hex = computed({
  get() {
    const v = model.value || '#000000'
    if (v.startsWith('#')) return v.slice(0, 7)
    const m = v.match(/[\d.]+/g)
    if (m && m.length >= 3) {
      return (
        '#' +
        m
          .slice(0, 3)
          .map((n) => Math.round(Number(n)).toString(16).padStart(2, '0'))
          .join('')
      )
    }
    return '#000000'
  },
  set(v: string) {
    model.value = v
  },
})
</script>

<template>
  <div>
    <div v-if="label" class="field-label mb-1.5">{{ label }}</div>
    <div class="flex items-center gap-1.5">
      <div
        class="checkerboard relative h-8 w-8 shrink-0 overflow-hidden rounded-lg"
        style="border: 1px solid var(--app-border-strong)"
      >
        <div class="absolute inset-0" :style="{ background: model }" />
        <input
          v-model="hex"
          type="color"
          class="absolute inset-0 h-full w-full opacity-0"
          :title="model"
        />
      </div>
      <input
        v-model="model"
        class="input font-mono text-[12px]"
        spellcheck="false"
        :placeholder="allowAlpha ? 'rgba(0,0,0,.5)' : '#000000'"
      />
    </div>
    <div class="mt-1.5 flex flex-wrap gap-1">
      <button
        v-for="c in list"
        :key="c"
        class="h-4.5 w-4.5 rounded-[5px] transition-transform hover:scale-115"
        :style="{
          background: c,
          border: '1px solid var(--app-border-strong)',
          outline: model === c ? '2px solid var(--color-brand-500)' : 'none',
          outlineOffset: '1px',
        }"
        @click="model = c"
      />
    </div>
  </div>
</template>
