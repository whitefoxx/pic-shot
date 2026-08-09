<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { Film, Pause, Play, Square, X } from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import { useMotionStore } from '@/stores/motion'
import { MOTION_EASES, MOTION_GROUPS, MOTION_PRESETS, usesPadding } from '@/lib/motion'
import { AbortedError, hasWebCodecs } from '@/lib/video'
import { useToast } from '@/composables/useToast'
import PanelSection from '@/components/ui/PanelSection.vue'
import SegmentedField from '@/components/ui/SegmentedField.vue'
import SelectField from '@/components/ui/SelectField.vue'
import SliderField from '@/components/ui/SliderField.vue'
import SwitchField from '@/components/ui/SwitchField.vue'

const store = useEditorStore()
const motion = useMotionStore()
const { scene } = storeToRefs(store)
const { playing, time, duration, hasMotion, videoSettings, exporting, progress, progressLabel, outSize, totalDuration } =
  storeToRefs(motion)
const { ok, err } = useToast()

onBeforeUnmount(() => motion.stop())

const grouped = computed(() =>
  MOTION_GROUPS.map((g) => ({ group: g, items: MOTION_PRESETS.filter((p) => p.group === g) })),
)

/** the store's config watcher rebuilds the timeline and auto-previews */
function pick(id: string) {
  scene.value.motion.preset = id
}

/** SegmentedField speaks strings; these two settings are numeric */
const fps = computed({
  get: () => String(videoSettings.value.fps),
  set: (v: string) => (videoSettings.value.fps = Number(v)),
})
const scale = computed({
  get: () => String(videoSettings.value.scale),
  set: (v: string) => (videoSettings.value.scale = Number(v)),
})

const scrub = computed({
  get: () => time.value,
  set: (v: number) => motion.seek(v),
})

const scrubTrack = computed(() => {
  const pct = duration.value ? (time.value / duration.value) * 100 : 0
  return `linear-gradient(90deg, var(--color-brand-500) 0 ${pct}%, var(--app-border-strong) ${pct}% 100%)`
})

const frames = computed(() => Math.round(totalDuration.value * videoSettings.value.fps))
const padded = computed(() => usesPadding(scene.value.motion.preset))
const realtime = !hasWebCodecs()

async function runExport() {
  try {
    await motion.exportVideo()
    ok('视频已保存')
  } catch (e) {
    if (e instanceof AbortedError) return
    err(`导出失败：${(e as Error).message}`)
  }
}
</script>

