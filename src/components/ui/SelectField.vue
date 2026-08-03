<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'

defineProps<{ label?: string; options: { value: string; label: string }[] }>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <div>
    <div v-if="label" class="field-label mb-1.5">{{ label }}</div>
    <div class="relative">
      <select v-model="model" class="input cursor-pointer appearance-none pr-7">
        <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
      <ChevronDown
        :size="14"
        class="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2"
        style="color: var(--app-text-faint)"
      />
    </div>
  </div>
</template>
