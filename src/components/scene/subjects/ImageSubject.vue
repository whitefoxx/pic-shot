<script setup lang="ts">
import { computed } from 'vue'
import type { ImageSubject } from '@/types'

const props = defineProps<{ image: ImageSubject; width: number; height: number }>()

const filter = computed(() => {
  const i = props.image
  const parts: string[] = []
  if (i.brightness !== 100) parts.push(`brightness(${i.brightness}%)`)
  if (i.contrast !== 100) parts.push(`contrast(${i.contrast}%)`)
  if (i.saturation !== 100) parts.push(`saturate(${i.saturation}%)`)
  if (i.grayscale) parts.push(`grayscale(${i.grayscale}%)`)
  if (i.blur) parts.push(`blur(${i.blur}px)`)
  return parts.join(' ') || undefined
})

const transform = computed(() => {
  const t: string[] = []
  if (props.image.flipX) t.push('scaleX(-1)')
  if (props.image.flipY) t.push('scaleY(-1)')
  return t.join(' ') || undefined
})

const inner = computed(() => {
  const c = props.image.crop
  if (!c) {
    return {
      width: '100%',
      height: '100%',
      left: '0',
      top: '0',
    }
  }
  return {
    width: `${100 / c.w}%`,
    height: `${100 / c.h}%`,
    left: `${(-c.x / c.w) * 100}%`,
    top: `${(-c.y / c.h) * 100}%`,
  }
})
</script>

<template>
  <div
    class="relative overflow-hidden"
    :style="{ width: `${width}px`, height: `${height}px` }"
  >
    <img
      v-if="image.src"
      :src="image.src"
      alt=""
      draggable="false"
      class="absolute block object-cover"
      :style="{ ...inner, filter, transform }"
    />
    <div
      v-else
      class="flex h-full w-full items-center justify-center text-sm"
      style="background: #14161c; color: #6b7285"
    >
      还没有图片
    </div>
  </div>
</template>
