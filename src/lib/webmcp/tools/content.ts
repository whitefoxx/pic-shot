// Tools that decide WHAT is on the canvas: which editor mode, and the subject's
// own content (screenshot / code / social post / QR).

import { CODE_LANGS, CODE_THEMES } from '@/lib/highlighter'
import { loadImageSize } from '@/lib/utils'
import type { ToolId } from '@/types'
import { settleUi, elide, type ToolContext } from '../context'
import { fetchImageAsDataUrl } from './imageSource'
import {
  applyFields,
  bool,
  choice,
  color,
  fieldsToSchema,
  intList,
  num,
  requireAny,
  text,
  type Field,
  type PicShotTool,
} from '../schema'

const CODE_FIELDS: Record<string, Field> = {
  code: text('代码内容，可以带换行', 60000),
  lang: choice(
    '语言',
    CODE_LANGS.map((l) => l.value),
  ),
  theme: choice(
    '配色主题',
    CODE_THEMES.map((t) => t.value),
  ),
  fontSize: num('字号 px', 8, 40),
  lineHeight: num('行高倍数', 1, 3),
  showLineNumbers: bool('是否显示行号'),
  startLine: num('起始行号', 1, 99999),
  tabSize: num('制表符宽度', 1, 8),
  padding: num('代码块内边距 px', 0, 96),
  fileName: text('标题栏文件名', 200),
  showFileName: bool('是否显示标题栏'),
  wrap: bool('是否自动换行'),
  highlightLines: intList('要高亮的行号（1 开始）', 1, 99999),
}

const SOCIAL_FIELDS: Record<string, Field> = {
  platform: choice('平台样式', [
    'x',
    'reddit',
    'linkedin',
    'instagram',
    'bluesky',
    'testimonial',
    'youtube',
  ] as const),
  theme: choice('明暗', ['light', 'dark', 'dim'] as const),
  name: text('昵称', 200),
  handle: text('用户名（不含 @）', 200),
  verified: bool('是否显示认证标识'),
  textBody: text('正文，可以带换行', 8000),
  time: text('时间戳文案，如「下午 3:24 · 2026年8月3日」', 200),
  likes: text('点赞数文案，如「1.2万」', 40),
  reposts: text('转发数文案', 40),
  replies: text('回复数文案', 40),
  views: text('浏览量文案', 40),
  showStats: bool('是否显示互动数据'),
  subreddit: text('Reddit 板块名', 100),
  upvotes: text('Reddit 赞数文案', 40),
  rating: num('推荐语星级', 0, 5),
  role: text('推荐语里的头衔', 200),
  title: text('YouTube 视频标题', 300),
  channel: text('YouTube 频道名', 200),
}

const QR_FIELDS: Record<string, Field> = {
  content: text('二维码内容，通常是一个网址', 2000),
  fg: color('码点颜色'),
  bg: color('底色'),
  transparent: bool('底色是否透明'),
  margin: num('静区宽度（模块数）', 0, 8),
  ecc: choice('纠错等级，放 Logo 时用 H', ['L', 'M', 'Q', 'H'] as const),
  dotStyle: choice('码点形状', ['square', 'rounded', 'dots'] as const),
  size: num('二维码边长 px', 120, 1200),
  label: text('码下方的说明文字', 200),
}

