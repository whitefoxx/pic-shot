import { ref, watchEffect } from 'vue'

const KEY = 'picshot.theme'
const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null
const isDark = ref(stored ? stored === 'dark' : true)

watchEffect(() => {
  document.documentElement.classList.toggle('dark', isDark.value)
  try {
    localStorage.setItem(KEY, isDark.value ? 'dark' : 'light')
  } catch {
    /* ignore */
  }
})

export function useTheme() {
  return {
    isDark,
    toggle: () => (isDark.value = !isDark.value),
  }
}
