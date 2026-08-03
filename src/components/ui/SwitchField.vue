<script setup lang="ts">
defineProps<{ label: string; hint?: string }>()
const model = defineModel<boolean>({ required: true })
</script>

<template>
  <button class="flex w-full items-center justify-between gap-3 py-0.5" @click="model = !model">
    <span class="text-left">
      <span class="block text-[13px]" style="color: var(--app-text)">{{ label }}</span>
      <span v-if="hint" class="block text-[11px]" style="color: var(--app-text-faint)">
        {{ hint }}
      </span>
    </span>
    <span
      class="relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200"
      :style="{
        background: model ? 'var(--color-brand-500)' : 'var(--app-border-strong)',
      }"
    >
      <span
        class="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200"
        :style="{ transform: model ? 'translateX(16px)' : 'none' }"
      />
    </span>
  </button>
</template>