<template>
  <PanelSection title="动效">
    <button
      class="btn btn-soft btn-sm w-full"
      :style="
        scene.motion.preset === 'none'
          ? { borderColor: 'var(--color-brand-500)', background: 'var(--app-active)' }
          : {}
      "
      @click="pick('none')"
    >
      不加动效
    </button>

    <div v-for="g in grouped" :key="g.group" class="space-y-1.5">
      <div class="field-label">{{ g.group }}</div>
      <div class="grid grid-cols-2 gap-1.5">
        <button
          v-for="p in g.items"
          :key="p.id"
          class="btn btn-soft btn-sm !px-2 !text-[11.5px]"
          :style="
            scene.motion.preset === p.id
              ? { borderColor: 'var(--color-brand-500)', background: 'var(--app-active)' }
              : {}
          "
          @click="pick(p.id)"
        >
          {{ p.label }}
        </button>
      </div>
    </div>
  </PanelSection>

  <PanelSection v-if="hasMotion" title="预览">
    <div class="flex items-center gap-2">
      <button class="btn btn-primary btn-sm !px-2.5" @click="motion.toggle()">
        <component :is="playing ? Pause : Play" :size="14" />
      </button>
      <button class="btn btn-soft btn-sm !px-2.5" title="回到静态画面" @click="motion.stop()">
        <Square :size="12" />
      </button>
      <input
        v-model.number="scrub"
        type="range"
        class="flex-1"
        :min="0"
        :max="Math.max(0.01, duration)"
        :step="0.01"
        :style="{ '--track': scrubTrack }"
      />
      <span class="w-14 shrink-0 text-right font-mono text-[11px] tabular-nums" style="color: var(--app-text-dim)">
        {{ time.toFixed(1) }}/{{ duration.toFixed(1) }}s
      </span>
    </div>
  </PanelSection>

  <PanelSection v-if="hasMotion" title="节奏">
    <SliderField
      v-model="scene.motion.duration"
      label="时长"
      :min="0.2"
      :max="6"
      :step="0.1"
      unit="s"
      :reset="1.2"
    />
    <template v-if="padded">
      <SliderField
        v-model="scene.motion.delay"
        label="起始停顿"
        :min="0"
        :max="2"
        :step="0.05"
        unit="s"
        :reset="0.15"
      />
      <SliderField
        v-model="scene.motion.hold"
        label="结尾停留"
        :min="0"
        :max="3"
        :step="0.05"
        unit="s"
        :reset="0.8"
      />
    </template>
    <p v-else class="text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
      这是首尾相接的循环动效，不加起始停顿和结尾停留，否则接缝处会顿一下。
    </p>
    <SelectField v-model="scene.motion.ease" label="缓动" :options="MOTION_EASES" />
    <SwitchField v-model="scene.motion.loop" label="循环预览" hint="只影响编辑器，导出仍是一遍" />
  </PanelSection>

  <PanelSection title="导出视频">
    <SegmentedField
      v-model="videoSettings.format"
      label="格式"
      :options="[
        { value: 'mp4', label: 'MP4' },
        { value: 'webm', label: 'WebM' },
      ]"
    />
    <SegmentedField
      v-model="fps"
      label="帧率"
      :options="[
        { value: '30', label: '30 fps' },
        { value: '60', label: '60 fps' },
      ]"
    />
    <SegmentedField
      v-model="videoSettings.quality"
      label="画质"
      :options="[
        { value: 'high', label: '高' },
        { value: 'medium', label: '中' },
        { value: 'low', label: '低' },
      ]"
    />
    <SegmentedField
      v-model="scale"
      label="分辨率"
      :options="[
        { value: '1', label: '1×' },
        { value: '2', label: '2×' },
      ]"
    />

    <div
      class="space-y-0.5 rounded-lg px-2.5 py-2 font-mono text-[11.5px]"
      style="background: var(--app-panel-2); color: var(--app-text-dim)"
    >
      <div>{{ outSize.w }} × {{ outSize.h }} px</div>
      <div>{{ totalDuration.toFixed(1) }}s · {{ frames }} 帧</div>
    </div>

    <div v-if="exporting" class="space-y-1.5">
      <div class="h-1.5 overflow-hidden rounded-full" style="background: var(--app-border-strong)">
        <div
          class="h-full rounded-full transition-[width] duration-150"
          :style="{ width: `${Math.round(progress * 100)}%`, background: 'var(--color-brand-500)' }"
        />
      </div>
      <div class="flex items-center justify-between text-[11.5px]" style="color: var(--app-text-dim)">
        <span>{{ progressLabel }}</span>
        <button class="btn btn-ghost btn-sm !h-5 !px-1.5 !text-[11px]" @click="motion.cancelExport()">
          <X :size="11" /> 取消
        </button>
      </div>
    </div>

    <button v-else class="btn btn-primary btn-md w-full" @click="runExport">
      <Film :size="15" />
      导出 {{ videoSettings.format === 'mp4' ? 'MP4' : 'WebM' }}
    </button>

    <p v-if="!hasMotion" class="text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
      当前没有动效，导出的会是一段静止画面。
    </p>
    <p v-if="realtime" class="text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
      这个浏览器缺少 WebCodecs，只能按真实时长逐帧录制，导出会慢一些、画质略低。
    </p>
    <p v-else class="text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
      画面在本地渲染、本地编码，视频不会上传到任何服务器。
    </p>
  </PanelSection>
</template>
