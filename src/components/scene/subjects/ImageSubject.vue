<script setup lang="ts">
import { computed } from 'vue'
import type { ImageSubject } from '@/types'
import { pixelatedSrc } from '@/lib/pixelate'

const props = defineProps<{
  image: ImageSubject
  width: number
  height: number
  /** when set, render a baked low-res copy for mosaic redaction */
  pixelBlocks?: number
}>()

/** falls back to the original until the baked copy is ready */
const src = computed(() => {
  if (!props.pixelBlocks) return props.image.src
  return pixelatedSrc(props.image.src, props.pixelBlocks) || props.image.src
})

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

// flip the cropped viewport, not the enlarged source image — flipping the img
// itself would slide a different region of the original under the crop window
const flip = computed(() => {
  const t: string[] = []
  if (props.image.flipX) t.push('scaleX(-1)')
  if (props.image.flipY) t.push('scaleY(-1)')
  return t.join(' ') || undefined
})

const inner = computed(() => {
  const c = props.image.crop
  if (!c) return { width: '100%', height: '100%', left: '0', top: '0' }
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
    :style="{ width: `${width}px`, height: `${height}px`, transform: flip }"
  >
    <img
      v-if="src"
      :src="src"
      alt=""
      draggable="false"
      class="absolute block object-cover"
      :style="{
        ...inner,
        // a cropped image is deliberately larger than its box; the CSS reset's
        // `img { max-width: 100% }` would otherwise clamp it and skew the crop
        maxWidth: 'none',
        maxHeight: 'none',
        filter,
        imageRendering: pixelBlocks ? 'pixelated' : undefined,
      }"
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