export function contentTools(ctx: ToolContext): PicShotTool[] {
  const { editor } = ctx

  return [
    {
      name: 'set_tool',
      title: '切换编辑器工具',
      description:
        'PicShot 有六种工具，每种对应一类图。screenshot=截图加背景和窗口外壳；device=把截图放进 iPhone/MacBook 真机外壳；code=代码配图；social=伪造成推文/Reddit 帖的卡片；qr=二维码；canvas=没有主体、只有背景和文字的空白画布。切换会同时把主体类型换成对应的种类。',
      inputSchema: fieldsToSchema(
        { tool: choice('要切换到的工具', ['screenshot', 'device', 'code', 'social', 'qr', 'canvas'] as const) },
        ['tool'],
      ),
      async execute(input) {
        const tool = input.tool as ToolId
        editor.setTool(tool)
        await settleUi(editor)
        return {
          tool: editor.scene.tool,
          subjectKind: editor.scene.subjectKind,
          frame: editor.scene.frame,
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },

    {
      name: 'load_image',
      title: '载入主体图片',
      description:
        '把一张图片作为画布主体载入，等价于用户拖进来或粘贴一张截图。接受 data: URL，或任何允许跨域读取（CORS）的 http(s) 图片地址——同源和带 Access-Control-Allow-Origin 的地址都可以，被 CORS 拦住时会明确报错。如果当前主体不是图片，会自动切到 screenshot 工具。',
      inputSchema: fieldsToSchema(
        { source: text('图片的 data: URL 或 http(s) 地址', 30_000_000) },
        ['source'],
      ),
      async execute(input) {
        const dataUrl = await fetchImageAsDataUrl(String(input.source ?? ''))
        const { width, height } = await loadImageSize(dataUrl)
        if (editor.scene.subjectKind !== 'image') editor.setTool('screenshot')
        editor.setImage(dataUrl, width, height)
        await settleUi(editor)
        return {
          loaded: true,
          naturalWidth: width,
          naturalHeight: height,
          tool: editor.scene.tool,
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },

    {
      name: 'adjust_image',
      title: '调整主体图片的色彩与翻转',
      description:
        '对已载入的主体图片做调色和翻转。只写你想改的字段，其余保持不变。100 是原样，brightness/contrast/saturation 用百分比。',
      inputSchema: fieldsToSchema({
        brightness: num('亮度 %', 0, 200),
        contrast: num('对比度 %', 0, 200),
        saturation: num('饱和度 %', 0, 200),
        grayscale: num('黑白程度 %', 0, 100),
        blur: num('模糊 px', 0, 20),
        flipX: bool('是否水平翻转'),
        flipY: bool('是否垂直翻转'),
      }),
      async execute(input) {
        if (editor.scene.subjectKind !== 'image') {
          throw new Error('当前主体不是图片，先用 load_image 或 set_tool 切到图片类工具')
        }
        if (!editor.scene.image.src) throw new Error('还没有载入图片，先调用 load_image')
        const fields = {
          brightness: num('', 0, 200),
          contrast: num('', 0, 200),
          saturation: num('', 0, 200),
          grayscale: num('', 0, 100),
          blur: num('', 0, 20),
          flipX: bool(''),
          flipY: bool(''),
        }
        const applied = applyFields(editor.scene.image as never, input, fields)
        requireAny(applied, fields)
        await settleUi(editor)
        return { applied, image: { ...editor.scene.image, src: elide(editor.scene.image.src) } }
      },
    },

    {
      name: 'crop_image',
      title: '裁剪主体图片',
      description:
        '按归一化坐标裁剪主体图片：0 是左/上边缘，1 是右/下边缘，与图片的实际像素尺寸无关。传 reset=true 取消裁剪、恢复整张图。',
      inputSchema: fieldsToSchema({
        x: num('裁剪框左边缘', 0, 1),
        y: num('裁剪框上边缘', 0, 1),
        width: num('裁剪框宽度', 0.01, 1),
        height: num('裁剪框高度', 0.01, 1),
        reset: bool('true 表示取消裁剪'),
      }),
      async execute(input) {
        if (editor.scene.subjectKind !== 'image' || !editor.scene.image.src) {
          throw new Error('还没有载入图片，先调用 load_image')
        }
        if (input.reset) {
          editor.scene.image.crop = null
          await settleUi(editor)
          return { crop: null, canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h } }
        }
        const need = ['x', 'y', 'width', 'height'].filter((k) => input[k] === undefined)
        if (need.length) throw new Error(`缺少字段：${need.join(', ')}（或者传 reset=true）`)

        const x = num('x', 0, 1).parse(input.x, 'x') as number
        const y = num('y', 0, 1).parse(input.y, 'y') as number
        const w = num('width', 0.01, 1).parse(input.width, 'width') as number
        const h = num('height', 0.01, 1).parse(input.height, 'height') as number
        if (x + w > 1.0001) throw new Error(`x + width 不能超过 1，收到 ${(x + w).toFixed(3)}`)
        if (y + h > 1.0001) throw new Error(`y + height 不能超过 1，收到 ${(y + h).toFixed(3)}`)

        editor.scene.image.crop = { x, y, w, h }
        await settleUi(editor)
        return {
          crop: editor.scene.image.crop,
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },

    {
      name: 'set_code',
      title: '设置代码配图的内容与样式',
      description:
        '设置代码配图的代码、语言、主题和排版。只写你想改的字段。如果当前不是代码工具会自动切过去，所以可以直接调用它来做一张代码图。',
      inputSchema: fieldsToSchema(CODE_FIELDS),
      async execute(input) {
        if (editor.scene.subjectKind !== 'code') editor.setTool('code')
        const applied = applyFields(editor.scene.code as never, input, CODE_FIELDS)
        requireAny(applied, CODE_FIELDS)
        await settleUi(editor)
        return {
          applied,
          code: { ...editor.scene.code, code: `${editor.scene.code.code.split('\n').length} 行` },
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },

    {
      name: 'set_social_post',
      title: '设置社交帖卡片的内容',
      description:
        '设置伪造的社交帖卡片：平台样式、作者、正文、互动数据。互动数字是纯文案，直接写「1.2万」「4.2k」这种展示形态即可，不需要你换算。如果当前不是社交帖工具会自动切过去。',
      inputSchema: fieldsToSchema(SOCIAL_FIELDS),
      async execute(input) {
        if (editor.scene.subjectKind !== 'social') editor.setTool('social')
        // the scene field is `text`, but `text` reads as the tool's own body
        // parameter name; keep the agent-facing name unambiguous
        const mapped = { ...input, text: input.textBody }
        const fields = { ...SOCIAL_FIELDS, text: SOCIAL_FIELDS.textBody }
        delete (fields as Record<string, unknown>).textBody
        const applied = applyFields(editor.scene.social as never, mapped, fields)
        requireAny(applied, SOCIAL_FIELDS)
        await settleUi(editor)
        return {
          applied,
          social: {
            ...editor.scene.social,
            avatar: elide(editor.scene.social.avatar, '头像'),
            media: elide(editor.scene.social.media, '配图'),
          },
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },

    {
      name: 'set_qr',
      title: '设置二维码',
      description:
        '设置二维码的内容和外观。中心要放 Logo 时把 ecc 设为 H，否则可能扫不出来。如果当前不是二维码工具会自动切过去。',
      inputSchema: fieldsToSchema(QR_FIELDS),
      async execute(input) {
        if (editor.scene.subjectKind !== 'qr') editor.setTool('qr')
        const mapped = { ...input, text: input.content }
        const fields = { ...QR_FIELDS, text: QR_FIELDS.content }
        delete (fields as Record<string, unknown>).content
        const applied = applyFields(editor.scene.qr as never, mapped, fields)
        requireAny(applied, QR_FIELDS)
        await settleUi(editor)
        return {
          applied,
          qr: { ...editor.scene.qr, logo: elide(editor.scene.qr.logo, 'Logo') },
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },
  ]
}
