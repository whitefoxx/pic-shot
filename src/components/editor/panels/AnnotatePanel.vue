<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Droplets,
  Highlighter,
  Image as ImageIcon,
  Minus,
  Smile,
  Square,
  Trash2,
  Type,
} from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import type { Annotation, AnnotationKind } from '@/types'
import { readFileAsDataUrl } from '@/lib/utils'
import PanelSection from '@/components/ui/PanelSection.vue'
import SliderField from '@/components/ui/SliderField.vue'
import ColorField from '@/components/ui/ColorField.vue'
import SegmentedField from '@/components/ui/SegmentedField.vue'

const store = useEditorStore()
const { scene, selectedAnnotation } = storeToRefs(store)

const TOOLS: { kind: AnnotationKind; label: string; icon: unknown }[] = [
  { kind: 'text', label: '文字', icon: Type },
  { kind: 'arrow', label: '箭头', icon: ArrowUpRight },
  { kind: 'rect', label: '矩形', icon: Square },
  { kind: 'ellipse', label: '椭圆', icon: Circle },
  { kind: 'line', label: '直线', icon: Minus },
  { kind: 'badge', label: '序号', icon: Circle },
  { kind: 'highlight', label: '高亮', icon: Highlighter },
  { kind: 'blur', label: '打码', icon: Droplets },
  { kind: 'emoji', label: '表情', icon: Smile },
  { kind: 'image', label: '贴纸', icon: ImageIcon },
]

const EMOJIS = ['🔥', '✨', '👀', '🎯', '⚡️', '✅', '❌', '💡', '🚀', '🤯', '👇', '👉']

const current = computed(() =>
  scene.value.annotations.find((a) => a.id === selectedAnnotation.value),
)

const stickerInput = ref<HTMLInputElement | null>(null)

async function addSticker(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  const src = await readFileAsDataUrl(f)
  store.addAnnotation('image', { src, w: 18, h: 18 })
  ;(e.target as HTMLInputElement).value = ''
}

function add(kind: AnnotationKind) {
  if (kind === 'image') return stickerInput.value?.click()
  store.addAnnotation(kind)
}

type RedactMode = 'blur' | 'mosaic' | 'block'

function redactMode(a: Annotation): RedactMode {
  if (a.fill !== 'transparent') return 'block'
  return a.pixelate > 0 ? 'mosaic' : 'blur'
}

function setRedactMode(a: Annotation, mode: string) {
  if (mode === 'block') {
    a.fill = '#111827'
    a.pixelate = 0
  } else if (mode === 'mosaic') {
    a.fill = 'transparent'
    a.pixelate = a.pixelate || 48
  } else {
    a.fill = 'transparent'
    a.pixelate = 0
  }
}
</script>

