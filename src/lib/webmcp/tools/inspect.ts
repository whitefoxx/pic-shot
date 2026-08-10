// Read-only tools: what is on the canvas, what values are legal, what it looks like.

import { BG_PRESETS } from '@/lib/background'
import { RATIO_PRESETS } from '@/lib/canvasSizes'
import { DEVICES } from '@/lib/devices'
import { renderNode, settleNode } from '@/lib/export'
import { FRAMES } from '@/lib/frames'
import { CODE_LANGS, CODE_THEMES } from '@/lib/highlighter'
import { MOTION_EASES, MOTION_PRESETS } from '@/lib/motion'
import { SHADOW_PRESETS } from '@/lib/defaults'
import { BUILTIN_TEMPLATES } from '@/lib/templates'
import { TOOLS } from '@/lib/tools'
import { blobToDataUrl, sceneSummary, formatBytes, type ToolContext } from '../context'
import { choice, fieldsToSchema, num, type PicShotTool } from '../schema'

/** the placeholder image an agent should never mistake for a real screenshot */
const PREVIEW_MAX = 1024

export function inspectTools(ctx: ToolContext): PicShotTool[] {
  return [
    {
      name: 'get_editor_state',
      title: '读取当前画布状态',
      description:
        '返回 PicShot 编辑器的完整当前状态：使用的工具、主体内容、背景、外壳、变换、阴影、画布尺寸、标注列表、动效与导出设置。开始任何编辑前先调用这个，改完之后再调用一次可以确认结果。内联的图片数据会被替换成占位描述，不会返回巨大的 base64。',
      inputSchema: { type: 'object', properties: {} },
      readOnly: true,
      execute: () => sceneSummary(ctx),
    },

    {
      name: 'list_options',
      title: '列出所有可选值',
      description:
        '列出各类枚举值的合法取值与中文名称：编辑器工具、窗口外壳、设备外壳、背景预设、风格模板、画布比例、代码语言与主题、动效预设、缓动曲线、阴影预设。当你不确定某个 id 该填什么时调用它。',
      inputSchema: fieldsToSchema({
        category: choice(
          '只返回某一类；省略则返回全部',
          [
            'tools',
            'window_frames',
            'device_frames',
            'background_presets',
            'templates',
            'canvas_ratios',
            'code_languages',
            'code_themes',
            'motion_presets',
            'motion_eases',
            'shadow_presets',
          ] as const,
        ),
      }),
      readOnly: true,
      execute(input) {
        const all = {
          tools: TOOLS.map((t) => ({ id: t.id, name: t.name, use: t.tagline })),
          window_frames: FRAMES.map((f) => ({ id: f.id, name: f.name })),
          device_frames: [
            { id: 'none', name: '无', group: '-' },
            ...DEVICES.map((d) => ({ id: d.id, name: d.name, group: d.group })),
          ],
          background_presets: BG_PRESETS.map((p) => ({ id: p.id, name: p.name, group: p.group })),
          templates: BUILTIN_TEMPLATES.map((t) => ({ id: t.id, name: t.name })),
          canvas_ratios: RATIO_PRESETS.map((r) => ({
            id: r.id,
            name: r.name,
            group: r.group,
            size: r.w ? `${r.w}×${r.h}` : '跟随内容',
          })),
          code_languages: CODE_LANGS,
          code_themes: CODE_THEMES,
          motion_presets: MOTION_PRESETS.map((p) => ({
            id: p.id,
            name: p.label,
            group: p.group,
            loops: !!p.ambient,
          })),
          motion_eases: MOTION_EASES,
          shadow_presets: Object.keys(SHADOW_PRESETS),
        }
        const cat = input.category as keyof typeof all | undefined
        return cat ? { [cat]: all[cat] } : all
      },
    },

    {
      name: 'render_preview',
      title: '看一眼当前画面',
      description:
        '把当前画布渲染成一张缩略图并以 data URL 返回，让你能真正「看到」自己改出来的效果，然后决定下一步。这是预览而不是成品——分辨率会被压到很小。要拿可交付的成品请用 export_image。',
      inputSchema: fieldsToSchema({
        maxSize: num('缩略图长边像素', 160, PREVIEW_MAX),
      }),
      readOnly: true,
      async execute(input) {
        const node = ctx.editor.stageEl
        if (!node) throw new Error('画布还没准备好，稍等一下再试')
        const maxSize = (input.maxSize as number) ?? 640
        const { w, h } = ctx.editor.canvasSize
        const scale = Math.min(1, maxSize / Math.max(w, h))

        ctx.editor.isExporting = true
        try {
          await settleNode(node)
          const blob = await renderNode(node, {
            width: w,
            height: h,
            settings: {
              format: 'webp',
              scale,
              quality: 72,
              fileName: 'preview',
              transparent: false,
            },
          })
          const dataUrl = await blobToDataUrl(blob)
          return {
            dataUrl,
            mimeType: blob.type,
            width: Math.round(w * scale),
            height: Math.round(h * scale),
            bytes: formatBytes(blob.size),
            note: '这是低分辨率预览，成品请用 export_image 导出',
          }
        } finally {
          ctx.editor.isExporting = false
        }
      },
    },
  ]
}
