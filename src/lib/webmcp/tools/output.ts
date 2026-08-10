// Tools that produce something: animation, exported files, and undo/redo.

import { copyBlobToClipboard, exportFileName, saveBlob } from '@/lib/export'
import { MOTION_EASES, MOTION_PRESETS, usesPadding } from '@/lib/motion'
import { AbortedError, hasWebCodecs, videoSize } from '@/lib/video'
import { formatBytes, settleUi, type ToolContext } from '../context'
import {
  applyFields,
  bool,
  choice,
  fieldsToSchema,
  num,
  numChoice,
  requireAny,
  text,
  type Field,
  type PicShotTool,
} from '../schema'

const PRESET_IDS = ['none', ...MOTION_PRESETS.map((p) => p.id)]
const EASE_IDS = MOTION_EASES.map((e) => e.value)

const VIDEO_FIELDS: Record<string, Field> = {
  format: choice('视频格式；mp4 兼容性最好，webm 体积更小', ['mp4', 'webm'] as const),
  fps: numChoice('帧率', [30, 60]),
  quality: choice('画质档位', ['high', 'medium', 'low'] as const),
  scale: numChoice('分辨率倍率', [1, 2]),
}

const MOTION_FIELDS: Record<string, Field> = {
  preset: choice('动效预设 id；none 表示不加动效', PRESET_IDS),
  duration: num('动画主体时长（秒）', 0.2, 6),
  delay: num('开场静止时长（秒）；循环类预设会忽略', 0, 2),
  hold: num('结束后静止时长（秒）；循环类预设会忽略', 0, 3),
  ease: choice('缓动曲线；auto 表示用预设自带的', EASE_IDS),
  loop: bool('编辑器里是否循环预览（不影响导出）'),
}

