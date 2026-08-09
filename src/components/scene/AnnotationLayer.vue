<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { Annotation } from '@/types'
import { clamp, withAlpha } from '@/lib/utils'

const props = defineProps<{
  annotations: Annotation[]
  canvasW: number
  canvasH: number
  interactive?: boolean
  selected?: string | null
}>()

const emit = defineEmits<{
  (e: 'select', id: string | null): void
  (e: 'update', id: string, patch: Partial<Annotation>): void
  (e: 'commit'): void
}>()

const root = ref<HTMLElement | null>(null)
/** annotation metrics are authored against a 1000px-wide canvas */
const k = computed(() => props.canvasW / 1000)

const editingId = ref<string | null>(null)
/**
 * Text shown while a node is being edited. Binding `a.text` directly would
 * re-render the contenteditable on every keystroke and throw the caret back to
 * the start, so during an edit the template renders this frozen snapshot and
 * the DOM itself is the source of truth until blur.
 */
const editSnapshot = ref('')

async function beginEdit(a: Annotation, ev: Event) {
  if (!props.interactive || a.kind !== 'text') return
  const host = ev.currentTarget as HTMLElement
  editSnapshot.value = a.text
  editingId.value = a.id
  // the div only becomes contenteditable on the next render — focus it
  // ourselves, otherwise keystrokes keep going to the window
  await nextTick()
  const el = host.querySelector<HTMLElement>('[contenteditable]')
  if (!el) return
  el.focus()
  window.getSelection()?.selectAllChildren(el)
}

function box(a: Annotation) {
  const left = Math.min(a.x, a.x + a.w)
  const top = Math.min(a.y, a.y + a.h)
  return { left, top, width: Math.abs(a.w), height: Math.abs(a.h) }
}

function pxBox(a: Annotation) {
  const b = box(a)
  return {
    w: (b.width / 100) * props.canvasW,
    h: (b.height / 100) * props.canvasH,
  }
}

function wrapStyle(a: Annotation) {
  const b = box(a)
  return {
    left: `${b.left}%`,
    top: `${b.top}%`,
    width: `${b.width}%`,
    height: `${b.height}%`,
    opacity: String(a.opacity / 100),
    transform: a.rotate ? `rotate(${a.rotate}deg)` : undefined,
  }
}

// --- arrow / line geometry --------------------------------------------------

function endpoints(a: Annotation) {
  const { w, h } = pxBox(a)
  const sx = a.w >= 0 ? 0 : w
  const sy = a.h >= 0 ? 0 : h
  return { sx, sy, ex: w - sx, ey: h - sy, w, h }
}

function arrowPath(a: Annotation) {
  const { sx, sy, ex, ey } = endpoints(a)
  if (!a.curve) return `M ${sx} ${sy} L ${ex} ${ey}`
  const mx = (sx + ex) / 2
  const my = (sy + ey) / 2
  const dx = ex - sx
  const dy = ey - sy
  const len = Math.hypot(dx, dy) || 1
  const off = (a.curve / 100) * len * 0.5
  return `M ${sx} ${sy} Q ${mx - (dy / len) * off} ${my + (dx / len) * off} ${ex} ${ey}`
}

function arrowHead(a: Annotation) {
  const { sx, sy, ex, ey } = endpoints(a)
  const size = a.strokeWidth * k.value * 3.4
  let dx = ex - sx
  let dy = ey - sy
  if (a.curve) {
    const mx = (sx + ex) / 2
    const my = (sy + ey) / 2
    const len = Math.hypot(dx, dy) || 1
    const off = (a.curve / 100) * len * 0.5
    const cx = mx - (dy / len) * off
    const cy = my + (dx / len) * off
    dx = ex - cx
    dy = ey - cy
  }
  const ang = Math.atan2(dy, dx)
  const p = (t: number, r: number) =>
    `${ex - Math.cos(ang + t) * r},${ey - Math.sin(ang + t) * r}`
  return `${ex},${ey} ${p(0.42, size)} ${p(-0.42, size)}`
}

// --- interaction ------------------------------------------------------------

type DragMode = 'move' | 'p1' | 'p2' | 'nw' | 'ne' | 'sw' | 'se'

