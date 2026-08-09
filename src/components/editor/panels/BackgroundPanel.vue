<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { Pipette, Plus, Shuffle, Trash2 } from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import { BG_GROUPS, BG_PRESETS, presetSwatchCss } from '@/lib/background'
import { extractPalette, paletteBackgrounds, type GeneratedBackground } from '@/lib/palette'
import type { Background } from '@/types'
import { deepMerge, loadImageSize, readFileAsDataUrl } from '@/lib/utils'
import PanelSection from '@/components/ui/PanelSection.vue'
import SliderField from '@/components/ui/SliderField.vue'
import ColorField from '@/components/ui/ColorField.vue'
import SegmentedField from '@/components/ui/SegmentedField.vue'
import SelectField from '@/components/ui/SelectField.vue'

const store = useEditorStore()
const { scene } = storeToRefs(store)
const bg = computed(() => scene.value.background)

const group = ref(BG_GROUPS[0])
const shown = computed(() => BG_PRESETS.filter((p) => p.group === group.value))

function apply(id: string) {
  const p = BG_PRESETS.find((x) => x.id === id)
  if (!p) return
  deepMerge(scene.value.background as unknown as Record<string, unknown>, p.patch)
}

function randomize() {
  const pool = BG_PRESETS.filter((p) => p.group !== '单色')
  apply(pool[Math.floor(Math.random() * pool.length)].id)
}

const fileInput = ref<HTMLInputElement | null>(null)
async function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  const src = await readFileAsDataUrl(f)
  await loadImageSize(src)
  bg.value.imageSrc = src
  bg.value.kind = 'image'
  ;(e.target as HTMLInputElement).value = ''
}

function addStop() {
  const list = bg.value.stops
  list.push({ color: list[list.length - 1]?.color ?? '#ffffff', pos: 50 })
}

// --- palette extraction -----------------------------------------------------

/** prefer the screenshot; fall back to a background photo */
const sourceImage = computed(
  () => (scene.value.subjectKind === 'image' ? scene.value.image.src : null) ?? bg.value.imageSrc,
)

const palette = ref<string[]>([])
const generated = ref<GeneratedBackground[]>([])
const picking = ref(false)
const tried = ref(false)

async function pickPalette() {
  if (!sourceImage.value) return
  picking.value = true
  tried.value = true
  try {
    palette.value = await extractPalette(sourceImage.value, 6)
    generated.value = paletteBackgrounds(palette.value)
  } catch {
    palette.value = []
    generated.value = []
  } finally {
    picking.value = false
  }
}

function applyPatch(patch: Partial<Background>) {
  // a mesh preset must not inherit stale stops from a gradient, and vice versa
  deepMerge(scene.value.background as unknown as Record<string, unknown>, patch)
}
</script>

