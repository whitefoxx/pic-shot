<script setup lang="ts">
import { computed } from 'vue'
import type { DeviceSpec } from '@/lib/devices'
import { deviceOuterSize } from '@/lib/devices'

const props = defineProps<{ spec: DeviceSpec; screenColor: string }>()

const outer = computed(() => deviceOuterSize(props.spec))
const b = computed(() => props.spec.bezel)
const shellH = computed(() => props.spec.screen[1] + b.value.t + b.value.b)
</script>

<template>
  <div
    class="relative"
    :style="{ width: `${outer.w}px`, height: `${outer.h}px` }"
  >
    <!-- shell -->
    <div
      class="relative"
      :style="{
        width: `${outer.w}px`,
        height: `${shellH}px`,
        background: spec.body,
        borderRadius: `${spec.radius}px`,
        padding: `${b.t}px ${b.r}px ${b.b}px ${b.l}px`,
        boxShadow: `inset 0 0 0 1px ${spec.ring}, inset 0 1px 2px rgba(255,255,255,0.35)`,
      }"
    >
      <!-- inner black bezel ring -->
      <div
        class="absolute"
        :style="{
          inset: `${Math.max(2, b.t * 0.18)}px`,
          borderRadius: `${spec.radius - 4}px`,
          background: '#08090b',
        }"
      />

      <!-- screen -->
      <div
        class="relative overflow-hidden"
        :style="{
          width: `${spec.screen[0]}px`,
          height: `${spec.screen[1]}px`,
          borderRadius: `${spec.screenRadius}px`,
          background: screenColor,
        }"
      >
        <slot />

        <!-- dynamic island -->
        <div
          v-if="spec.notch === 'island'"
          class="absolute left-1/2 -translate-x-1/2"
          :style="{
            top: '11px',
            width: '124px',
            height: '35px',
            borderRadius: '99px',
            background: '#000',
          }"
        >
          <div
            class="absolute top-1/2 right-3 h-2.5 w-2.5 -translate-y-1/2 rounded-full"
            style="background: #0e1420; box-shadow: inset 0 0 0 1px #1b2436"
          />
        </div>

        <!-- punch hole -->
        <div
          v-if="spec.notch === 'punch'"
          class="absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full"
          style="top: 10px; background: #000"
        />

        <!-- macbook notch -->
        <div
          v-if="spec.notch === 'notch'"
          class="absolute left-1/2 -translate-x-1/2"
          :style="{
            top: `-${b.t}px`,
            width: '190px',
            height: `${b.t}px`,
            background: '#08090b',
            borderRadius: '0 0 10px 10px',
          }"
        />
      </div>

      <!-- home button + earpiece -->
      <template v-if="spec.notch === 'home'">
        <div
          class="absolute left-1/2 -translate-x-1/2 rounded-full"
          :style="{
            bottom: `${(b.b - 46) / 2}px`,
            width: '46px',
            height: '46px',
            background: 'transparent',
            boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.22)',
          }"
        />
        <div
          class="absolute left-1/2 -translate-x-1/2 rounded-full"
          :style="{
            top: `${b.t / 2 - 3}px`,
            width: '62px',
            height: '6px',
            background: 'rgba(0,0,0,0.55)',
          }"
        />
      </template>

      <!-- side buttons -->
      <template v-if="spec.buttons">
        <div
          class="absolute rounded-l"
          :style="{
            left: '-2.5px',
            top: '18%',
            width: '3px',
            height: '34px',
            background: 'inherit',
            filter: 'brightness(0.85)',
          }"
        />
        <div
          class="absolute rounded-l"
          :style="{
            left: '-2.5px',
            top: '28%',
            width: '3px',
            height: '58px',
            background: 'inherit',
            filter: 'brightness(0.85)',
          }"
        />
        <div
          class="absolute rounded-r"
          :style="{
            right: '-2.5px',
            top: '24%',
            width: '3px',
            height: '74px',
            background: 'inherit',
            filter: 'brightness(0.85)',
          }"
        />
      </template>

      <!-- watch crown -->
      <template v-if="spec.crown">
        <div
          class="absolute rounded-r-md"
          :style="{
            right: '-7px',
            top: '30%',
            width: '8px',
            height: '34px',
            background: spec.body,
            boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.35)',
          }"
        />
        <div
          class="absolute rounded-r"
          :style="{
            right: '-5px',
            top: '52%',
            width: '5px',
            height: '26px',
            background: spec.body,
            filter: 'brightness(0.8)',
          }"
        />
      </template>
    </div>

    <!-- macbook base -->
    <div v-if="spec.foot === 'macbook'" class="relative" :style="{ height: `${spec.footHeight}px` }">
      <div
        class="absolute left-1/2 -translate-x-1/2"
        :style="{
          top: 0,
          width: `${outer.w * 1.13}px`,
          height: `${spec.footHeight * 0.5}px`,
          background: 'linear-gradient(180deg,#54565c,#2b2d32 60%,#17181c)',
          borderRadius: `0 0 ${spec.footHeight * 0.42}px ${spec.footHeight * 0.42}px`,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28)',
        }"
      >
        <div
          class="absolute left-1/2 -translate-x-1/2 rounded-b-full"
          :style="{
            top: 0,
            width: '15%',
            height: `${spec.footHeight * 0.2}px`,
            background: 'rgba(0,0,0,0.4)',
          }"
        />
      </div>
    </div>

    <!-- imac stand -->
    <div v-if="spec.foot === 'imac'" class="relative" :style="{ height: `${spec.footHeight}px` }">
      <div
        class="absolute left-1/2 -translate-x-1/2"
        :style="{
          top: 0,
          width: '150px',
          height: `${spec.footHeight * 0.62}px`,
          background: 'linear-gradient(90deg,#a7aab2,#e6e8ec 40%,#c2c5cc)',
          clipPath: 'polygon(22% 0, 78% 0, 100% 100%, 0 100%)',
        }"
      />
      <div
        class="absolute left-1/2 -translate-x-1/2 rounded-full"
        :style="{
          top: `${spec.footHeight * 0.6}px`,
          width: '380px',
          height: `${spec.footHeight * 0.16}px`,
          background: 'linear-gradient(180deg,#dcdee3,#9fa2aa)',
        }"
      />
    </div>
  </div>
</template>
