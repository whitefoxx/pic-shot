import { blobToDataUrl } from '../context'

/** a pasted screenshot already costs ~10MB of scene JSON; refuse the absurd */
const MAX_IMAGE_BYTES = 25 * 1024 * 1024

/**
 * Turn whatever the agent handed us into a data URL.
 *
 * Everything downstream (the renderer, the rasteriser, localStorage) assumes
 * inline images, so a remote URL has to be pulled in here — and that can only
 * work when the other origin allows it. Say so explicitly when it doesn't,
 * because "load the image yourself and pass a data: URL" is a fix the agent can
 * actually carry out.
 */
export async function fetchImageAsDataUrl(source: string): Promise<string> {
  const src = source.trim()
  if (!src) throw new Error('图片地址不能为空')

  if (src.startsWith('data:')) {
    if (!src.startsWith('data:image/')) throw new Error('data URL 必须是 data:image/… 类型')
    return src
  }
  if (!/^https?:\/\//i.test(src)) {
    throw new Error('图片地址必须是 data: URL 或 http(s):// 地址')
  }

  let res: Response
  try {
    res = await fetch(src, { mode: 'cors', credentials: 'omit' })
  } catch {
    throw new Error(
      `取不到 ${src}：多半是对方没开 CORS。自己把图片下载下来转成 data: URL 再传进来就能绕过。`,
    )
  }
  if (!res.ok) throw new Error(`取 ${src} 返回 HTTP ${res.status}`)

  const blob = await res.blob()
  if (!blob.type.startsWith('image/')) {
    throw new Error(`${src} 不是图片，Content-Type 是 ${blob.type || '未知'}`)
  }
  if (blob.size > MAX_IMAGE_BYTES) {
    throw new Error(`图片太大（${(blob.size / 1024 / 1024).toFixed(1)}MB），上限 25MB`)
  }
  return blobToDataUrl(blob)
}