<template>
  <PanelSection v-if="sourceImage" title="从图片取色">
    <button class="btn btn-soft btn-md w-full" :disabled="picking" @click="pickPalette">
      <Pipette :size="14" />
      {{ picking ? '正在分析…' : palette.length ? '重新取色' : '分析当前图片配色' }}
    </button>

    <template v-if="palette.length">
      <div class="flex gap-1">
        <button
          v-for="c in palette"
          :key="c"
          class="h-7 flex-1 rounded-md transition-transform hover:scale-105"
          :style="{ background: c, border: '1px solid var(--app-border-strong)' }"
          :title="`${c}（点击设为纯色背景）`"
          @click="
            () => {
              bg.kind = 'solid'
              bg.color = c
            }
          "
        />
      </div>
      <div class="grid grid-cols-5 gap-1.5">
        <button
          v-for="g in generated"
          :key="g.id"
          class="aspect-square rounded-lg transition-transform hover:scale-105"
          :style="{ background: g.swatch, border: '1px solid var(--app-border-strong)' }"
          :title="g.name"
          @click="applyPatch(g.patch)"
        />
      </div>
      <p class="text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
        上排是提取出的主色，下排是据此生成的背景，点一下直接套用。
      </p>
    </template>
    <p v-else-if="tried" class="text-[11.5px]" style="color: var(--app-text-faint)">
      这张图的颜色太单一，没法生成有区分度的配色。
    </p>
  </PanelSection>

  <PanelSection title="预设">
    <div class="flex flex-wrap gap-1">
      <button
        v-for="g in BG_GROUPS"
        :key="g"
        class="rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors"
        :style="
          group === g
            ? { background: 'var(--app-active)', color: 'var(--app-text)' }
            : { color: 'var(--app-text-faint)' }
        "
        @click="group = g"
      >
        {{ g }}
      </button>
      <button class="btn btn-ghost btn-sm ml-auto !px-1.5" title="随机" @click="randomize">
        <Shuffle :size="13" />
      </button>
    </div>
    <div class="grid grid-cols-5 gap-1.5">
      <button
        v-for="p in shown"
        :key="p.id"
        class="checkerboard aspect-square rounded-lg transition-transform hover:scale-105"
        :style="{
          ...presetSwatchCss(p),
          border: '1px solid var(--app-border-strong)',
        }"
        :title="p.name"
        @click="apply(p.id)"
      />
    </div>
  </PanelSection>

  <PanelSection title="类型">
    <SegmentedField
      v-model="bg.kind"
      :options="[
        { value: 'solid', label: '纯色' },
        { value: 'linear', label: '线性' },
        { value: 'radial', label: '径向' },
        { value: 'mesh', label: '网格' },
        { value: 'image', label: '图片' },
        { value: 'transparent', label: '透明' },
      ]"
    />

    <p v-if="bg.kind === 'transparent'" class="text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
      画布不带底色，导出 PNG / WebP 保留透明，JPG 会变白底。
    </p>

    <template v-if="bg.kind === 'solid'">
      <ColorField v-model="bg.color" label="颜色" />
    </template>

    <template v-if="bg.kind === 'linear' || bg.kind === 'radial'">
      <SliderField
        v-model="bg.angle"
        :label="bg.kind === 'radial' ? '光源方向' : '角度'"
        :min="0"
        :max="360"
        unit="°"
        :reset="135"
      />
      <div class="space-y-2">
        <div class="field-label">色标</div>
        <div v-for="(s, i) in bg.stops" :key="i" class="flex items-center gap-1.5">
          <input
            v-model="s.color"
            type="color"
            class="h-7 w-7 shrink-0 rounded-lg"
            style="border: 1px solid var(--app-border-strong)"
          />
          <input v-model.number="s.pos" type="range" min="0" max="100" class="flex-1" />
          <span class="w-8 text-right font-mono text-[11px]" style="color: var(--app-text-dim)">
            {{ s.pos }}
          </span>
          <button
            v-if="bg.stops.length > 2"
            class="btn btn-ghost btn-sm !px-1"
            @click="bg.stops.splice(i, 1)"
          >
            <Trash2 :size="12" />
          </button>
        </div>
        <button class="btn btn-soft btn-sm w-full" @click="addStop">
          <Plus :size="13" /> 添加色标
        </button>
      </div>
    </template>

    <template v-if="bg.kind === 'mesh'">
      <ColorField v-model="bg.color" label="底色" />
      <p class="text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
        网格渐变由多个色斑叠加而成，从上面的预设里挑一个，再调底色最快。
      </p>
    </template>

    <template v-if="bg.kind === 'image'">
      <button class="btn btn-soft btn-md w-full" @click="fileInput?.click()">
        {{ bg.imageSrc ? '换一张图' : '上传背景图' }}
      </button>
      <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFile" />
      <SelectField
        v-model="bg.imageFit"
        label="填充方式"
        :options="[
          { value: 'cover', label: '裁剪填满' },
          { value: 'contain', label: '完整显示' },
        ]"
      />
      <SliderField v-model="bg.imageBlur" label="模糊" :min="0" :max="60" unit="px" :reset="0" />
      <SliderField
        v-model="bg.imageBrightness"
        label="亮度"
        :min="10"
        :max="200"
        unit="%"
        :reset="100"
      />
      <SliderField
        v-model="bg.imageScale"
        label="缩放"
        :min="100"
        :max="250"
        unit="%"
        :reset="100"
      />
    </template>
  </PanelSection>

  <PanelSection title="纹理与氛围">
    <SegmentedField
      v-model="bg.pattern"
      label="图案"
      :options="[
        { value: 'none', label: '无' },
        { value: 'dots', label: '圆点' },
        { value: 'grid', label: '网格' },
        { value: 'lines', label: '斜线' },
        { value: 'cross', label: '十字' },
        { value: 'noise', label: '噪点' },
      ]"
    />
    <template v-if="bg.pattern !== 'none'">
      <ColorField v-model="bg.patternColor" label="图案颜色" allow-alpha />
      <SliderField v-model="bg.patternOpacity" label="不透明度" :min="0" :max="100" unit="%" />
      <SliderField
        v-if="bg.pattern !== 'noise'"
        v-model="bg.patternSize"
        label="密度"
        :min="8"
        :max="80"
        unit="px"
      />
    </template>
    <SliderField v-model="bg.vignette" label="暗角" :min="0" :max="90" unit="%" :reset="0" />
    <SliderField v-model="bg.grain" label="颗粒" :min="0" :max="100" unit="%" :reset="0" />
  </PanelSection>
</template>