function startDrag(ev: PointerEvent, a: Annotation, mode: DragMode) {
  if (!props.interactive) return
  ev.stopPropagation()
  // NO preventDefault here: cancelling the pointerdown suppresses the synthetic
  // click/dblclick that selection and text editing rely on. Text selection is
  // prevented by `select-none` on the wrapper instead.
  emit('select', a.id)
  const rect = root.value?.getBoundingClientRect()
  if (!rect) return
  const startX = ev.clientX
  const startY = ev.clientY
  const orig = { x: a.x, y: a.y, w: a.w, h: a.h }
  const target = ev.currentTarget as HTMLElement
  target.setPointerCapture(ev.pointerId)

  const onMove = (e: PointerEvent) => {
    const dx = ((e.clientX - startX) / rect.width) * 100
    const dy = ((e.clientY - startY) / rect.height) * 100
    const snap = e.shiftKey
    const patch: Partial<Annotation> = {}
    if (mode === 'move') {
      patch.x = clamp(orig.x + dx, -50, 150)
      patch.y = clamp(orig.y + dy, -50, 150)
    } else if (mode === 'p1') {
      patch.x = orig.x + dx
      patch.y = orig.y + dy
      patch.w = orig.w - dx
      patch.h = orig.h - dy
    } else if (mode === 'p2') {
      patch.w = orig.w + dx
      patch.h = orig.h + dy
    } else {
      const east = mode === 'ne' || mode === 'se'
      const south = mode === 'se' || mode === 'sw'
      if (east) patch.w = Math.max(1, orig.w + dx)
      else {
        patch.x = orig.x + dx
        patch.w = Math.max(1, orig.w - dx)
      }
      if (south) patch.h = Math.max(1, orig.h + dy)
      else {
        patch.y = orig.y + dy
        patch.h = Math.max(1, orig.h - dy)
      }
      if (snap && patch.w !== undefined) {
        const ratio = orig.h / orig.w || 1
        patch.h = patch.w * ratio
      }
    }
    emit('update', a.id, patch)
  }
  const onUp = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    emit('commit')
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

function onTextInput(ev: Event, a: Annotation) {
  emit('update', a.id, { text: (ev.target as HTMLElement).innerText })
}

const HANDLES: { mode: DragMode; cls: string; cursor: string }[] = [
  { mode: 'nw', cls: 'left-0 top-0 -translate-x-1/2 -translate-y-1/2', cursor: 'nwse-resize' },
  { mode: 'ne', cls: 'right-0 top-0 translate-x-1/2 -translate-y-1/2', cursor: 'nesw-resize' },
  { mode: 'sw', cls: 'left-0 bottom-0 -translate-x-1/2 translate-y-1/2', cursor: 'nesw-resize' },
  { mode: 'se', cls: 'right-0 bottom-0 translate-x-1/2 translate-y-1/2', cursor: 'nwse-resize' },
]
</script>

<template>
  <!-- the layer itself must stay transparent to the pointer: it sits above the
       subject, and an auto hit-box here would swallow every subject drag -->
  <div ref="root" class="pointer-events-none absolute inset-0">
    <div
      v-for="a in annotations"
      :key="a.id"
      class="absolute select-none"
      :class="interactive ? 'pointer-events-auto cursor-move' : ''"
      :style="wrapStyle(a)"
      @pointerdown="startDrag($event, a, 'move')"
      @dblclick="beginEdit(a, $event)"
      @click.stop
    >
      <!-- ── rect / ellipse / highlight ─────────────── -->
      <div
        v-if="a.kind === 'rect' || a.kind === 'ellipse' || a.kind === 'highlight'"
        class="h-full w-full"
        :style="{
          border:
            a.color === 'transparent' ? undefined : `${a.strokeWidth * k}px solid ${a.color}`,
          background: a.fill,
          borderRadius:
            a.kind === 'ellipse' ? '50%' : `${(a.kind === 'highlight' ? 4 : a.radius) * k}px`,
        }"
      />

      <!-- ── arrow / line ───────────────────────────── -->
      <svg
        v-else-if="a.kind === 'arrow' || a.kind === 'line'"
        class="overflow-visible"
        :width="pxBox(a).w"
        :height="pxBox(a).h"
        :viewBox="`0 0 ${pxBox(a).w} ${pxBox(a).h}`"
        style="width: 100%; height: 100%"
      >
        <path
          :d="arrowPath(a)"
          fill="none"
          :stroke="a.color"
          :stroke-width="a.strokeWidth * k"
          stroke-linecap="round"
        />
        <polygon v-if="a.kind === 'arrow'" :points="arrowHead(a)" :fill="a.color" />
      </svg>

      <!-- ── badge ──────────────────────────────────── -->
      <div
        v-else-if="a.kind === 'badge'"
        class="flex h-full w-full items-center justify-center rounded-full font-bold"
        :style="{
          background: a.fill,
          color: a.color,
          fontSize: `${pxBox(a).h * 0.56}px`,
          boxShadow: `0 0 0 ${a.strokeWidth * k * 0.6}px ${withAlpha('#ffffff', 0.85)}`,
        }"
      >
        {{ a.text }}
      </div>

      <!-- ── emoji ──────────────────────────────────── -->
      <div
        v-else-if="a.kind === 'emoji'"
        class="flex h-full w-full items-center justify-center leading-none"
        :style="{ fontSize: `${pxBox(a).h * 0.9}px` }"
      >
        {{ a.text }}
      </div>

      <!-- ── sticker image ──────────────────────────── -->
      <img
        v-else-if="a.kind === 'image' && a.src"
        :src="a.src"
        class="h-full w-full object-contain"
        draggable="false"
        alt=""
      />

      <!-- ── blur / redaction placeholder ───────────── -->
      <div
        v-else-if="a.kind === 'blur'"
        class="h-full w-full"
        :style="{
          background: a.fill !== 'transparent' ? a.fill : undefined,
          borderRadius: `${a.radius * k}px`,
          outline: interactive && a.fill === 'transparent' ? '1px dashed rgba(255,255,255,.6)' : undefined,
        }"
      />

      <!-- ── text ───────────────────────────────────── -->
      <div
        v-else-if="a.kind === 'text'"
        class="flex h-full w-full items-center"
        :class="
          a.align === 'center' ? 'justify-center' : a.align === 'right' ? 'justify-end' : 'justify-start'
        "
      >
        <div
          :contenteditable="interactive && editingId === a.id"
          spellcheck="false"
          class="outline-none"
          :class="editingId === a.id ? 'cursor-text select-text' : ''"
          :style="{
            color: a.color,
            fontSize: `${a.fontSize * k}px`,
            fontWeight: a.fontWeight,
            fontFamily:
              a.fontFamily === 'mono'
                ? 'var(--font-mono)'
                : a.fontFamily === 'serif'
                  ? 'Georgia, serif'
                  : 'inherit',
            textAlign: a.align,
            background: a.background,
            padding: a.background !== 'transparent' ? `${a.padding * k}px ${a.padding * k * 1.6}px` : undefined,
            borderRadius: `${a.radius * k}px`,
            lineHeight: 1.25,
            whiteSpace: 'pre-wrap',
            textShadow:
              a.background === 'transparent' ? `0 ${2 * k}px ${8 * k}px rgba(0,0,0,.35)` : undefined,
          }"
          @blur="editingId = null"
          @input="onTextInput($event, a)"
          @pointerdown="editingId === a.id && $event.stopPropagation()"
          @keydown.esc.stop="($event.target as HTMLElement).blur()"
        >
          {{ editingId === a.id ? editSnapshot : a.text }}
        </div>
      </div>

      <!-- ── selection chrome ───────────────────────── -->
      <template v-if="interactive && selected === a.id">
        <div
          class="pointer-events-none absolute -inset-1"
          style="outline: 1.5px solid var(--color-brand-500); border-radius: 4px"
        />
        <template v-if="a.kind === 'arrow' || a.kind === 'line'">
          <span
            v-for="m in (['p1', 'p2'] as const)"
            :key="m"
            class="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--color-brand-500)]"
            :style="{
              left: m === 'p1' ? (a.w >= 0 ? '0%' : '100%') : a.w >= 0 ? '100%' : '0%',
              top: m === 'p1' ? (a.h >= 0 ? '0%' : '100%') : a.h >= 0 ? '100%' : '0%',
              cursor: 'crosshair',
            }"
            @pointerdown="startDrag($event, a, m)"
          />
        </template>
        <template v-else>
          <span
            v-for="hd in HANDLES"
            :key="hd.mode"
            class="absolute h-2.5 w-2.5 rounded-[3px] border-2 border-white bg-[var(--color-brand-500)]"
            :class="hd.cls"
            :style="{ cursor: hd.cursor }"
            @pointerdown="startDrag($event, a, hd.mode)"
          />
        </template>
      </template>
    </div>
  </div>
</template>
