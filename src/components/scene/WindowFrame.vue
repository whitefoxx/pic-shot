<script setup lang="ts">
import { computed } from 'vue'
import type { FrameConfig } from '@/types'
import { FRAME_SURFACE, getFrame } from '@/lib/frames'

const props = defineProps<{
  frame: FrameConfig
  radius: number
  /** proportional scale unit derived from the content width */
  u: number
}>()

const spec = computed(() => getFrame(props.frame.window))
const surface = computed(() => FRAME_SURFACE[spec.value.theme])
const barH = computed(() => spec.value.bar * props.u)
const dot = computed(() => Math.round(11 * props.u))

const LIGHTS = ['#ff5f57', '#febc2e', '#28c840']
</script>

<template>
  <!-- no frame -->
  <div v-if="spec.style === 'none'" class="contents"><slot /></div>

  <!-- photo / polaroid -->
  <div
    v-else-if="spec.style === 'photo'"
    :style="{
      background: '#ffffff',
      padding: `${16 * u}px ${16 * u}px ${(frame.showTitle ? 54 : 16) * u}px`,
      borderRadius: `${Math.max(2, radius * 0.35)}px`,
    }"
  >
    <div class="overflow-hidden" style="background: #000"><slot /></div>
    <div
      v-if="frame.showTitle"
      class="text-center"
      :style="{
        marginTop: `${14 * u}px`,
        fontSize: `${16 * u}px`,
        color: '#5b5f6b',
        fontFamily: 'ui-rounded, system-ui, sans-serif',
      }"
    >
      {{ frame.title }}
    </div>
  </div>

  <!-- minimal ring -->
  <div
    v-else-if="spec.style === 'minimal'"
    class="overflow-hidden"
    :style="{
      borderRadius: `${radius}px`,
      boxShadow: `0 0 0 ${Math.max(1, 1.5 * u)}px rgba(255,255,255,0.55), 0 0 0 ${Math.max(2, 3 * u)}px rgba(0,0,0,0.06)`,
    }"
  >
    <slot />
  </div>

  <!-- windowed frames -->
  <div
    v-else
    class="overflow-hidden"
    :style="{
      borderRadius: `${radius}px`,
      background: surface.bg,
      boxShadow: `inset 0 0 0 1px ${surface.border}`,
      backdropFilter: spec.theme === 'glass' ? 'blur(20px)' : undefined,
    }"
  >
    <!-- ── macOS ─────────────────────────────────────────── -->
    <div
      v-if="spec.style === 'macos'"
      class="relative flex items-center"
      :style="{ height: `${barH}px`, padding: `0 ${14 * u}px`, gap: `${8 * u}px` }"
    >
      <template v-if="frame.showControls">
        <span
          v-for="c in LIGHTS"
          :key="c"
          class="rounded-full"
          :style="{
            width: `${dot}px`,
            height: `${dot}px`,
            background: c,
            boxShadow: 'inset 0 0 0 0.5px rgba(0,0,0,0.12)',
          }"
        />
      </template>
      <div
        v-if="frame.showTitle"
        class="pointer-events-none absolute inset-x-0 truncate text-center font-medium"
        :style="{ fontSize: `${13 * u}px`, color: surface.fg }"
      >
        {{ frame.title }}
      </div>
    </div>

    <!-- ── Browser ───────────────────────────────────────── -->
    <div
      v-else-if="spec.style === 'browser'"
      class="flex items-center"
      :style="{ height: `${barH}px`, padding: `0 ${14 * u}px`, gap: `${12 * u}px` }"
    >
      <div v-if="frame.showControls" class="flex shrink-0" :style="{ gap: `${8 * u}px` }">
        <span
          v-for="c in LIGHTS"
          :key="c"
          class="rounded-full"
          :style="{ width: `${dot}px`, height: `${dot}px`, background: c }"
        />
      </div>
      <div
        v-if="frame.showUrl"
        class="flex min-w-0 flex-1 items-center"
        :style="{
          height: `${26 * u}px`,
          borderRadius: `${99 * u}px`,
          background: surface.sub,
          padding: `0 ${12 * u}px`,
          gap: `${7 * u}px`,
          boxShadow: `inset 0 0 0 1px ${surface.border}`,
        }"
      >
        <svg
          :width="12 * u"
          :height="12 * u"
          viewBox="0 0 24 24"
          fill="none"
          :stroke="surface.fg"
          stroke-width="2.4"
          class="shrink-0 opacity-70"
        >
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <span class="truncate" :style="{ fontSize: `${12.5 * u}px`, color: surface.fg }">
          {{ frame.url }}
        </span>
      </div>
      <div class="flex shrink-0 opacity-45" :style="{ gap: `${5 * u}px` }">
        <span
          v-for="i in 3"
          :key="i"
          class="rounded-full"
          :style="{ width: `${3.5 * u}px`, height: `${3.5 * u}px`, background: surface.fg }"
        />
      </div>
    </div>

    <!-- ── Arc ───────────────────────────────────────────── -->
    <div
      v-else-if="spec.style === 'arc'"
      class="flex items-center justify-between"
      :style="{ height: `${barH}px`, padding: `0 ${13 * u}px` }"
    >
      <!-- visibility (not v-if) keeps the centred url from drifting sideways -->
      <div
        class="flex items-center"
        :style="{ gap: `${6 * u}px`, visibility: frame.showControls ? 'visible' : 'hidden' }"
      >
        <span
          v-for="c in LIGHTS"
          :key="c"
          class="rounded-full opacity-90"
          :style="{ width: `${9 * u}px`, height: `${9 * u}px`, background: c }"
        />
      </div>
      <span
        v-if="frame.showUrl"
        class="truncate"
        :style="{ fontSize: `${11.5 * u}px`, color: surface.fg, opacity: 0.7 }"
      >
        {{ frame.url }}
      </span>
      <span :style="{ width: `${34 * u}px` }" />
    </div>

    <!-- ── Windows ───────────────────────────────────────── -->
    <div
      v-else-if="spec.style === 'windows'"
      class="flex items-center justify-between"
      :style="{ height: `${barH}px`, paddingLeft: `${14 * u}px` }"
    >
      <span class="truncate" :style="{ fontSize: `${12.5 * u}px`, color: surface.fg }">
        {{ frame.showTitle ? frame.title : frame.showUrl ? frame.url : '' }}
      </span>
      <div v-if="frame.showControls" class="flex items-center" :style="{ height: '100%' }">
        <span
          v-for="(d, i) in ['M2 7h10', 'M2.5 2.5h9v9h-9z', 'M2.5 2.5l9 9M11.5 2.5l-9 9']"
          :key="i"
          class="flex items-center justify-center"
          :style="{ width: `${42 * u}px`, height: '100%' }"
        >
          <svg
            :width="13 * u"
            :height="13 * u"
            viewBox="0 0 14 14"
            fill="none"
            :stroke="surface.fg"
            stroke-width="1.1"
          >
            <path :d="d" />
          </svg>
        </span>
      </div>
    </div>

    <div :style="{ background: '#000' }"><slot /></div>
  </div>
</template>
