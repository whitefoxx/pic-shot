<script setup lang="ts">
import { computed } from 'vue'
import type { SocialSubject } from '@/types'

const props = defineProps<{ social: SocialSubject; width: number }>()

const PALETTES = {
  light: {
    bg: '#ffffff',
    fg: '#0f1419',
    dim: '#5b7083',
    border: '#e6e9ec',
    accent: '#1d9bf0',
    chip: '#f2f4f6',
  },
  dim: {
    bg: '#15202b',
    fg: '#f7f9f9',
    dim: '#8b98a5',
    border: '#38444d',
    accent: '#1d9bf0',
    chip: '#1e2c3a',
  },
  dark: {
    bg: '#000000',
    fg: '#e7e9ea',
    dim: '#71767b',
    border: '#2f3336',
    accent: '#1d9bf0',
    chip: '#16181c',
  },
} as const

const p = computed(() => {
  const base = PALETTES[props.social.theme]
  const map: Partial<Record<SocialSubject['platform'], string>> = {
    reddit: '#ff4500',
    linkedin: '#0a66c2',
    instagram: '#e1306c',
    bluesky: '#1185fe',
    testimonial: '#f59e0b',
    youtube: '#ff0000',
  }
  return { ...base, accent: map[props.social.platform] ?? base.accent }
})

/** everything scales off the card width so the card looks right at any size */
const u = computed(() => props.width / 620)
const px = (n: number) => `${n * u.value}px`

const initials = computed(() => props.social.name.trim().slice(0, 1).toUpperCase() || 'A')
const paragraphs = computed(() => props.social.text.split('\n'))
</script>

