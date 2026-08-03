<script setup lang="ts">
import { computed } from 'vue'
import type { Scene } from '@/types'
import { getDevice } from '@/lib/devices'
import { croppedNaturalSize } from '@/lib/image'
import { withAlpha } from '@/lib/utils'
import WindowFrame from './WindowFrame.vue'
import DeviceFrame from './DeviceFrame.vue'
import ImageSubject from './subjects/ImageSubject.vue'
import CodeSubject from './subjects/CodeSubject.vue'
import SocialSubject from './subjects/SocialSubject.vue'
import QrSubject from './subjects/QrSubject.vue'

const props = defineProps<{
  scene: Scene
  /** natural width of the subject content */
  width: number
  /** proportional unit for chrome sizing */
  u: number
  withShadow?: boolean
  /** mosaic block count, used by the redaction duplicate layers */
  pixelBlocks?: number
}>()

const device = computed(() => getDevice(props.scene.frame.device))
const t = computed(() => props.scene.transform)

const imageHeight = computed(() => {
  // must follow the *cropped* aspect, otherwise the box and the inner image
  // disagree and the crop renders offset with empty bands
  const nat = croppedNaturalSize(props.scene.image)
  if (!nat.w) return Math.round(props.width * 0.62)
  return Math.round((props.width * nat.h) / nat.w)
})

const insetPx = computed(() => (t.value.inset / 100) * props.width)

const shadowFilter = computed(() => {
  const s = props.scene.shadow
  if (!props.withShadow || s.preset === 'none' || !s.opacity) return undefined
  const col = withAlpha(s.color, s.opacity / 100)
  const layers = [`drop-shadow(${s.x}px ${s.y}px ${s.blur}px ${col})`]
  if (s.spread > 0) {
    layers.push(`drop-shadow(0 0 ${s.spread}px ${withAlpha(s.color, (s.opacity / 100) * 0.7)})`)
  }
  if (s.spread < 0) {
    layers[0] = `drop-shadow(${s.x}px ${s.y}px ${Math.max(0, s.blur + s.spread)}px ${col})`
  }
  return layers.join(' ')
})

const ringStyle = computed(() => {
  if (!t.value.borderWidth) return undefined
  return `0 0 0 ${t.value.borderWidth}px ${t.value.borderColor}`
})
</script>

<template>
  <div :style="{ filter: shadowFilter }">
    <!-- ── device shell ─────────────────────────────── -->
    <DeviceFrame v-if="device" :spec="device" :screen-color="scene.frame.deviceColor">
      <ImageSubject
        v-if="scene.subjectKind === 'image'"
        :image="scene.image"
        :width="device.screen[0]"
        :height="device.screen[1]"
        :pixel-blocks="pixelBlocks"
      />
      <div v-else class="flex h-full w-full items-center justify-center overflow-hidden">
        <div :style="{ transform: `scale(${device.screen[0] / width})`, transformOrigin: 'center' }">
          <CodeSubject v-if="scene.subjectKind === 'code'" :code="scene.code" :width="width" />
          <SocialSubject
            v-else-if="scene.subjectKind === 'social'"
            :social="scene.social"
            :width="width"
          />
          <QrSubject v-else-if="scene.subjectKind === 'qr'" :qr="scene.qr" />
        </div>
      </div>
    </DeviceFrame>

    <!-- ── window chrome ────────────────────────────── -->
    <div v-else :style="{ boxShadow: ringStyle, borderRadius: `${t.radius}px` }">
      <WindowFrame :frame="scene.frame" :radius="t.radius" :u="u">
        <div
          :style="{
            padding: insetPx ? `${insetPx}px` : undefined,
            background: insetPx ? t.insetColor : undefined,
          }"
        >
          <div
            class="overflow-hidden"
            :style="{
              borderRadius:
                insetPx || scene.frame.window !== 'none'
                  ? `${Math.max(0, t.radius - insetPx * 0.5)}px`
                  : `${t.radius}px`,
            }"
          >
            <ImageSubject
              v-if="scene.subjectKind === 'image'"
              :image="scene.image"
              :width="width"
              :height="imageHeight"
              :pixel-blocks="pixelBlocks"
            />
            <CodeSubject v-else-if="scene.subjectKind === 'code'" :code="scene.code" :width="width" />
            <SocialSubject
              v-else-if="scene.subjectKind === 'social'"
              :social="scene.social"
              :width="width"
            />
            <QrSubject v-else-if="scene.subjectKind === 'qr'" :qr="scene.qr" />
            <div v-else :style="{ width: `${width}px`, height: `${imageHeight}px` }" />
          </div>
        </div>
      </WindowFrame>
    </div>
  </div>
</template>
