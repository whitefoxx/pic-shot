// Tools for the annotation layer — arrows, boxes, labels, redaction.
//
// All geometry is in canvas percentage units (0–100), the same units the
// annotation model stores. Percentages rather than pixels means an agent can
// place a callout without first asking how big the canvas is, and the placement
// survives a later canvas resize.

import type { Annotation, AnnotationKind } from '@/types'
import { elide, settleUi, type ToolContext } from '../context'
import { fetchImageAsDataUrl } from './imageSource'
import {
  applyFields,
  choice,
  color,
  fieldsToSchema,
  num,
  requireAny,
  text,
  type Field,
  type PicShotTool,
} from '../schema'

const KINDS = [
  'text',
  'arrow',
  'rect',
  'ellipse',
  'line',
  'badge',
  'blur',
  'highlight',
  'emoji',
  'image',
] as const

const KIND_HELP = `text=文字标签；arrow=箭头，w/h 是从起点到终点的位移，可以为负；\
rect/ellipse=方框和椭圆；line=直线；badge=编号圆点；blur=打码（涂抹敏感信息）；\
highlight=荧光笔色块；emoji=表情，内容写在 text 里；image=贴一张图`

const SHAPE_FIELDS: Record<string, Field> = {
  x: num('左边缘，画布宽度的百分比', -50, 150),
  y: num('上边缘，画布高度的百分比', -50, 150),
  w: num('宽度（箭头/直线是水平位移，可为负）', -150, 150),
  h: num('高度（箭头/直线是垂直位移，可为负）', -150, 150),
  rotate: num('旋转（度）', -180, 180),
  opacity: num('不透明度 %', 5, 100),
  color: color('主色：文字颜色、描边颜色、箭头颜色'),
  fill: color('填充色，transparent 表示不填充'),
  strokeWidth: num('线宽 px', 1, 24),
  curve: num('箭头弯曲程度，0 是直的', -80, 80),
  textContent: text('文字内容；emoji 类型把表情写在这里', 2000),
  fontSize: num('字号 px', 10, 120),
  fontWeight: num('字重', 300, 900),
  fontFamily: choice('字体', ['sans', 'serif', 'mono'] as const),
  align: choice('文字对齐', ['left', 'center', 'right'] as const),
  background: color('文字底色'),
  padding: num('文字内边距', 0, 80),
  radius: num('圆角 px', 0, 80),
  blurAmount: num('打码模糊强度', 2, 40),
  pixelate: num('打码马赛克格数，0 表示用模糊而不是马赛克', 0, 160),
}

/** the model calls it `text`; the tool calls it `textContent` to avoid reading as "the text tool" */
function toSceneInput(input: Record<string, unknown>) {
  const mapped: Record<string, unknown> = { ...input, text: input.textContent }
  const fields: Record<string, Field> = { ...SHAPE_FIELDS, text: SHAPE_FIELDS.textContent }
  delete fields.textContent
  return { mapped, fields }
}

export function annotateTools(ctx: ToolContext): PicShotTool[] {
  const { editor } = ctx

  const find = (id: string): Annotation => {
    const a = editor.scene.annotations.find((x) => x.id === id)
    if (!a) {
      const ids = editor.scene.annotations.map((x) => x.id)
      throw new Error(
        ids.length ? `找不到标注 ${id}。现有的是：${ids.join(', ')}` : '画布上还没有任何标注',
      )
    }
    return a
  }

  return [
    {
      name: 'add_annotation',
      title: '添加一个标注',
      description: `在画布上加一个标注，返回它的 id，之后可以用 update_annotation 调整。坐标都是画布尺寸的百分比：x=10,y=20 是左上角往里一点，w/h 是尺寸。类型：${KIND_HELP}`,
      inputSchema: fieldsToSchema(
        {
          kind: choice('标注类型', KINDS),
          ...SHAPE_FIELDS,
          imageUrl: text('image 类型的图片地址（data: URL 或允许跨域的 http(s)）', 30_000_000),
        },
        ['kind'],
      ),
      async execute(input) {
        const kind = choice('kind', KINDS).parse(input.kind, 'kind') as AnnotationKind
        const { mapped, fields } = toSceneInput(input)

        const created = editor.addAnnotation(kind)
        try {
          applyFields(created as never, mapped, fields)
          if (input.imageUrl !== undefined) {
            created.src = await fetchImageAsDataUrl(String(input.imageUrl))
          }
          if (kind === 'image' && !created.src) {
            throw new Error('image 类型的标注需要 imageUrl')
          }
        } catch (e) {
          // don't leave a half-configured annotation on the canvas
          editor.removeAnnotation(created.id)
          throw e
        }

        await settleUi(editor)
        return { id: created.id, annotation: { ...created, src: elide(created.src, '标注图') } }
      },
    },

    {
      name: 'update_annotation',
      title: '修改已有的标注',
      description:
        '按 id 修改标注的位置、尺寸、颜色或文字。只写你想改的字段。id 从 add_annotation 的返回值或 get_editor_state 里拿。',
      inputSchema: fieldsToSchema(
        {
          id: text('标注 id', 120),
          ...SHAPE_FIELDS,
          imageUrl: text('替换 image 类型标注的图片', 30_000_000),
        },
        ['id'],
      ),
      async execute(input) {
        const a = find(String(input.id))
        const { mapped, fields } = toSceneInput(input)
        const applied = applyFields(a as never, mapped, fields)
        if (input.imageUrl !== undefined) {
          a.src = await fetchImageAsDataUrl(String(input.imageUrl))
          applied.push('imageUrl')
        }
        requireAny(applied, fields)
        await settleUi(editor)
        return { id: a.id, applied, annotation: { ...a, src: elide(a.src, '标注图') } }
      },
    },

    {
      name: 'remove_annotation',
      title: '删除标注',
      description: '按 id 删除一个标注，或者传 all=true 清空所有标注。',
      inputSchema: fieldsToSchema({
        id: text('要删除的标注 id', 120),
        all: { schema: { type: 'boolean', description: 'true 表示清空所有标注' }, parse: (v) => !!v },
      }),
      async execute(input) {
        if (input.all) {
          const n = editor.scene.annotations.length
          editor.scene.annotations = []
          editor.selectedAnnotation = null
          await settleUi(editor)
          return { removed: n, remaining: 0 }
        }
        if (input.id === undefined) throw new Error('需要 id，或者传 all=true')
        const a = find(String(input.id))
        editor.removeAnnotation(a.id)
        await settleUi(editor)
        return { removed: 1, remaining: editor.scene.annotations.length }
      },
    },
  ]
}
