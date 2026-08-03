import { createHighlighterCore, type HighlighterCore, type ThemedToken } from '@shikijs/core'
import { createJavaScriptRegexEngine } from '@shikijs/engine-javascript'

/**
 * Only the languages and themes listed here get bundled. Using the full shiki
 * bundle would emit a chunk per grammar (300+) plus the oniguruma wasm blob;
 * the JS regex engine plus an explicit list keeps `dist/` small.
 */
const LANG_LOADERS: Record<string, () => Promise<unknown>> = {
  typescript: () => import('@shikijs/langs/typescript'),
  javascript: () => import('@shikijs/langs/javascript'),
  tsx: () => import('@shikijs/langs/tsx'),
  vue: () => import('@shikijs/langs/vue'),
  html: () => import('@shikijs/langs/html'),
  css: () => import('@shikijs/langs/css'),
  json: () => import('@shikijs/langs/json'),
  python: () => import('@shikijs/langs/python'),
  go: () => import('@shikijs/langs/go'),
  rust: () => import('@shikijs/langs/rust'),
  java: () => import('@shikijs/langs/java'),
  c: () => import('@shikijs/langs/c'),
  cpp: () => import('@shikijs/langs/cpp'),
  csharp: () => import('@shikijs/langs/csharp'),
  php: () => import('@shikijs/langs/php'),
  ruby: () => import('@shikijs/langs/ruby'),
  swift: () => import('@shikijs/langs/swift'),
  kotlin: () => import('@shikijs/langs/kotlin'),
  sql: () => import('@shikijs/langs/sql'),
  bash: () => import('@shikijs/langs/bash'),
  yaml: () => import('@shikijs/langs/yaml'),
  markdown: () => import('@shikijs/langs/markdown'),
  diff: () => import('@shikijs/langs/diff'),
}

const THEME_LOADERS: Record<string, () => Promise<unknown>> = {
  'vitesse-dark': () => import('@shikijs/themes/vitesse-dark'),
  'vitesse-light': () => import('@shikijs/themes/vitesse-light'),
  'github-dark': () => import('@shikijs/themes/github-dark'),
  'github-light': () => import('@shikijs/themes/github-light'),
  dracula: () => import('@shikijs/themes/dracula'),
  nord: () => import('@shikijs/themes/nord'),
  'one-dark-pro': () => import('@shikijs/themes/one-dark-pro'),
  'catppuccin-mocha': () => import('@shikijs/themes/catppuccin-mocha'),
  monokai: () => import('@shikijs/themes/monokai'),
  'min-light': () => import('@shikijs/themes/min-light'),
}

export const CODE_LANGS = [
  { value: 'typescript', label: 'TypeScript' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'tsx', label: 'TSX / React' },
  { value: 'vue', label: 'Vue' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
  { value: 'python', label: 'Python' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'java', label: 'Java' },
  { value: 'c', label: 'C' },
  { value: 'cpp', label: 'C++' },
  { value: 'csharp', label: 'C#' },
  { value: 'php', label: 'PHP' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'swift', label: 'Swift' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'sql', label: 'SQL' },
  { value: 'bash', label: 'Shell' },
  { value: 'yaml', label: 'YAML' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'diff', label: 'Diff' },
  { value: 'text', label: '纯文本' },
]

export const CODE_THEMES = [
  { value: 'vitesse-dark', label: 'Vitesse Dark' },
  { value: 'vitesse-light', label: 'Vitesse Light' },
  { value: 'github-dark', label: 'GitHub Dark' },
  { value: 'github-light', label: 'GitHub Light' },
  { value: 'dracula', label: 'Dracula' },
  { value: 'nord', label: 'Nord' },
  { value: 'one-dark-pro', label: 'One Dark Pro' },
  { value: 'catppuccin-mocha', label: 'Catppuccin' },
  { value: 'monokai', label: 'Monokai' },
  { value: 'min-light', label: 'Min Light' },
]

let hlPromise: Promise<HighlighterCore> | null = null

async function getHighlighter(): Promise<HighlighterCore> {
  if (!hlPromise) {
    hlPromise = createHighlighterCore({
      langs: [LANG_LOADERS.typescript() as never],
      themes: [THEME_LOADERS['vitesse-dark']() as never],
      engine: createJavaScriptRegexEngine(),
    }) as Promise<HighlighterCore>
  }
  return hlPromise
}

export interface HighlightResult {
  lines: ThemedToken[][]
  fg: string
  bg: string
}

export async function highlightCode(
  code: string,
  lang: string,
  theme: string,
): Promise<HighlightResult> {
  const hl = await getHighlighter()

  let useLang = lang
  if (!hl.getLoadedLanguages().includes(lang)) {
    const loader = LANG_LOADERS[lang]
    if (loader) {
      try {
        await hl.loadLanguage((await loader()) as never)
      } catch {
        useLang = 'text'
      }
    } else {
      useLang = 'text'
    }
  }

  let useTheme = theme
  if (!hl.getLoadedThemes().includes(theme)) {
    const loader = THEME_LOADERS[theme]
    if (loader) {
      try {
        await hl.loadTheme((await loader()) as never)
      } catch {
        useTheme = 'vitesse-dark'
      }
    } else {
      useTheme = 'vitesse-dark'
    }
  }

  const res = hl.codeToTokens(code, {
    lang: useLang === 'text' ? ('text' as never) : (useLang as never),
    theme: useTheme as never,
  })
  return {
    lines: res.tokens,
    fg: res.fg || '#e6e6e6',
    bg: res.bg || '#121212',
  }
}

/** shiki packs italic/bold/underline into a bitmask */
export function tokenStyle(t: ThemedToken): Record<string, string> {
  const s: Record<string, string> = { color: t.color || 'inherit' }
  const f = t.fontStyle ?? 0
  if (f & 1) s['font-style'] = 'italic'
  if (f & 2) s['font-weight'] = '700'
  if (f & 4) s['text-decoration'] = 'underline'
  return s
}
