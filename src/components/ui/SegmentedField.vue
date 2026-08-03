<script setup lang="ts">
defineProps<{
  label?: string
  options: { value: string; label: string; icon?: unknown }[]
  size?: 'sm' | 'md'
}>()

const model = defineModel<string>({ required: true })
</script>

<template>
  <div>
    <div v-if="label" class="field-label mb-1.5">{{ label }}</div>
    <div
      class="grid gap-0.5 rounded-lg p-0.5"
      :style="{
        background: 'var(--app-panel-2)',
        border: '1px solid var(--app-border)',
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }"
    >
      <button
        v-for="o in options"
        :key="o.value"
        class="flex items-center justify-center gap-1 rounded-[6px] py-1.5 text-[12px] font-medium transition-all duration-150"
        :style="
          model === o.value
            ? { background: 'var(--app-active)', color: 'var(--app-text)' }
            : { color: 'var(--app-text-dim)' }
        "
        @click="model = o.value"
      >
        <component :is="o.icon" v-if="o.icon" :size="13" />
        <span class="truncate">{{ o.label }}</span>
      </button>
    </div>
  </div>
</template>
