<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label?: string
    min?: number
    max?: number
    step?: number
    unit?: string
    reset?: number
    disabled?: boolean
  }>(),
  { min: 0, max: 100, step: 1, unit: '' },
)

const model = defineModel<number>({ required: true })

const pct = computed(() => ((model.value - props.min) / (props.max - props.min)) * 100)
const track = computed(
  () =>
    `linear-gradient(90deg, var(--color-brand-500) 0 ${pct.value}%, var(--app-border-strong) ${pct.value}% 100%)`,
)

function onReset() {
  if (props.reset !== undefined) model.value = props.reset
}
</script>

<template>
  <div class="group" :class="disabled && 'pointer-events-none opacity-40'">
    <div v-if="label" class="mb-1 flex items-baseline justify-between">
      <span class="field-label cursor-pointer" @dblclick="onReset">{{ label }}</span>
      <span class="font-mono text-[11px] tabular-nums" style="color: var(--app-text-dim)">
        {{ Number.isInteger(model) ? model : model.toFixed(2) }}{{ unit }}
      </span>
    </div>
    <input
      v-model.number="model"
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :style="{ '--track': track }"
      @dblclick="onReset"
    />
  </div>
</template>