export function outputTools(ctx: ToolContext): PicShotTool[] {
  const { editor, motion, exporter } = ctx

  return [
    {
      name: 'set_motion',
      title: '设置动效',
      description:
        '给画面加一段入场动效，之后可以用 export_video 导出成 MP4 或 WebM。预设分七组：滑入、淡入、翻转、透视、环绕、纵深、Ken Burns（背景推拉），用 list_options 看全部 id。环绕和 Ken Burns 是首尾相接的循环动效，会忽略 delay 和 hold。',
      inputSchema: fieldsToSchema(MOTION_FIELDS),
      async execute(input) {
        const applied = applyFields(editor.scene.motion as never, input, MOTION_FIELDS)
        requireAny(applied, MOTION_FIELDS)
        await settleUi(editor)
        const preset = MOTION_PRESETS.find((p) => p.id === editor.scene.motion.preset)
        return {
          applied,
          motion: editor.scene.motion,
          presetName: preset?.label ?? '无',
          loopsSeamlessly: !usesPadding(editor.scene.motion.preset),
          videoDuration: motion.totalDuration,
        }
      },
    },

    {
      name: 'preview_motion',
      title: '控制动效预览',
      description:
        '在编辑器画布上播放、暂停、停止动效预览，或把播放头拖到某个时间点。停止会让画布回到不带动效的静态画面。这只影响编辑器里看到的东西，不影响导出结果。',
      inputSchema: fieldsToSchema(
        {
          action: choice('要执行的操作', ['play', 'pause', 'stop', 'seek'] as const),
          time: num('seek 时定位到第几秒', 0, 12),
        },
        ['action'],
      ),
      async execute(input) {
        const action = input.action as string
        if (editor.scene.motion.preset === 'none' && action !== 'stop') {
          throw new Error('当前没有动效，先用 set_motion 选一个预设')
        }
        if (action === 'play') motion.play()
        else if (action === 'pause') motion.pause()
        else if (action === 'stop') motion.stop()
        else {
          if (input.time === undefined) throw new Error('seek 需要 time')
          motion.seek(num('time', 0, 12).parse(input.time, 'time') as number)
        }
        await settleUi(editor)
        return { action, playing: motion.playing, time: motion.time, duration: motion.duration }
      },
    },

    {
      name: 'export_image',
      title: '导出图片',
      description:
        '把当前画布导出成图片文件。action=download 直接下载到用户机器上（这是最终交付物）；action=copy 写进系统剪贴板，需要页面处于前台，失败会明确告诉你。想先看一眼效果不要用这个，用 render_preview——它返回的缩略图小得多。',
      inputSchema: fieldsToSchema({
        action: choice('download=下载文件；copy=复制到剪贴板', ['download', 'copy'] as const),
        format: choice('图片格式', ['png', 'jpeg', 'webp'] as const),
        scale: num('分辨率倍率，2 表示两倍像素', 1, 4),
        quality: num('jpeg/webp 的画质 %', 40, 100),
        transparent: bool('png 是否保留透明背景（会忽略背景层）'),
        fileName: text('文件名，不含扩展名', 120),
      }),
      async execute(input) {
        const settings = editor.exportSettings
        applyFields(settings as never, input, {
          format: choice('', ['png', 'jpeg', 'webp'] as const),
          scale: num('', 1, 4),
          quality: num('', 40, 100),
          transparent: bool(''),
          fileName: text('', 120),
        })
        await settleUi(editor)

        const blob = await exporter.build()
        if (!blob) throw new Error('导出失败，画布可能还没准备好')

        const action = (input.action as string) ?? 'download'
        const name = exportFileName(settings)
        if (action === 'copy') {
          try {
            await copyBlobToClipboard(blob)
          } catch {
            throw new Error('浏览器拒绝了剪贴板写入（页面通常需要处于前台）。改用 action=download 吧')
          }
        } else {
          await saveBlob(blob, settings)
        }

        return {
          action,
          fileName: action === 'copy' ? undefined : name,
          format: settings.format,
          width: Math.round(editor.canvasSize.w * settings.scale),
          height: Math.round(editor.canvasSize.h * settings.scale),
          bytes: formatBytes(blob.size),
        }
      },
    },

    {
      name: 'export_video',
      title: '导出动效视频',
      description:
        '把当前动效渲染成视频并下载。需要先用 set_motion 选一个动效，否则导出的会是一段静止画面。MP4 兼容性最好，WebM 体积更小。这一步会跑几秒钟：画面先被栅格化两层，再逐帧合成编码。',
      inputSchema: fieldsToSchema({ ...VIDEO_FIELDS, fileName: text('文件名，不含扩展名', 120) }),
      async execute(input) {
        if (!hasWebCodecs()) {
          // still works, but it records in real time — say so before the wait
          console.info('[picshot] WebCodecs 不可用，视频将以实时录制方式导出')
        }
        const v = motion.videoSettings
        applyFields(v as never, input, VIDEO_FIELDS)
        if (input.fileName !== undefined) {
          editor.exportSettings.fileName = text('fileName', 120).parse(
            input.fileName,
            'fileName',
          ) as string
        }

        await settleUi(editor)
        const out = videoSize(editor.canvasSize.w, editor.canvasSize.h, v.scale)
        try {
          const result = await motion.exportVideo()
          if (!result) throw new Error('已有一个导出在进行中')
          return {
            ...result,
            bytes: formatBytes(result.bytes),
            hasMotion: editor.scene.motion.preset !== 'none',
            realtimeFallback: !hasWebCodecs(),
          }
        } catch (e) {
          if (e instanceof AbortedError) throw new Error('导出被取消了')
          throw new Error(`视频导出失败：${(e as Error).message}（目标尺寸 ${out.w}×${out.h}）`)
        }
      },
    },

    {
      name: 'edit_history',
      title: '撤销 / 重做 / 重置',
      description:
        '撤销或重做上一步编辑，或者把画布重置成当前工具的默认状态。reset 会丢掉所有改动（包括载入的图片），但它本身也进历史，可以再 undo 回来。',
      inputSchema: fieldsToSchema(
        { action: choice('要执行的操作', ['undo', 'redo', 'reset'] as const) },
        ['action'],
      ),
      async execute(input) {
        const action = input.action as string
        if (action === 'undo') {
          if (!editor.canUndo) throw new Error('没有可撤销的操作了')
          editor.undo()
        } else if (action === 'redo') {
          if (!editor.canRedo) throw new Error('没有可重做的操作了')
          editor.redo()
        } else {
          editor.resetScene()
        }
        await settleUi(editor)
        return {
          action,
          tool: editor.scene.tool,
          canUndo: editor.canUndo,
          canRedo: editor.canRedo,
          canvas: { width: editor.canvasSize.w, height: editor.canvasSize.h },
        }
      },
    },
  ]
}
