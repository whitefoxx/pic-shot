// Tools that decide how the canvas LOOKS: background, shell, layout, shadow,
// canvas size, style templates, caption and watermark.

import { BG_PRESETS } from '@/lib/background'
import { RATIO_PRESETS } from '@/lib/canvasSizes'
import { SHADOW_PRESETS } from '@/lib/defaults'
import { DEVICES } from '@/lib/devices'
import { FRAMES } from '@/lib/frames'
import { BUILTIN_TEMPLATES } from '@/lib/templates'
import { deepMerge } from '@/lib/utils'
import type { GradientStop } from '@/types'
import { elide, settleUi, type ToolContext } from '../context'
import { fetchImageAsDataUrl } from './imageSource'
import {
  applyFields,
  bool,
  choice,
  color,
  fieldsToSchema,
  list,
  num,
  requireAny,
  text,
  type Field,
  type PicShotTool,
} from '../schema'

const WINDOW_IDS = FRAMES.map((f) => f.id)
const DEVICE_IDS = ['none', ...DEVICES.map((d) => d.id)]
const BG_PRESET_IDS = BG_PRESETS.map((p) => p.id)
const TEMPLATE_IDS = BUILTIN_TEMPLATES.map((t) => t.id)
const RATIO_IDS = RATIO_PRESETS.map((r) => r.id)
const SHADOW_IDS = Object.keys(SHADOW_PRESETS)

const WATERMARK_POSITIONS = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'center',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
] as const

const stopsField: Field = list(
  '渐变色标，从起点到终点；pos 是 0–100 的百分比位置',
  {
    type: 'object',
    properties: {
      color: { type: 'string', description: 'CSS 颜色' },
      pos: { type: 'number', minimum: 0, maximum: 100, description: '位置百分比' },
    },
    required: ['color', 'pos'],
  },
  12,
)

const BG_FIELDS: Record<string, Field> = {
  kind: choice('背景类型', ['solid', 'linear', 'radial', 'mesh', 'image', 'transparent'] as const),
  color: color('底色，也是图案层下面的基础色'),
  angle: num('线性渐变角度（度）', 0, 360),
  pattern: choice('叠加的图案', ['none', 'dots', 'grid', 'lines', 'cross', 'noise'] as const),
  patternColor: color('图案颜色'),
  patternOpacity: num('图案不透明度 %', 0, 100),
  patternSize: num('图案密度 px', 8, 80),
  vignette: num('暗角强度 %', 0, 90),
  grain: num('颗粒噪点强度 %', 0, 100),
  imageBlur: num('背景图模糊 px', 0, 60),
  imageBrightness: num('背景图亮度 %', 10, 200),
  imageScale: num('背景图缩放 %', 100, 250),
  imageFit: choice('背景图填充方式', ['cover', 'contain', 'repeat'] as const),
}

const FRAME_FIELDS: Record<string, Field> = {
  window: choice('窗口外壳；none 表示不要外壳', WINDOW_IDS),
  device: choice('设备外壳；none 表示不要设备', DEVICE_IDS),
  url: text('浏览器外壳地址栏文字', 300),
  title: text('窗口标题栏文字', 300),
  showUrl: bool('是否显示地址栏'),
  showTitle: bool('是否显示标题'),
  showControls: bool('是否显示红黄绿窗口按钮'),
  deviceColor: color('设备屏幕底色（截图透明时透出来）'),
}

const LAYOUT_FIELDS: Record<string, Field> = {
  padding: num('主体到画布边缘的留白 %', 0, 40),
  radius: num('主体圆角 px', 0, 60),
  scale: num('主体缩放 %', 20, 200),
  offsetX: num('主体水平位移 %', -50, 50),
  offsetY: num('主体垂直位移 %', -50, 50),
  rotate: num('平面旋转（度）', -45, 45),
  tiltX: num('绕 X 轴俯仰（度），正值向后仰', -45, 45),
  tiltY: num('绕 Y 轴偏转（度），正值右侧向后', -45, 45),
  perspective: num('3D 透视距离 px，越小透视越夸张', 400, 4000),
  inset: num('主体外的内衬厚度 %', 0, 8),
  insetColor: color('内衬颜色'),
  borderWidth: num('外描边宽度 px', 0, 20),
  borderColor: color('外描边颜色'),
}

