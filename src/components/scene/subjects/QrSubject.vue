<script setup lang="ts">
import { computed } from 'vue'
import QRCode from 'qrcode'
import type { QrSubject } from '@/types'

const props = defineProps<{ qr: QrSubject }>()

interface Matrix {
  size: number
  get(x: number, y: number): boolean
}

const matrix = computed<Matrix | null>(() => {
  try {
    const data = QRCode.create(props.qr.text || ' ', {
      errorCorrectionLevel: props.qr.ecc,
    })
    const size = data.modules.size
    const bits = data.modules.data
    return { size, get: (x, y) => !!bits[y * size + x] }
  } catch {
    return null
  }
})

const total = computed(() => (matrix.value?.size ?? 21) + props.qr.margin * 2)
const cell = computed(() => props.qr.size / total.value)

/** the three finder squares stay solid so the code keeps scanning reliably */
function isFinder(x: number, y: number, size: number): boolean {
  return (
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7)
  )
}

interface Cell {
  x: number
  y: number
  round: boolean
}

const cells = computed<Cell[]>(() => {
  const m = matrix.value
  if (!m) return []
  const out: Cell[] = []
  for (let y = 0; y < m.size; y++) {
    for (let x = 0; x < m.size; x++) {
      if (!m.get(x, y)) continue
      out.push({ x, y, round: !isFinder(x, y, m.size) })
    }
  }
  return out
})

const rx = computed(() => {
  if (props.qr.dotStyle === 'square') return 0
  if (props.qr.dotStyle === 'rounded') return cell.value * 0.28
  return cell.value * 0.5
})

const logoBox = computed(() => {
  const s = (props.qr.size * props.qr.logoSize) / 100
  return { s, offset: (props.qr.size - s) / 2 }
})
</script>

<template>
  <div class="flex flex-col items-center" :style="{ gap: qr.label ? '18px' : '0' }">
    <div
      class="relative"
      :style="{
        width: `${qr.size}px`,
        height: `${qr.size}px`,
        background: qr.transparent ? 'transparent' : qr.bg,
      }"
    >
      <svg
        :width="qr.size"
        :height="qr.size"
        :viewBox="`0 0 ${total} ${total}`"
        shape-rendering="crispEdges"
      >
        <g :transform="`translate(${qr.margin}, ${qr.margin})`">
          <rect
            v-for="(c, i) in cells"
            :key="i"
            :x="c.x"
            :y="c.y"
            width="1"
            height="1"
            :rx="c.round ? rx / cell : 0.08"
            :fill="qr.fg"
          />
        </g>
      </svg>

      <div
        v-if="qr.logo"
        class="absolute overflow-hidden rounded-xl"
        :style="{
          width: `${logoBox.s}px`,
          height: `${logoBox.s}px`,
          left: `${logoBox.offset}px`,
          top: `${logoBox.offset}px`,
          background: qr.transparent ? '#fff' : qr.bg,
          padding: `${logoBox.s * 0.08}px`,
          boxShadow: `0 0 0 ${logoBox.s * 0.06}px ${qr.transparent ? '#fff' : qr.bg}`,
        }"
      >
        <img :src="qr.logo" class="h-full w-full rounded-lg object-contain" alt="" />
      </div>
    </div>

    <div
      v-if="qr.label"
      class="text-center font-semibold"
      :style="{ color: qr.fg, fontSize: `${qr.size * 0.062}px` }"
    >
      {{ qr.label }}
    </div>
  </div>
</template>
