<script setup lang="ts">
import { ref } from 'vue'
import { ChevronDown } from 'lucide-vue-next'

withDefaults(defineProps<{ title: string; collapsible?: boolean; dense?: boolean }>(), {
  collapsible: true,
})

const open = ref(true)
</script>

<template>
  <section class="border-b" style="border-color: var(--app-border)">
    <button
      class="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition-colors"
      :class="collapsible ? 'cursor-pointer hover:bg-[var(--app-hover)]' : 'cursor-default'"
      @click="collapsible && (open = !open)"
    >
      <span class="text-[12px] font-semibold tracking-wide" style="color: var(--app-text)">
        {{ title }}
      </span>
      <ChevronDown
        v-if="collapsible"
        :size="14"
        class="transition-transform duration-200"
        :class="!open && '-rotate-90'"
        style="color: var(--app-text-faint)"
      />
    </button>
    <div v-show="open" class="px-3.5 pb-3.5" :class="dense ? 'space-y-2' : 'space-y-3'">
      <slot />
    </div>
  </section>
</template>