const SHADOW_FIELDS: Record<string, Field> = {
  blur: num('阴影模糊', 0, 200),
  spread: num('阴影扩散', -40, 60),
  opacity: num('阴影浓度 %', 0, 100),
  x: num('阴影水平偏移', -120, 120),
  y: num('阴影垂直偏移', -120, 120),
  color: color('阴影颜色'),
  reflection: num('主体下方的倒影强度 %，0 表示不要倒影', 0, 80),
}

const CAPTION_FIELDS: Record<string, Field> = {
  enabled: bool('是否在画布上显示标题文字'),
  title: text('主标题', 500),
  subtitle: text('副标题，留空字符串表示不显示', 500),
  position: choice('标题在画布上下哪一侧', ['top', 'bottom'] as const),
  align: choice('对齐', ['left', 'center', 'right'] as const),
  color: color('主标题颜色'),
  subtitleColor: color('副标题颜色'),
  titleSize: num('主标题字号 px', 14, 90),
  subtitleSize: num('副标题字号 px', 10, 48),
  fontWeight: num('字重', 300, 900),
  gap: num('标题与主体的间距', 0, 120),
}

const WATERMARK_FIELDS: Record<string, Field> = {
  enabled: bool('是否启用水印'),
  type: choice('水印类型', ['text', 'image'] as const),
  text: text('文字水印内容', 300),
  position: choice('水印位置', WATERMARK_POSITIONS),
  size: num('水印大小 px', 8, 80),
  opacity: num('不透明度 %', 5, 100),
  color: color('文字水印颜色'),
  margin: num('距边缘的间距 px', 0, 120),
  rotate: num('旋转（度）', -90, 90),
  tiled: bool('是否平铺满屏'),
}

