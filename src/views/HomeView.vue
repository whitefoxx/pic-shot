<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { ArrowRight, Moon, ShieldCheck, Sun, Zap } from 'lucide-vue-next'
import { TOOLS } from '@/lib/tools'
import { useTheme } from '@/composables/useTheme'
import { useWebMcp } from '@/composables/useWebMcp'
import { choice, fieldsToSchema } from '@/lib/webmcp/schema'

const { isDark, toggle } = useTheme()
const router = useRouter()

// The landing page has no canvas, so the editor's tools would be dead ends
// here. Expose the one thing that is actually actionable: the way in.
useWebMcp(() => [
  {
    name: 'open_editor',
    title: '打开 PicShot 编辑器',
    description:
      '进入 PicShot 编辑器，选择要做哪一类图。进去之后会出现一整套编辑工具（载入图片、换背景外壳、加标注、导出 PNG 和视频）。screenshot=截图美化；device=设备套壳；code=代码配图；social=社交帖截图；qr=二维码；canvas=空白画布。',
    inputSchema: fieldsToSchema(
      { tool: choice('要打开哪一类图的编辑器', TOOLS.map((t) => t.id)) },
      ['tool'],
    ),
    async execute(input) {
      const tool = String(input.tool)
      await router.push(`/editor/${tool}`)
      return { opened: tool, hint: '编辑器工具已就绪，先调用 get_editor_state 看当前状态' }
    },
  },
])

const HIGHLIGHTS = [
  { icon: ShieldCheck, title: '图片不出浏览器', desc: '没有上传、没有后端，截图只在本机内存里跑完全程。' },
  { icon: Zap, title: '所见即所得导出', desc: '预览和导出用同一套渲染，最高 4 倍率 PNG / JPG / WebP。' },
  { icon: ArrowRight, title: '一次调好，随时复用', desc: '把当前风格存成模板，下次一键套用，画布状态自动留在本地。' },
]
</script>

<template>
  <div class="relative min-h-full overflow-hidden">
    <!-- ambient background -->
    <div
      class="pointer-events-none absolute inset-x-0 top-0 h-[560px] opacity-70"
      style="
        background:
          radial-gradient(50% 60% at 18% 0%, rgb(99 102 241 / 0.35), transparent 70%),
          radial-gradient(45% 55% at 82% 8%, rgb(168 85 247 / 0.3), transparent 70%),
          radial-gradient(40% 50% at 50% 30%, rgb(6 182 212 / 0.18), transparent 70%);
      "
    />

    <header class="relative mx-auto flex max-w-6xl items-center gap-3 px-6 py-5">
      <img src="/favicon.svg" alt="" class="h-7 w-7" />
      <span class="text-[16px] font-semibold tracking-tight">PicShot</span>
      <span
        class="rounded-full px-2 py-0.5 text-[10.5px] font-medium"
        style="background: var(--app-active); color: var(--app-text-dim)"
      >
        纯前端
      </span>
      <div class="flex-1" />
      <button class="btn btn-ghost btn-sm !px-2" @click="toggle">
        <component :is="isDark ? Sun : Moon" :size="16" />
      </button>
      <RouterLink to="/editor/screenshot" class="btn btn-primary btn-md">开始使用</RouterLink>
    </header>

    <section class="relative mx-auto max-w-6xl px-6 pt-14 pb-16 text-center">
      <h1
        class="mx-auto max-w-3xl text-[42px] leading-[1.12] font-bold tracking-tight sm:text-[56px]"
      >
        把随手截的图，<br class="hidden sm:block" />
        <span
          style="
            background: linear-gradient(100deg, #818cf8, #c084fc 45%, #f472b6);
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
          "
        >
          变成能发出去的图
        </span>
      </h1>
      <p class="mx-auto mt-5 max-w-xl text-[16px] leading-relaxed" style="color: var(--app-text-dim)">
        渐变背景、窗口和真机外壳、3D 倾斜、阴影、标注打码、代码配图、社交帖卡片、二维码 ——
        全部在浏览器里完成，不上传、不排队、不要账号。
      </p>
      <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
        <RouterLink to="/editor/screenshot" class="btn btn-primary !h-11 !px-6 !text-[14px]">
          打开编辑器
          <ArrowRight :size="16" />
        </RouterLink>
        <span class="text-[13px]" style="color: var(--app-text-faint)">
          支持拖拽、⌘V 粘贴截图
        </span>
      </div>
    </section>

    <!-- tools -->
    <section class="relative mx-auto max-w-6xl px-6 pb-6">
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <RouterLink
          v-for="t in TOOLS"
          :key="t.id"
          :to="`/editor/${t.id}`"
          class="group relative overflow-hidden rounded-2xl p-5 transition-all duration-200 hover:-translate-y-1"
          style="background: var(--app-panel); border: 1px solid var(--app-border); box-shadow: var(--app-shadow)"
        >
          <div
            class="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-40"
            :style="{ background: t.accent }"
          />
          <div
            class="flex h-10 w-10 items-center justify-center rounded-xl text-white"
            :style="{ background: t.accent }"
          >
            <component :is="t.icon" :size="19" />
          </div>
          <div class="mt-4 flex items-center gap-2">
            <h3 class="text-[15.5px] font-semibold">{{ t.name }}</h3>
            <span class="text-[12px]" style="color: var(--app-text-faint)">{{ t.tagline }}</span>
          </div>
          <p class="mt-1.5 text-[13.5px] leading-relaxed" style="color: var(--app-text-dim)">
            {{ t.desc }}
          </p>
          <div
            class="mt-4 flex items-center gap-1 text-[13px] font-medium opacity-0 transition-opacity group-hover:opacity-100"
            style="color: var(--color-brand-400)"
          >
            打开 <ArrowRight :size="14" />
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- highlights -->
    <section class="relative mx-auto max-w-6xl px-6 py-16">
      <div class="grid gap-8 sm:grid-cols-3">
        <div v-for="h in HIGHLIGHTS" :key="h.title">
          <component :is="h.icon" :size="18" style="color: var(--color-brand-400)" />
          <h4 class="mt-3 text-[14.5px] font-semibold">{{ h.title }}</h4>
          <p class="mt-1.5 text-[13.5px] leading-relaxed" style="color: var(--app-text-dim)">
            {{ h.desc }}
          </p>
        </div>
      </div>
    </section>

    <footer
      class="relative mx-auto max-w-6xl px-6 py-8 text-[12.5px]"
      style="color: var(--app-text-faint); border-top: 1px solid var(--app-border)"
    >
      PicShot · 所有图片处理都在本地完成
    </footer>
  </div>
</template>
