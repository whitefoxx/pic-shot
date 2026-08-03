<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { Bookmark, Trash2 } from 'lucide-vue-next'
import { useEditorStore } from '@/stores/editor'
import { BUILTIN_TEMPLATES, loadUserTemplates, saveUserTemplates } from '@/lib/templates'
import { clone, deepMerge, uid } from '@/lib/utils'
import type { Template } from '@/types'
import PanelSection from '@/components/ui/PanelSection.vue'

const store = useEditorStore()
const { scene } = storeToRefs(store)

const userTemplates = ref<Template[]>(loadUserTemplates())

function apply(t: Template) {
  deepMerge(scene.value as unknown as Record<string, unknown>, clone(t.patch))
}

function saveCurrent() {
  const name = window.prompt('给这个模板起个名字', `我的模板 ${userTemplates.value.length + 1}`)
  if (!name) return
  const s = scene.value
  const t: Template = {
    id: uid('tpl'),
    name,
    swatch:
      s.background.kind === 'mesh'
        ? s.background.mesh[0] || s.background.color
        : s.background.kind === 'solid'
          ? s.background.color
          : `linear-gradient(${s.background.angle}deg, ${s.background.stops
              .map((x) => x.color)
              .join(',')})`,
    patch: {
      background: clone(s.background),
      frame: clone(s.frame),
      transform: clone(s.transform),
      shadow: clone(s.shadow),
      watermark: clone(s.watermark),
      caption: clone(s.caption),
    },
  }
  userTemplates.value = [t, ...userTemplates.value]
  saveUserTemplates(userTemplates.value)
}

function remove(id: string) {
  userTemplates.value = userTemplates.value.filter((t) => t.id !== id)
  saveUserTemplates(userTemplates.value)
}
</script>

<template>
  <PanelSection title="一键风格">
    <div class="grid grid-cols-2 gap-2">
      <button
        v-for="t in BUILTIN_TEMPLATES"
        :key="t.id"
        class="group overflow-hidden rounded-xl text-left transition-transform hover:-translate-y-0.5"
        style="border: 1px solid var(--app-border)"
        @click="apply(t)"
      >
        <div class="h-12 w-full" :style="{ background: t.swatch }" />
        <div class="px-2 py-1.5 text-[11.5px] font-medium" style="background: var(--app-panel-2)">
          {{ t.name }}
        </div>
      </button>
    </div>
  </PanelSection>

  <PanelSection title="我的模板">
    <button class="btn btn-soft btn-md w-full" @click="saveCurrent">
      <Bookmark :size="14" /> 保存当前风格
    </button>
    <div v-if="!userTemplates.length" class="text-[11.5px]" style="color: var(--app-text-faint)">
      保存后会存在浏览器本地，换设备不会同步。
    </div>
    <div v-else class="grid grid-cols-2 gap-2">
      <div
        v-for="t in userTemplates"
        :key="t.id"
        class="group relative overflow-hidden rounded-xl"
        style="border: 1px solid var(--app-border)"
      >
        <button class="block w-full text-left" @click="apply(t)">
          <div class="h-12 w-full" :style="{ background: t.swatch }" />
          <div class="truncate px-2 py-1.5 text-[11.5px]" style="background: var(--app-panel-2)">
            {{ t.name }}
          </div>
        </button>
        <button
          class="absolute top-1 right-1 rounded-md p-1 opacity-0 transition-opacity group-hover:opacity-100"
          style="background: rgb(0 0 0 / 0.5); color: #fff"
          @click="remove(t.id)"
        >
          <Trash2 :size="12" />
        </button>
      </div>
    </div>
  </PanelSection>
</template>
