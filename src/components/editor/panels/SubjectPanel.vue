<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { Crop, FlipHorizontal2, FlipVertical2, Trash2, Undo2, Upload } from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import { loadImageSize, readFileAsDataUrl } from '@/lib/utils'
import { croppedNaturalSize } from '@/lib/image'
import { CODE_LANGS, CODE_THEMES } from '@/lib/highlighter'
import PanelSection from '@/components/ui/PanelSection.vue'
import SliderField from '@/components/ui/SliderField.vue'
import ColorField from '@/components/ui/ColorField.vue'
import SegmentedField from '@/components/ui/SegmentedField.vue'
import SelectField from '@/components/ui/SelectField.vue'
import SwitchField from '@/components/ui/SwitchField.vue'

const store = useEditorStore()
const { scene } = storeToRefs(store)

const fileInput = ref<HTMLInputElement | null>(null)
const avatarInput = ref<HTMLInputElement | null>(null)
const mediaInput = ref<HTMLInputElement | null>(null)
const logoInput = ref<HTMLInputElement | null>(null)

async function onMainFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  const src = await readFileAsDataUrl(f)
  const { width, height } = await loadImageSize(src)
  store.setImage(src, width, height)
  ;(e.target as HTMLInputElement).value = ''
}

async function pickInto(e: Event, set: (src: string) => void) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  set(await readFileAsDataUrl(f))
  ;(e.target as HTMLInputElement).value = ''
}

function parseHighlight(v: string) {
  scene.value.code.highlightLines = v
    .split(/[,，\s]+/)
    .flatMap((part) => {
      const m = part.match(/^(\d+)-(\d+)$/)
      if (m) {
        const [a, b] = [Number(m[1]), Number(m[2])]
        return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)
      }
      const n = Number(part)
      return Number.isFinite(n) && n > 0 ? [n] : []
    })
}
</script>