export function styleTools(ctx: ToolContext): PicShotTool[] {
  const { editor } = ctx

  return [
    {
      name: 'set_background',
      title: '设置背景',
      description:
        '设置画布背景。最快的做法是给一个 preset（用 list_options 看全部预设），需要微调时再补其它字段——preset 先落地，其余字段覆盖在它之上。要自定义渐变就给 kind=linear/radial 加 stops；要纯色给 kind=solid 加 color；要透明背景给 kind=transparent。',
      inputSchema: fieldsToSchema({
        preset: choice('背景预设 id，会先整体套用', BG_PRESET_IDS),
        ...BG_FIELDS,
        stops: stopsField,
        imageUrl: text('背景图的 data: URL 或允许跨域的 http(s) 地址', 30_000_000),
      }),
      async execute(input) {
        const bg = editor.scene.background
        const applied: string[] = []

        if (input.preset !== undefined) {
          const id = choice('preset', BG_PRESET_IDS).parse(input.preset, 'preset') as string
          const p = BG_PRESETS.find((x) => x.id === id)!
          Object.assign(bg, p.patch)
          applied.push(`preset:${id}`)
        }

        if (input.stops !== undefined) {
          const raw = stopsField.parse(input.stops, 'stops') as unknown[]
          if (raw.length < 2) throw new Error('stops 至少要两个色标')
          bg.stops = raw.map((s, i) => {
            const o = s as Partial<GradientStop>
            if (typeof o?.color !== 'string') throw new Error(`stops[${i}].color 需要是 CSS 颜色`)
            const pos = Number(o.pos)
            if (!Number.isFinite(pos) || pos < 0 || pos > 100) {
              throw new Error(`stops[${i}].pos 必须在 0–100 之间`)
            }
            return { color: o.color, pos }
          })
          applied.push('stops')
          if (bg.kind !== 'linear' && bg.kind !== 'radial' && input.kind === undefined) {
            bg.kind = 'linear'
            applied.push('kind(自动切到 linear)')
          }
        }

        if (input.imageUrl !== undefined) {
          bg.imageSrc = await fetchImageAsDataUrl(String(input.imageUrl))
          if (input.kind === undefined) bg.kind = 'image'
          applied.push('imageUrl')
        }

        applied.push(...applyFields(bg as never, input, BG_FIELDS))
        if (!applied.length) {
          throw new Error(`没有提供任何字段。可用字段：preset, stops, imageUrl, ${Object.keys(BG_FIELDS).join(', ')}`)
        }

        await settleUi(editor)
        return {
          applied,
          background: { ...bg, imageSrc: elide(bg.imageSrc, '背景图'), mesh: `${bg.mesh.length} 层` },
        }
      },
    },

    {
      name: 'set_frame',
      title: '设置窗口 / 设备外壳',
      description:
        '给主体套上外壳。window 是窗口外壳（macOS、浏览器、Arc、Windows、相纸、极简描边），device 是真机外壳（iPhone、iPad、MacBook、iMac、Watch）。两者互斥：设了 device 会自动把 window 置为 none，反之亦然。用 list_options 看全部 id。',
      inputSchema: fieldsToSchema(FRAME_FIELDS),
      async execute(input) {
        const frame = editor.scene.frame
        const applied = applyFields(frame as never, input, FRAME_FIELDS)
        requireAny(applied, FRAME_FIELDS)
        // the two shells stack badly; the panels enforce the same exclusivity
        if (input.device !== undefined && frame.device !== 'none') frame.window = 'none'
        if (input.window !== undefined && frame.window !== 'none') frame.device = 'none'
        await settleUi(editor)
        return { applied, frame, canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h } }
      },
    },

    {
      name: 'set_layout',
      title: '设置主体的留白、缩放与 3D 变换',
      description:
        '控制主体在画布上的排布：外留白、圆角、缩放、位移、平面旋转、3D 俯仰偏转与透视距离，以及内衬和外描边。想要那种「斜着摆」的产品图，给 tiltY 一个 -15 左右的值再配合 rotate 微调。',
      inputSchema: fieldsToSchema(LAYOUT_FIELDS),
      async execute(input) {
        const applied = applyFields(editor.scene.transform as never, input, LAYOUT_FIELDS)
        requireAny(applied, LAYOUT_FIELDS)
        await settleUi(editor)
        return {
          applied,
          transform: editor.scene.transform,
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },

    {
      name: 'set_shadow',
      title: '设置阴影与倒影',
      description:
        '设置主体投影。给 preset 可以一步到位（none/soft/medium/hard/glow/long），再补其它字段做微调。reflection 是主体下方的镜面倒影强度，会让画布变高。',
      inputSchema: fieldsToSchema({
        preset: choice('阴影预设，先整体套用', SHADOW_IDS),
        ...SHADOW_FIELDS,
      }),
      async execute(input) {
        const applied: string[] = []
        if (input.preset !== undefined) {
          const id = choice('preset', SHADOW_IDS).parse(input.preset, 'preset') as string
          editor.applyShadowPreset(id as never)
          applied.push(`preset:${id}`)
        }
        applied.push(...applyFields(editor.scene.shadow as never, input, SHADOW_FIELDS))
        if (!applied.length) {
          throw new Error(`没有提供任何字段。可用字段：preset, ${Object.keys(SHADOW_FIELDS).join(', ')}`)
        }
        if (applied.some((a) => a !== `preset:${input.preset}`)) editor.scene.shadow.preset = 'custom'
        await settleUi(editor)
        return {
          applied,
          shadow: editor.scene.shadow,
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },

    {
      name: 'set_canvas',
      title: '设置画布尺寸',
      description:
        '设置画布的尺寸模式。auto=画布贴着内容自动算尺寸；ratio=用预设比例（X 帖子、Open Graph、小红书、App Store 截图等，用 list_options 看全部）；custom=直接给 width 和 height。给了 ratio 或 width/height 会自动切到对应模式。',
      inputSchema: fieldsToSchema({
        mode: choice('尺寸模式', ['auto', 'ratio', 'custom'] as const),
        ratio: choice('比例预设 id，会自动把 mode 切成 ratio', RATIO_IDS),
        width: num('自定义宽度 px，会自动把 mode 切成 custom', 32, 8000),
        height: num('自定义高度 px，会自动把 mode 切成 custom', 32, 8000),
        radius: num('画布自身的圆角 px', 0, 80),
      }),
      async execute(input) {
        const c = editor.scene.canvas
        const applied: string[] = []
        if (input.radius !== undefined) {
          c.radius = num('radius', 0, 80).parse(input.radius, 'radius') as number
          applied.push('radius')
        }
        if (input.ratio !== undefined) {
          c.ratioId = choice('ratio', RATIO_IDS).parse(input.ratio, 'ratio') as string
          c.mode = c.ratioId === 'auto' ? 'auto' : 'ratio'
          applied.push('ratio', 'mode')
        }
        if (input.width !== undefined || input.height !== undefined) {
          if (input.width !== undefined) {
            c.width = num('width', 32, 8000).parse(input.width, 'width') as number
            applied.push('width')
          }
          if (input.height !== undefined) {
            c.height = num('height', 32, 8000).parse(input.height, 'height') as number
            applied.push('height')
          }
          c.mode = 'custom'
          applied.push('mode')
        }
        if (input.mode !== undefined) {
          c.mode = choice('mode', ['auto', 'ratio', 'custom'] as const).parse(
            input.mode,
            'mode',
          ) as never
          applied.push('mode')
        }
        if (!applied.length) throw new Error('没有提供任何字段。可用字段：mode, ratio, width, height, radius')
        await settleUi(editor)
        return {
          applied,
          canvas: { ...c, renderedWidth: editor.canvasSize.w, renderedHeight: editor.canvasSize.h },
        }
      },
    },

    {
      name: 'apply_template',
      title: '套用整体风格模板',
      description:
        '一次性套用一整套配好的风格（背景 + 外壳 + 阴影 + 变换）。这是最快拿到一张好看图的方式：先 load_image，再 apply_template，然后按需微调。套用会覆盖模板涉及的字段，不动主体内容。',
      inputSchema: fieldsToSchema(
        { template: choice('模板 id，用 list_options 看全部', TEMPLATE_IDS) },
        ['template'],
      ),
      async execute(input) {
        const id = choice('template', TEMPLATE_IDS).parse(input.template, 'template') as string
        const tpl = BUILTIN_TEMPLATES.find((t) => t.id === id)!
        deepMerge(editor.scene as never, tpl.patch as never)
        await settleUi(editor)
        return {
          applied: tpl.name,
          background: {
            ...editor.scene.background,
            imageSrc: elide(editor.scene.background.imageSrc, '背景图'),
            mesh: `${editor.scene.background.mesh.length} 层`,
          },
          frame: editor.scene.frame,
          transform: editor.scene.transform,
          shadow: editor.scene.shadow,
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },

    {
      name: 'set_caption',
      title: '设置画布上的标题文字',
      description:
        '在画布顶部或底部加一行主标题加一行副标题，用来做封面图和社交配图。设了 title 会自动把 enabled 打开。',
      inputSchema: fieldsToSchema(CAPTION_FIELDS),
      async execute(input) {
        const applied = applyFields(editor.scene.caption as never, input, CAPTION_FIELDS)
        requireAny(applied, CAPTION_FIELDS)
        if (input.title !== undefined && input.enabled === undefined) {
          editor.scene.caption.enabled = true
          applied.push('enabled(自动打开)')
        }
        await settleUi(editor)
        return {
          applied,
          caption: editor.scene.caption,
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },

    {
      name: 'set_watermark',
      title: '设置水印',
      description:
        '给画布加文字或图片水印，可以定位到九宫格中任意一格，也可以平铺满屏。设了 text 或 imageUrl 会自动把 enabled 打开。',
      inputSchema: fieldsToSchema({
        ...WATERMARK_FIELDS,
        imageUrl: text('图片水印的 data: URL 或允许跨域的 http(s) 地址', 30_000_000),
      }),
      async execute(input) {
        const wm = editor.scene.watermark
        const applied = applyFields(wm as never, input, WATERMARK_FIELDS)
        if (input.imageUrl !== undefined) {
          wm.imageSrc = await fetchImageAsDataUrl(String(input.imageUrl))
          wm.type = 'image'
          applied.push('imageUrl', 'type')
        }
        if (!applied.length) {
          throw new Error(`没有提供任何字段。可用字段：imageUrl, ${Object.keys(WATERMARK_FIELDS).join(', ')}`)
        }
        if ((input.text !== undefined || input.imageUrl !== undefined) && input.enabled === undefined) {
          wm.enabled = true
          applied.push('enabled(自动打开)')
        }
        await settleUi(editor)
        return { applied, watermark: { ...wm, imageSrc: elide(wm.imageSrc, '水印图') } }
      },
    },
  ]
}