<template>
  <div
    :style="{
      width: `${width}px`,
      background: p.bg,
      color: p.fg,
      padding: px(24),
      fontSize: px(17),
      lineHeight: 1.45,
    }"
  >
    <!-- ── Testimonial ─────────────────────────────────── -->
    <template v-if="social.platform === 'testimonial'">
      <div class="flex" :style="{ gap: px(3), marginBottom: px(14) }">
        <svg
          v-for="i in 5"
          :key="i"
          :width="u * 20"
          :height="u * 20"
          viewBox="0 0 24 24"
          :fill="i <= social.rating ? p.accent : 'transparent'"
          :stroke="p.accent"
          stroke-width="1.6"
        >
          <path d="M12 2.5l2.9 5.9 6.5.95-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.05 1.1-6.5-4.7-4.6 6.5-.95z" />
        </svg>
      </div>
      <p :style="{ fontSize: px(21), lineHeight: 1.5, fontWeight: 500, marginBottom: px(20) }">
        <template v-for="(l, i) in paragraphs" :key="i">{{ l }}<br v-if="i < paragraphs.length - 1" /></template>
      </p>
      <div class="flex items-center" :style="{ gap: px(12) }">
        <div
          class="shrink-0 overflow-hidden rounded-full"
          :style="{ width: px(46), height: px(46), background: p.chip }"
        >
          <img v-if="social.avatar" :src="social.avatar" class="h-full w-full object-cover" alt="" />
          <div
            v-else
            class="flex h-full w-full items-center justify-center font-bold"
            :style="{ background: p.accent, color: '#fff', fontSize: px(20) }"
          >
            {{ initials }}
          </div>
        </div>
        <div class="min-w-0">
          <div class="truncate font-bold" :style="{ fontSize: px(16) }">{{ social.name }}</div>
          <div class="truncate" :style="{ fontSize: px(14), color: p.dim }">{{ social.role }}</div>
        </div>
      </div>
    </template>

    <!-- ── YouTube card ────────────────────────────────── -->
    <template v-else-if="social.platform === 'youtube'">
      <div
        class="overflow-hidden"
        :style="{ borderRadius: px(12), background: p.chip, aspectRatio: '16/9' }"
      >
        <img v-if="social.media" :src="social.media" class="h-full w-full object-cover" alt="" />
        <div
          v-else
          class="flex h-full w-full items-center justify-center"
          :style="{ color: p.dim, fontSize: px(14) }"
        >
          16:9 封面
        </div>
      </div>
      <div class="flex" :style="{ gap: px(12), marginTop: px(14) }">
        <div
          class="shrink-0 overflow-hidden rounded-full"
          :style="{ width: px(38), height: px(38), background: p.accent }"
        >
          <img v-if="social.avatar" :src="social.avatar" class="h-full w-full object-cover" alt="" />
          <div
            v-else
            class="flex h-full w-full items-center justify-center font-bold text-white"
            :style="{ fontSize: px(17) }"
          >
            {{ initials }}
          </div>
        </div>
        <div class="min-w-0">
          <div class="font-semibold" :style="{ fontSize: px(17), lineHeight: 1.3 }">
            {{ social.title }}
          </div>
          <div :style="{ fontSize: px(14), color: p.dim, marginTop: px(5) }">
            {{ social.channel }} · {{ social.views }} 次观看 · {{ social.time }}
          </div>
        </div>
      </div>
    </template>

    <!-- ── Reddit ──────────────────────────────────────── -->
    <template v-else-if="social.platform === 'reddit'">
      <div class="flex items-center" :style="{ gap: px(8), fontSize: px(14) }">
        <div
          class="shrink-0 rounded-full"
          :style="{ width: px(26), height: px(26), background: p.accent }"
        />
        <span class="font-bold">r/{{ social.subreddit }}</span>
        <span :style="{ color: p.dim }">· u/{{ social.handle }} · {{ social.time }}</span>
      </div>
      <div :style="{ fontSize: px(20), fontWeight: 600, margin: `${px(12)} 0 ${px(8)}` }">
        {{ social.title }}
      </div>
      <p :style="{ fontSize: px(16), color: p.dim, lineHeight: 1.5 }">
        <template v-for="(l, i) in paragraphs" :key="i">{{ l }}<br v-if="i < paragraphs.length - 1" /></template>
      </p>
      <img
        v-if="social.media"
        :src="social.media"
        class="w-full object-cover"
        :style="{ borderRadius: px(10), marginTop: px(12), border: `1px solid ${p.border}` }"
        alt=""
      />
      <div
        v-if="social.showStats"
        class="flex items-center"
        :style="{ gap: px(18), marginTop: px(14), fontSize: px(14), color: p.dim }"
      >
        <span
          class="flex items-center"
          :style="{
            gap: px(6),
            background: p.chip,
            padding: `${px(6)} ${px(12)}`,
            borderRadius: px(99),
          }"
        >
          <svg :width="u * 16" :height="u * 16" viewBox="0 0 24 24" :fill="p.accent">
            <path d="M12 4l8 9h-5v7H9v-7H4z" />
          </svg>
          <b :style="{ color: p.fg }">{{ social.upvotes }}</b>
        </span>
        <span
          class="flex items-center"
          :style="{
            gap: px(6),
            background: p.chip,
            padding: `${px(6)} ${px(12)}`,
            borderRadius: px(99),
          }"
        >
          <svg
            :width="u * 15"
            :height="u * 15"
            viewBox="0 0 24 24"
            fill="none"
            :stroke="p.dim"
            stroke-width="2"
          >
            <path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z" />
          </svg>
          {{ social.replies }}
        </span>
      </div>
    </template>

    <!-- ── Instagram ───────────────────────────────────── -->
    <template v-else-if="social.platform === 'instagram'">
      <div class="flex items-center" :style="{ gap: px(10), marginBottom: px(14) }">
        <div
          class="shrink-0 rounded-full"
          :style="{
            width: px(40),
            height: px(40),
            padding: px(2),
            background: 'linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)',
          }"
        >
          <div
            class="h-full w-full overflow-hidden rounded-full"
            :style="{ background: p.bg, padding: px(2) }"
          >
            <img
              v-if="social.avatar"
              :src="social.avatar"
              class="h-full w-full rounded-full object-cover"
              alt=""
            />
            <div
              v-else
              class="flex h-full w-full items-center justify-center rounded-full font-bold text-white"
              :style="{ background: p.accent, fontSize: px(16) }"
            >
              {{ initials }}
            </div>
          </div>
        </div>
        <div class="min-w-0 flex-1">
          <div class="truncate font-semibold" :style="{ fontSize: px(15) }">{{ social.handle }}</div>
        </div>
        <span :style="{ color: p.dim, fontSize: px(18) }">···</span>
      </div>
      <div
        class="overflow-hidden"
        :style="{ background: p.chip, aspectRatio: '1/1', borderRadius: px(6) }"
      >
        <img v-if="social.media" :src="social.media" class="h-full w-full object-cover" alt="" />
        <div
          v-else
          class="flex h-full w-full items-center justify-center"
          :style="{ color: p.dim, fontSize: px(14) }"
        >
          方形图片
        </div>
      </div>
      <div class="flex items-center" :style="{ gap: px(16), margin: `${px(12)} 0 ${px(8)}` }">
        <svg
          :width="u * 24"
          :height="u * 24"
          viewBox="0 0 24 24"
          fill="#ef4444"
          stroke="#ef4444"
          stroke-width="1.6"
        >
          <path d="M12 21s-7.5-4.7-9.3-9A5.2 5.2 0 0 1 12 6.5 5.2 5.2 0 0 1 21.3 12c-1.8 4.3-9.3 9-9.3 9z" />
        </svg>
        <svg
          :width="u * 24"
          :height="u * 24"
          viewBox="0 0 24 24"
          fill="none"
          :stroke="p.fg"
          stroke-width="1.7"
        >
          <path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z" />
        </svg>
        <svg
          :width="u * 24"
          :height="u * 24"
          viewBox="0 0 24 24"
          fill="none"
          :stroke="p.fg"
          stroke-width="1.7"
        >
          <path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />
        </svg>
      </div>
      <div class="font-semibold" :style="{ fontSize: px(15) }">{{ social.likes }} 次赞</div>
      <p :style="{ fontSize: px(15), marginTop: px(5) }">
        <b>{{ social.handle }}</b>
        <span :style="{ marginLeft: px(6) }">
          <template v-for="(l, i) in paragraphs" :key="i">{{ l }}<br v-if="i < paragraphs.length - 1" /></template>
        </span>
      </p>
    </template>

    <!-- ── X / Bluesky / LinkedIn ──────────────────────── -->
    <template v-else>
      <div class="flex" :style="{ gap: px(13) }">
        <div
          class="shrink-0 overflow-hidden rounded-full"
          :style="{ width: px(50), height: px(50), background: p.chip }"
        >
          <img v-if="social.avatar" :src="social.avatar" class="h-full w-full object-cover" alt="" />
          <div
            v-else
            class="flex h-full w-full items-center justify-center font-bold text-white"
            :style="{ background: p.accent, fontSize: px(22) }"
          >
            {{ initials }}
          </div>
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex items-center" :style="{ gap: px(5) }">
            <span class="truncate font-bold" :style="{ fontSize: px(17) }">{{ social.name }}</span>
            <svg
              v-if="social.verified"
              :width="u * 19"
              :height="u * 19"
              viewBox="0 0 24 24"
              :fill="p.accent"
              class="shrink-0"
            >
              <path
                d="M12 1.6l2.4 2 3.1-.4 1.3 2.9 2.9 1.3-.4 3.1 2 2.4-2 2.4.4 3.1-2.9 1.3-1.3 2.9-3.1-.4-2.4 2-2.4-2-3.1.4-1.3-2.9-2.9-1.3.4-3.1-2-2.4 2-2.4-.4-3.1 2.9-1.3 1.3-2.9 3.1.4z"
              />
              <path d="M10.6 15.8l-3.2-3.2 1.4-1.4 1.8 1.8 4.6-4.6 1.4 1.4z" fill="#fff" />
            </svg>
            <span
              v-if="social.platform !== 'linkedin'"
              class="truncate"
              :style="{ fontSize: px(16), color: p.dim }"
            >
              @{{ social.handle }}
            </span>
          </div>
          <div
            v-if="social.platform === 'linkedin'"
            class="truncate"
            :style="{ fontSize: px(14), color: p.dim }"
          >
            {{ social.role }}
          </div>

          <p :style="{ fontSize: px(18), lineHeight: 1.5, marginTop: px(8), whiteSpace: 'pre-wrap' }">
            {{ social.text }}
          </p>

          <img
            v-if="social.media"
            :src="social.media"
            class="w-full object-cover"
            :style="{ borderRadius: px(14), marginTop: px(12), border: `1px solid ${p.border}` }"
            alt=""
          />

          <div :style="{ fontSize: px(14), color: p.dim, marginTop: px(12) }">{{ social.time }}</div>

          <template v-if="social.showStats">
            <div
              :style="{
                borderTop: `1px solid ${p.border}`,
                margin: `${px(12)} 0`,
              }"
            />
            <div class="flex items-center" :style="{ gap: px(26), fontSize: px(14), color: p.dim }">
              <span class="flex items-center" :style="{ gap: px(6) }">
                <svg
                  :width="u * 17"
                  :height="u * 17"
                  viewBox="0 0 24 24"
                  fill="none"
                  :stroke="p.dim"
                  stroke-width="1.9"
                >
                  <path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z" />
                </svg>
                {{ social.replies }}
              </span>
              <span class="flex items-center" :style="{ gap: px(6) }">
                <svg
                  :width="u * 17"
                  :height="u * 17"
                  viewBox="0 0 24 24"
                  fill="none"
                  :stroke="p.dim"
                  stroke-width="1.9"
                >
                  <path d="M17 2l4 4-4 4M21 6H8a4 4 0 0 0-4 4v1M7 22l-4-4 4-4M3 18h13a4 4 0 0 0 4-4v-1" />
                </svg>
                {{ social.reposts }}
              </span>
              <span class="flex items-center" :style="{ gap: px(6) }">
                <svg :width="u * 17" :height="u * 17" viewBox="0 0 24 24" fill="#f91880">
                  <path d="M12 21s-7.5-4.7-9.3-9A5.2 5.2 0 0 1 12 6.5 5.2 5.2 0 0 1 21.3 12c-1.8 4.3-9.3 9-9.3 9z" />
                </svg>
                {{ social.likes }}
              </span>
              <span class="flex items-center" :style="{ gap: px(6) }">
                <svg
                  :width="u * 17"
                  :height="u * 17"
                  viewBox="0 0 24 24"
                  fill="none"
                  :stroke="p.dim"
                  stroke-width="1.9"
                >
                  <path d="M4 20V10M10 20V4M16 20v-7M22 20V8" />
                </svg>
                {{ social.views }}
              </span>
            </div>
          </template>
        </div>
      </div>
    </template>
  </div>
</template>
