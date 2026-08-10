import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
// from ./register, not the barrel — the landing page uses this composable and
// must not pull the editor's tool modules into the entry chunk
import { registerTools, isWebMcpSupported, type RegisterResult } from '@/lib/webmcp/register'
import type { PicShotTool } from '@/lib/webmcp/schema'

/**
 * Register a page's WebMCP tools for as long as the component is mounted.
 *
 * The spec has no `unregisterTool()` — an `AbortSignal` is the only way back
 * out — so the controller is tied to the component lifecycle. That also makes
 * the tool surface route-scoped for free: leaving the editor takes the editor's
 * tools with it, which is what stops an agent from calling `export_image` on a
 * page that has no canvas.
 */
export function useWebMcp(build: () => PicShotTool[]) {
  const supported = ref(isWebMcpSupported())
  const tools = shallowRef<PicShotTool[]>([])
  const result = shallowRef<RegisterResult | null>(null)

  let controller: AbortController | null = null

  onMounted(async () => {
    if (!supported.value) return
    controller = new AbortController()
    tools.value = build()
    try {
      result.value = await registerTools(tools.value, controller.signal)
      if (import.meta.env.DEV && result.value.failed.length) {
        console.warn('[picshot/webmcp] 部分工具注册失败', result.value.failed)
      }
    } catch (e) {
      console.warn('[picshot/webmcp] 注册失败', e)
    }
  })

  onBeforeUnmount(() => {
    controller?.abort()
    controller = null
    result.value = null
  })

  return { supported, tools, result }
}