<template>
  <!-- ══ 图片 ══════════════════════════════════════════ -->
  <template v-if="scene.subjectKind === 'image'">
    <PanelSection title="图片">
      <button class="btn btn-soft btn-md w-full" @click="fileInput?.click()">
        <Upload :size="14" />
        {{ scene.image.src ? '换一张图' : '上传图片' }}
      </button>
      <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onMainFile" />
      <p v-if="scene.image.src" class="text-[11.5px]" style="color: var(--app-text-faint)">
        原图 {{ scene.image.naturalWidth }} × {{ scene.image.naturalHeight }}
        <template v-if="scene.image.crop">
          · 裁剪后 {{ croppedNaturalSize(scene.image).w }} ×
          {{ croppedNaturalSize(scene.image).h }}
        </template>
      </p>
      <div v-if="scene.image.src" class="flex gap-1.5">
        <button class="btn btn-soft btn-md flex-1" @click="store.cropping = true">
          <Crop :size="14" /> 裁剪
        </button>
        <button
          v-if="scene.image.crop"
          class="btn btn-ghost btn-md !px-2"
          title="清除裁剪"
          @click="scene.image.crop = null"
        >
          <Undo2 :size="14" />
        </button>
      </div>
      <div class="grid grid-cols-2 gap-1.5">
        <button
          class="btn btn-soft btn-sm"
          :style="scene.image.flipX ? { borderColor: 'var(--color-brand-500)' } : {}"
          @click="scene.image.flipX = !scene.image.flipX"
        >
          <FlipHorizontal2 :size="13" /> 水平翻转
        </button>
        <button
          class="btn btn-soft btn-sm"
          :style="scene.image.flipY ? { borderColor: 'var(--color-brand-500)' } : {}"
          @click="scene.image.flipY = !scene.image.flipY"
        >
          <FlipVertical2 :size="13" /> 垂直翻转
        </button>
      </div>
    </PanelSection>

    <PanelSection title="调色">
      <SliderField v-model="scene.image.brightness" label="亮度" :min="20" :max="200" unit="%" :reset="100" />
      <SliderField v-model="scene.image.contrast" label="对比度" :min="20" :max="200" unit="%" :reset="100" />
      <SliderField v-model="scene.image.saturation" label="饱和度" :min="0" :max="220" unit="%" :reset="100" />
      <SliderField v-model="scene.image.grayscale" label="黑白" :min="0" :max="100" unit="%" :reset="0" />
      <SliderField v-model="scene.image.blur" label="模糊" :min="0" :max="24" unit="px" :reset="0" />
    </PanelSection>
  </template>

  <!-- ══ 代码 ══════════════════════════════════════════ -->
  <template v-else-if="scene.subjectKind === 'code'">
    <PanelSection title="代码">
      <textarea
        v-model="scene.code.code"
        rows="10"
        spellcheck="false"
        class="input h-auto resize-y py-2 font-mono !text-[12px] leading-relaxed"
      />
      <div class="grid grid-cols-2 gap-2">
        <SelectField v-model="scene.code.lang" label="语言" :options="CODE_LANGS" />
        <SelectField v-model="scene.code.theme" label="主题" :options="CODE_THEMES" />
      </div>
    </PanelSection>

    <PanelSection title="排版">
      <SwitchField v-model="scene.code.showFileName" label="显示标题栏" />
      <input
        v-if="scene.code.showFileName"
        v-model="scene.code.fileName"
        class="input"
        placeholder="文件名"
      />
      <SwitchField v-model="scene.code.showLineNumbers" label="显示行号" />
      <SwitchField v-model="scene.code.wrap" label="自动换行" />
      <SliderField v-model="scene.code.fontSize" label="字号" :min="10" :max="28" unit="px" :reset="15" />
      <SliderField v-model="scene.code.lineHeight" label="行高" :min="1.1" :max="2.4" :step="0.05" :reset="1.65" />
      <SliderField v-model="scene.code.padding" label="内边距" :min="8" :max="72" unit="px" :reset="28" />
      <div>
        <div class="field-label mb-1.5">高亮行（如 3,5-8）</div>
        <input
          class="input"
          :value="scene.code.highlightLines.join(',')"
          placeholder="留空则不高亮"
          @change="parseHighlight(($event.target as HTMLInputElement).value)"
        />
      </div>
    </PanelSection>
  </template>

  <!-- ══ 社交帖 ════════════════════════════════════════ -->
  <template v-else-if="scene.subjectKind === 'social'">
    <PanelSection title="平台">
      <div class="grid grid-cols-3 gap-1.5">
        <button
          v-for="p in [
            { v: 'x', l: 'X / 推文' },
            { v: 'bluesky', l: 'Bluesky' },
            { v: 'linkedin', l: 'LinkedIn' },
            { v: 'reddit', l: 'Reddit' },
            { v: 'instagram', l: 'Instagram' },
            { v: 'youtube', l: 'YouTube' },
            { v: 'testimonial', l: '推荐语' },
          ]"
          :key="p.v"
          class="btn btn-soft btn-sm !px-1 !text-[11.5px]"
          :style="
            scene.social.platform === p.v
              ? { borderColor: 'var(--color-brand-500)', color: 'var(--app-text)' }
              : {}
          "
          @click="scene.social.platform = p.v as never"
        >
          {{ p.l }}
        </button>
      </div>
      <SegmentedField
        v-model="scene.social.theme"
        label="配色"
        :options="[
          { value: 'light', label: '浅色' },
          { value: 'dim', label: '暗蓝' },
          { value: 'dark', label: '纯黑' },
        ]"
      />
    </PanelSection>

    <PanelSection title="内容">
      <div class="grid grid-cols-2 gap-2">
        <div>
          <div class="field-label mb-1.5">昵称</div>
          <input v-model="scene.social.name" class="input" />
        </div>
        <div>
          <div class="field-label mb-1.5">用户名</div>
          <input v-model="scene.social.handle" class="input" />
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button class="btn btn-soft btn-sm flex-1" @click="avatarInput?.click()">
          <Upload :size="12" /> 头像
        </button>
        <button
          v-if="scene.social.avatar"
          class="btn btn-ghost btn-sm !px-2"
          @click="scene.social.avatar = null"
        >
          <Trash2 :size="13" />
        </button>
        <button class="btn btn-soft btn-sm flex-1" @click="mediaInput?.click()">
          <Upload :size="12" /> 配图
        </button>
        <button
          v-if="scene.social.media"
          class="btn btn-ghost btn-sm !px-2"
          @click="scene.social.media = null"
        >
          <Trash2 :size="13" />
        </button>
      </div>
      <input
        ref="avatarInput"
        type="file"
        accept="image/*"
        class="hidden"
        @change="pickInto($event, (s) => (scene.social.avatar = s))"
      />
      <input
        ref="mediaInput"
        type="file"
        accept="image/*"
        class="hidden"
        @change="pickInto($event, (s) => (scene.social.media = s))"
      />

      <template v-if="['reddit', 'youtube'].includes(scene.social.platform)">
        <div>
          <div class="field-label mb-1.5">标题</div>
          <input v-model="scene.social.title" class="input" />
        </div>
      </template>
      <div v-if="scene.social.platform === 'reddit'">
        <div class="field-label mb-1.5">版块</div>
        <input v-model="scene.social.subreddit" class="input" />
      </div>
      <div v-if="['linkedin', 'testimonial'].includes(scene.social.platform)">
        <div class="field-label mb-1.5">头衔</div>
        <input v-model="scene.social.role" class="input" />
      </div>
      <div v-if="scene.social.platform === 'youtube'">
        <div class="field-label mb-1.5">频道</div>
        <input v-model="scene.social.channel" class="input" />
      </div>

      <div v-if="scene.social.platform !== 'youtube'">
        <div class="field-label mb-1.5">正文</div>
        <textarea v-model="scene.social.text" rows="5" class="input h-auto resize-y py-2" />
      </div>

      <SliderField
        v-if="scene.social.platform === 'testimonial'"
        v-model="scene.social.rating"
        label="评分"
        :min="0"
        :max="5"
      />
      <div>
        <div class="field-label mb-1.5">时间</div>
        <input v-model="scene.social.time" class="input" />
      </div>
      <SwitchField v-model="scene.social.verified" label="认证标识" />
      <SwitchField v-model="scene.social.showStats" label="显示互动数据" />
      <div v-if="scene.social.showStats" class="grid grid-cols-2 gap-2">
        <input v-model="scene.social.likes" class="input" placeholder="点赞" />
        <input v-model="scene.social.reposts" class="input" placeholder="转发" />
        <input v-model="scene.social.replies" class="input" placeholder="评论" />
        <input v-model="scene.social.views" class="input" placeholder="浏览" />
      </div>
    </PanelSection>
  </template>

  <!-- ══ 二维码 ════════════════════════════════════════ -->
  <template v-else-if="scene.subjectKind === 'qr'">
    <PanelSection title="内容">
      <textarea
        v-model="scene.qr.text"
        rows="3"
        class="input h-auto resize-y py-2 font-mono !text-[12px]"
        placeholder="网址或任意文本"
      />
      <div>
        <div class="field-label mb-1.5">下方文字</div>
        <input v-model="scene.qr.label" class="input" placeholder="可留空" />
      </div>
    </PanelSection>

    <PanelSection title="样式">
      <SegmentedField
        v-model="scene.qr.dotStyle"
        label="码点形状"
        :options="[
          { value: 'square', label: '方形' },
          { value: 'rounded', label: '圆角' },
          { value: 'dots', label: '圆点' },
        ]"
      />
      <ColorField v-model="scene.qr.fg" label="前景色" />
      <SwitchField v-model="scene.qr.transparent" label="透明底" />
      <ColorField v-if="!scene.qr.transparent" v-model="scene.qr.bg" label="背景色" />
      <SliderField v-model="scene.qr.size" label="尺寸" :min="180" :max="900" unit="px" :reset="420" />
      <SliderField v-model="scene.qr.margin" label="留白" :min="0" :max="6" :reset="2" />
      <SegmentedField
        v-model="scene.qr.ecc"
        label="纠错等级"
        :options="[
          { value: 'L', label: 'L' },
          { value: 'M', label: 'M' },
          { value: 'Q', label: 'Q' },
          { value: 'H', label: 'H' },
        ]"
      />
      <div class="flex items-center gap-2">
        <button class="btn btn-soft btn-sm flex-1" @click="logoInput?.click()">
          <Upload :size="12" /> 中心 Logo
        </button>
        <button
          v-if="scene.qr.logo"
          class="btn btn-ghost btn-sm !px-2"
          @click="scene.qr.logo = null"
        >
          <Trash2 :size="13" />
        </button>
      </div>
      <input
        ref="logoInput"
        type="file"
        accept="image/*"
        class="hidden"
        @change="pickInto($event, (s) => (scene.qr.logo = s))"
      />
      <SliderField
        v-if="scene.qr.logo"
        v-model="scene.qr.logoSize"
        label="Logo 大小"
        :min="10"
        :max="32"
        unit="%"
      />
      <p class="text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
        加 Logo 时建议把纠错等级调到 H，扫码更稳。
      </p>
    </PanelSection>
  </template>

  <div v-else class="px-3.5 py-6 text-center text-[12.5px]" style="color: var(--app-text-faint)">
    当前是空白画布，用左侧「背景」和「标注」自由创作。
  </div>
</template>
