import { nextTick } from 'vue'
import type { useEditorStore } from '@/stores/editor'
import type { useMotionStore } from '@/stores/motion'
import type { useExporter } from '@/composables/useExporter'

export interface ToolContext {
  editor: ReturnType<typeof useEditorStore>
  motion: ReturnType<typeof useMotionStore>
  exporter: ReturnType<typeof useExporter>
}

/**
 * Wait until the edit has actually landed on screen before returning.
 *
 * Not just cosmetic: in `auto` canvas mode the canvas size comes from a
 * ResizeObserver measuring the rendered subject, so a tool that returns on the
 * next tick would report the size from *before* its own change. Poll until the
 * size stops moving, bounded so a pathological scene can't hang the agent.
 */
export async function settleUi(editor: ToolContext['editor']) {
  await nextTick()
  let last = ''
  for (let i = 0; i < 8; i++) {
    const now = `${editor.canvasSize.w}x${editor.canvasSize.h}`
    if (now === last) break
    last = now
    await new Promise((r) => setTimeout(r, 24))
    await nextTick()
  }
}

/**
 * Replace inline images with a short placeholder.
 *
 * A pasted screenshot is a multi-megabyte data URL; handing that back would
 * blow up the agent's context for zero information. The placeholder still says
 * "there is an image here and roughly how big it is".
 */
export function elide(src: string | null | undefined, label = '图片'): string | null {
  if (!src) return null
  if (!src.startsWith('data:')) return src
  const comma = src.indexOf(',')
  const bytes = Math.round((src.length - comma - 1) * 0.75)
  return `<${label}：内联数据 ${formatBytes(bytes)}>`
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(new Error('图片编码失败'))
    r.readAsDataURL(blob)
  })
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

/** the whole editor state an agent needs, with inline images stripped */
export function sceneSummary({ editor, motion }: ToolContext) {
  const s = editor.scene
  return {
    tool: s.tool,
    subjectKind: s.subjectKind,
    canvas: {
      mode: s.canvas.mode,
      ratio: s.canvas.ratioId,
      radius: s.canvas.radius,
      renderedWidth: editor.canvasSize.w,
      renderedHeight: editor.canvasSize.h,
    },
    background: {
      ...s.background,
      imageSrc: elide(s.background.imageSrc, '背景图'),
      mesh: s.background.mesh.length ? `${s.background.mesh.length} 层径向渐变` : undefined,
    },
    image:
      s.subjectKind === 'image'
        ? {
            loaded: !!s.image.src,
            src: elide(s.image.src, '主体图'),
            naturalWidth: s.image.naturalWidth,
            naturalHeight: s.image.naturalHeight,
            crop: s.image.crop,
            flipX: s.image.flipX,
            flipY: s.image.flipY,
            brightness: s.image.brightness,
            contrast: s.image.contrast,
            saturation: s.image.saturation,
            grayscale: s.image.grayscale,
            blur: s.image.blur,
          }
        : undefined,
    code: s.subjectKind === 'code' ? s.code : undefined,
    social:
      s.subjectKind === 'social'
        ? { ...s.social, avatar: elide(s.social.avatar, '头像'), media: elide(s.social.media, '配图') }
        : undefined,
    qr: s.subjectKind === 'qr' ? { ...s.qr, logo: elide(s.qr.logo, 'Logo') } : undefined,
    frame: s.frame,
    transform: s.transform,
    shadow: s.shadow,
    caption: s.caption,
    watermark: { ...s.watermark, imageSrc: elide(s.watermark.imageSrc, '水印图') },
    annotations: s.annotations.map((a) => ({
      id: a.id,
      kind: a.kind,
      x: a.x,
      y: a.y,
      w: a.w,
      h: a.h,
      rotate: a.rotate,
      text: a.text || undefined,
      color: a.color,
      fill: a.fill,
      opacity: a.opacity,
      src: elide(a.src, '标注图'),
    })),
    motion: {
      ...s.motion,
      videoDuration: motion.totalDuration,
    },
    imageExport: editor.exportSettings,
    videoExport: motion.videoSettings,
    history: { canUndo: editor.canUndo, canRedo: editor.canRedo },
  }
}
