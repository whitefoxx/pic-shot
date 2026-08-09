<script setup lang="ts">
import { computed } from 'vue'
import type { Watermark } from '@/types'

const props = defineProps<{ watermark: Watermark; canvasW: number }>()

const k = computed(() => props.canvasW / 1000)

const anchor = computed(() => {
  // 'center' is the only single-word position — treat it as middle-center
  const parts = props.watermark.position.split('-')
  const [v, h] = parts.length === 1 ? ['middle', 'center'] : parts
  const m = `${props.watermark.margin * k.value}px`
  const style: Record<string, string> = {}
  if (v === 'top') style.top = m
  else if (v === 'bottom') style.bottom = m
  else {
    style.top = '50%'
  }
  if (h === 'left') style.left = m
  else if (h === 'right') style.right = m
  else style.left = '50%'

  const tx = h === 'center' ? '-50%' : '0'
  const ty = v === 'middle' ? '-50%' : '0'
  style.transform = `translate(${tx}, ${ty}) rotate(${props.watermark.rotate}deg)`
  return style
})
</script>

<template>
  <template v-if="watermark.enabled">
    <!-- tiled -->
    <div
      v-if="watermark.tiled"
      class="pointer-events-none absolute inset-0 flex flex-wrap content-center items-center justify-center overflow-hidden"
      :style="{ opacity: watermark.opacity / 100, transform: `rotate(${watermark.rotate - 20}deg) scale(1.4)`, gap: `${60 * k}px` }"
    >
      <template v-for="i in 24" :key="i">
        <img
          v-if="watermark.type === 'image' && watermark.imageSrc"
          :src="watermark.imageSrc"
          alt=""
          :style="{ height: `${watermark.size * k}px` }"
        />
        <span
          v-else
          class="font-semibold whitespace-nowrap"
          :style="{ color: watermark.color, fontSize: `${watermark.size * k}px` }"
        >
          {{ watermark.text }}
        </span>
      </template>
    </div>

    <!-- single anchored mark -->
    <div
      v-else
      class="pointer-events-none absolute"
      :style="{ ...anchor, opacity: watermark.opacity / 100 }"
    >
      <img
        v-if="watermark.type === 'image' && watermark.imageSrc"
        :src="watermark.imageSrc"
        alt=""
        :style="{ height: `${watermark.size * k}px` }"
      />
      <span
        v-else
        class="font-semibold whitespace-nowrap"
        :style="{
          color: watermark.color,
          fontSize: `${watermark.size * k}px`,
          textShadow: `0 ${1 * k}px ${4 * k}px rgba(0,0,0,.3)`,
        }"
      >
        {{ watermark.text }}
      </span>
    </div>
  </template>
</template>
