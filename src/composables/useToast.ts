import { ref } from 'vue'

export interface Toast {
  id: number
  text: string
  tone: 'ok' | 'err' | 'info'
}

const toasts = ref<Toast[]>([])
let seq = 0

export function useToast() {
  function push(text: string, tone: Toast['tone'] = 'info', ms = 2600) {
    const id = ++seq
    toasts.value.push({ id, text, tone })
    setTimeout(() => {
      toasts.value = toasts.value.filter((t) => t.id !== id)
    }, ms)
  }
  return {
    toasts,
    toast: push,
    ok: (t: string) => push(t, 'ok'),
    err: (t: string) => push(t, 'err', 4000),
  }
}
