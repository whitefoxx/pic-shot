<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useEditorStore } from '@/stores/editor'
import { FRAMES, getFrame } from '@/lib/frames'
import { DEVICES } from '@/lib/devices'
import PanelSection from '@/components/ui/PanelSection.vue'
import SwitchField from '@/components/ui/SwitchField.vue'
import ColorField from '@/components/ui/ColorField.vue'

const store = useEditorStore()
const { scene } = storeToRefs(store)

const GROUPS = ['手机', '平板', '电脑', '手表'] as const

// only surface the switches the active frame actually renders
const spec = computed(() => getFrame(scene.value.frame.window))
const deviceActive = computed(() => scene.value.frame.device !== 'none')
const canControls = computed(
  () => !deviceActive.value && ['macos', 'browser', 'arc', 'windows'].includes(spec.value.style),
)
const canUrl = computed(
  () => !deviceActive.value && ['browser', 'arc', 'windows'].includes(spec.value.style),
)
const canTitle = computed(
  () => !deviceActive.value && ['macos', 'windows', 'photo'].includes(spec.value.style),
)

function pickWindow(id: string) {
  scene.value.frame.window = id as never
  scene.value.frame.device = 'none'
}

function pickDevice(id: string) {
  scene.value.frame.device = scene.value.frame.device === id ? 'none' : (id as never)
  if (scene.value.frame.device !== 'none') scene.value.frame.window = 'none'
}
</script>

<template>
  <PanelSection title="窗口外壳">
    <div class="grid grid-cols-2 gap-1.5">
      <button
        v-for="f in FRAMES"
        :key="f.id"
        class="btn btn-soft btn-sm !justify-start !px-2 !text-[11.5px]"
        :style="
          scene.frame.window === f.id && scene.frame.device === 'none'
            ? { borderColor: 'var(--color-brand-500)', background: 'var(--app-active)' }
            : {}
        "
        @click="pickWindow(f.id)"
      >
        <span
          class="h-3.5 w-5 shrink-0 rounded-[3px]"
          :style="{
            background:
              f.theme === 'dark'
                ? 'linear-gradient(180deg,#3a3f49 40%,#111)'
                : f.theme === 'glass'
                  ? 'linear-gradient(180deg,rgba(255,255,255,.7),rgba(255,255,255,.2))'
                  : 'linear-gradient(180deg,#f4f5f7 40%,#111)',
            border: '1px solid var(--app-border-strong)',
          }"
        />
        <span class="truncate">{{ f.name }}</span>
      </button>
    </div>
  </PanelSection>

  <PanelSection v-if="canControls || canUrl || canTitle" title="窗口内容">
    <SwitchField
      v-if="canControls"
      v-model="scene.frame.showControls"
      :label="spec.style === 'windows' ? '窗口按钮' : '红黄绿按钮'"
    />
    <template v-if="canUrl">
      <SwitchField v-model="scene.frame.showUrl" label="显示地址栏" />
      <input
        v-if="scene.frame.showUrl"
        v-model="scene.frame.url"
        class="input"
        placeholder="example.com"
      />
    </template>
    <template v-if="canTitle">
      <SwitchField v-model="scene.frame.showTitle" label="显示标题" />
      <input
        v-if="scene.frame.showTitle"
        v-model="scene.frame.title"
        class="input"
        placeholder="窗口标题"
      />
    </template>
  </PanelSection>

  <PanelSection title="设备外壳">
    <template v-for="g in GROUPS" :key="g">
      <div class="field-label">{{ g }}</div>
      <div class="grid grid-cols-2 gap-1.5">
        <button
          v-for="d in DEVICES.filter((x) => x.group === g)"
          :key="d.id"
          class="btn btn-soft btn-sm !px-2 !text-[11.5px]"
          :style="
            scene.frame.device === d.id
              ? { borderColor: 'var(--color-brand-500)', background: 'var(--app-active)' }
              : {}
          "
          @click="pickDevice(d.id)"
        >
          {{ d.name }}
        </button>
      </div>
    </template>
    <ColorField
      v-if="scene.frame.device !== 'none'"
      v-model="scene.frame.deviceColor"
      label="屏幕底色"
    />
    <p class="text-[11.5px] leading-relaxed" style="color: var(--app-text-faint)">
      设备外壳会把画面裁剪成屏幕比例；想保留完整截图就用上面的窗口外壳。
    </p>
  </PanelSection>
</template>
