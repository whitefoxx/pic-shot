<script setup lang="ts">
import { CheckCircle2, Info, XCircle } from 'lucide-vue-next'
import { useToast } from '@/composables/useToast'

const { toasts } = useToast()
const ICONS = { ok: CheckCircle2, err: XCircle, info: Info }
const COLORS = { ok: '#22c55e', err: '#ef4444', info: 'var(--color-brand-400)' }
</script>

<template>
  <div class="pointer-events-none fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2">
    <TransitionGroup name="fade">
      <div
        v-for="t in toasts"
        :key="t.id"
        class="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-[13px] shadow-lg backdrop-blur"
        style="background: var(--app-panel); border: 1px solid var(--app-border); color: var(--app-text)"
      >
        <component :is="ICONS[t.tone]" :size="15" :color="COLORS[t.tone]" />
        {{ t.text }}
      </div>
    </TransitionGroup>
  </div>
</template>
