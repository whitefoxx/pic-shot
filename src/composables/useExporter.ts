import { nextTick } from 'vue'
import { useEditorStore } from '@/stores/editor'
import { copyBlobToClipboard, exportFileName, renderNode, saveBlob } from '@/lib/export'
import { useToast } from './useToast'

/** wait for images inside the export node to finish decoding */
async function settle(node: HTMLElement) {
  const imgs = Array.from(node.querySelectorAll('img'))
  await Promise.all(
    imgs.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise<void>((r) => {
            img.onload = img.onerror = () => r()
          }),
    ),
  )
  // double-rAF lets the layout flush, but rAF never fires in an occluded tab —
  // race it against a timer so export can't deadlock in the background
  await Promise.race([
    new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    new Promise((r) => setTimeout(r, 200)),
  ])
}

export function useExporter() {
  const store = useEditorStore()
  const { ok, err } = useToast()

  async function build(): Promise<Blob | null> {
    const node = store.stageEl
    if (!node) {
      err('导出画布还没准备好，稍等一下再试')
      return null
    }
    store.isExporting = true
    try {
      await nextTick()
      await settle(node)
      return await renderNode(node, {
        width: store.canvasSize.w,
        height: store.canvasSize.h,
        settings: store.exportSettings,
      })
    } catch (e) {
      err(`导出失败：${(e as Error).message}`)
      return null
    } finally {
      store.isExporting = false
    }
  }

  async function download() {
    const blob = await build()
    if (!blob) return
    await saveBlob(blob, store.exportSettings)
    ok(`已保存 ${exportFileName(store.exportSettings)}`)
  }

  async function copy() {
    const blob = await build()
    if (!blob) return
    try {
      await copyBlobToClipboard(blob)
      ok('已复制到剪贴板')
    } catch {
      err('浏览器拒绝了剪贴板写入，试试直接下载')
    }
  }

  async function preview() {
    const blob = await build()
    if (!blob) return
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  return { build, download, copy, preview }
}