<template>
  <PanelSection title="添加标注">
    <div class="grid grid-cols-5 gap-1.5">
      <button
        v-for="t in TOOLS"
        :key="t.kind"
        class="btn btn-soft flex-col !h-14 !gap-1 !px-0 !text-[10.5px]"
        :title="t.label"
        @click="add(t.kind)"
      >
        <component :is="t.icon" :size="15" />
        {{ t.label }}
      </button>
    </div>
    <input ref="stickerInput" type="file" accept="image/*" class="hidden" @change="addSticker" />
  </PanelSection>

  <PanelSection v-if="scene.annotations.length" title="图层">
    <div class="space-y-1">
      <div
        v-for="a in [...scene.annotations].reverse()"
        :key="a.id"
        class="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] transition-colors"
        :style="
          selectedAnnotation === a.id
            ? { background: 'var(--app-active)' }
            : { background: 'var(--app-panel-2)' }
        "
        @click="selectedAnnotation = a.id"
      >
        <span
          class="h-3 w-3 shrink-0 rounded-[3px]"
          :style="{ background: a.kind === 'highlight' || a.kind === 'badge' ? a.fill : a.color }"
        />
        <span class="min-w-0 flex-1 cursor-pointer truncate" style="color: var(--app-text-dim)">
          {{ TOOLS.find((t) => t.kind === a.kind)?.label }}
          <span v-if="a.text" style="color: var(--app-text-faint)">· {{ a.text.slice(0, 12) }}</span>
        </span>
        <!-- 列表倒序展示（最上层在最前），dir=1 = 往数组尾部 = 往上一层 -->
        <button
          class="btn btn-ghost btn-sm !px-1"
          title="上移一层"
          @click.stop="store.reorderAnnotation(a.id, 1)"
        >
          <ChevronUp :size="12" />
        </button>
        <button
          class="btn btn-ghost btn-sm !px-1"
          title="下移一层"
          @click.stop="store.reorderAnnotation(a.id, -1)"
        >
          <ChevronDown :size="12" />
        </button>
        <button class="btn btn-ghost btn-sm !px-1" title="复制" @click.stop="store.duplicateAnnotation(a.id)">
          <Copy :size="12" />
        </button>
        <button class="btn btn-ghost btn-sm !px-1" title="删除" @click.stop="store.removeAnnotation(a.id)">
          <Trash2 :size="12" />
        </button>
      </div>
    </div>
  </PanelSection>

  <PanelSection v-if="current" :title="`属性 · ${TOOLS.find((t) => t.kind === current!.kind)?.label}`">
    <template v-if="current.kind === 'text' || current.kind === 'badge'">
      <textarea
        v-model="current.text"
        rows="2"
        class="input h-auto resize-y py-2"
        placeholder="文字内容"
      />
    </template>

    <template v-if="current.kind === 'emoji'">
      <div class="grid grid-cols-6 gap-1">
        <button
          v-for="e in EMOJIS"
          :key="e"
          class="rounded-md py-1 text-lg transition-colors hover:bg-[var(--app-hover)]"
          @click="current.text = e"
        >
          {{ e }}
        </button>
      </div>
    </template>

    <template v-if="current.kind === 'text'">
      <SliderField v-model="current.fontSize" label="字号" :min="10" :max="120" unit="px" />
      <SegmentedField
        v-model="current.align"
        label="对齐"
        :options="[
          { value: 'left', label: '左' },
          { value: 'center', label: '中' },
          { value: 'right', label: '右' },
        ]"
      />
      <SegmentedField
        v-model="current.fontFamily"
        label="字体"
        :options="[
          { value: 'sans', label: '无衬线' },
          { value: 'serif', label: '衬线' },
          { value: 'mono', label: '等宽' },
        ]"
      />
      <SliderField v-model="current.fontWeight" label="字重" :min="300" :max="900" :step="100" />
      <ColorField v-model="current.background" label="文字底色" allow-alpha />
    </template>

    <template v-if="current.kind === 'blur'">
      <SegmentedField
        :model-value="redactMode(current)"
        label="打码方式"
        :options="[
          { value: 'blur', label: '模糊' },
          { value: 'mosaic', label: '马赛克' },
          { value: 'block', label: '色块' },
        ]"
        @update:model-value="setRedactMode(current, $event)"
      />
      <SliderField
        v-if="redactMode(current) === 'blur'"
        v-model="current.blurAmount"
        label="模糊强度"
        :min="2"
        :max="40"
        unit="px"
      />
      <template v-else-if="redactMode(current) === 'mosaic'">
        <SliderField v-model="current.pixelate" label="马赛克格数" :min="8" :max="160" :reset="48" />
        <p
          v-if="scene.subjectKind !== 'image'"
          class="text-[11.5px] leading-relaxed"
          style="color: var(--app-text-faint)"
        >
          马赛克需要有底图才能生成，当前主体不是图片，会自动退回模糊。
        </p>
      </template>
      <ColorField v-else v-model="current.fill" label="色块颜色" />
    </template>

    <ColorField
      v-if="!['blur', 'emoji', 'image'].includes(current.kind)"
      v-model="current.color"
      :label="current.kind === 'badge' ? '数字颜色' : '主色'"
    />
    <ColorField
      v-if="['rect', 'ellipse', 'highlight', 'badge'].includes(current.kind)"
      v-model="current.fill"
      label="填充"
      allow-alpha
    />
    <SliderField
      v-if="['arrow', 'line', 'rect', 'ellipse', 'badge'].includes(current.kind)"
      v-model="current.strokeWidth"
      label="线宽"
      :min="1"
      :max="24"
      unit="px"
    />
    <SliderField
      v-if="['arrow', 'line'].includes(current.kind)"
      v-model="current.curve"
      label="弯曲"
      :min="-80"
      :max="80"
      :reset="0"
    />
    <SliderField v-model="current.rotate" label="旋转" :min="-180" :max="180" unit="°" :reset="0" />
    <SliderField v-model="current.opacity" label="不透明度" :min="5" :max="100" unit="%" :reset="100" />

    <div class="grid grid-cols-2 gap-1.5 pt-1">
      <button class="btn btn-soft btn-sm" @click="store.duplicateAnnotation(current.id)">
        <Copy :size="13" /> 复制
      </button>
      <button class="btn btn-soft btn-sm" @click="store.removeAnnotation(current.id)">
        <Trash2 :size="13" /> 删除
      </button>
    </div>
  </PanelSection>
</template>
