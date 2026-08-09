import type { Background, GradientStop } from '@/types'

export interface BgPreset {
  id: string
  name: string
  group: string
  patch: Partial<Background>
}

const stops = (...list: [string, number][]): GradientStop[] =>
  list.map(([color, pos]) => ({ color, pos }))

/** linear gradient preset helper */
const lin = (
  id: string,
  name: string,
  group: string,
  angle: number,
  ...list: [string, number][]
): BgPreset => ({
  id,
  name,
  group,
  patch: { kind: 'linear', angle, stops: stops(...list) },
})

/** mesh preset helper — base colour plus a set of radial blobs */
const mesh = (id: string, name: string, base: string, layers: string[]): BgPreset => ({
  id,
  name,
  group: '网格',
  patch: { kind: 'mesh', color: base, mesh: layers },
})

const blob = (x: number, y: number, color: string, size = 60) =>
  `radial-gradient(at ${x}% ${y}%, ${color} 0px, transparent ${size}%)`

// ---------------------------------------------------------------------------

export const BG_PRESETS: BgPreset[] = [
  // --- 网格渐变 -------------------------------------------------------------
  mesh('m-aurora', '极光', '#1e1b4b', [
    blob(20, 20, '#8b5cf6'),
    blob(85, 15, '#22d3ee'),
    blob(70, 85, '#ec4899'),
    blob(10, 90, '#3b82f6'),
  ]),
  mesh('m-sunset', '日落', '#7c2d12', [
    blob(15, 25, '#fb923c'),
    blob(90, 10, '#fbbf24'),
    blob(60, 90, '#e11d48'),
    blob(5, 80, '#9333ea', 50),
  ]),
  mesh('m-mint', '薄荷', '#ecfeff', [
    blob(10, 15, '#a7f3d0'),
    blob(90, 20, '#bae6fd'),
    blob(50, 95, '#ddd6fe'),
  ]),
  mesh('m-candy', '糖果', '#fdf2f8', [
    blob(0, 10, '#fbcfe8'),
    blob(95, 5, '#c7d2fe'),
    blob(75, 90, '#fed7aa'),
    blob(20, 85, '#a5f3fc'),
  ]),
  mesh('m-midnight', '午夜', '#020617', [
    blob(25, 10, '#1d4ed8', 50),
    blob(85, 40, '#7e22ce', 45),
    blob(50, 100, '#0ea5e9', 40),
  ]),
  mesh('m-forest', '森林', '#052e16', [
    blob(20, 20, '#16a34a', 55),
    blob(90, 30, '#65a30d', 45),
    blob(50, 95, '#0d9488', 50),
  ]),
  mesh('m-peach', '蜜桃', '#fff7ed', [
    blob(5, 20, '#fecdd3'),
    blob(85, 10, '#fde68a'),
    blob(60, 95, '#fca5a5'),
  ]),
  mesh('m-ocean', '深海', '#0c4a6e', [
    blob(10, 10, '#0ea5e9', 55),
    blob(90, 20, '#06b6d4', 50),
    blob(50, 100, '#1e3a8a', 60),
  ]),
  mesh('m-plum', '梅子', '#2e1065', [
    blob(15, 30, '#a21caf', 55),
    blob(90, 10, '#6d28d9', 50),
    blob(60, 95, '#db2777', 45),
  ]),
  mesh('m-sand', '沙丘', '#fefce8', [
    blob(10, 10, '#fef08a'),
    blob(90, 30, '#fdba74'),
    blob(45, 95, '#d9f99d'),
  ]),

  // --- 明亮 -----------------------------------------------------------------
  lin('g-indigo', '靛蓝', '明亮', 135, ['#667eea', 0], ['#764ba2', 100]),
  lin('g-flare', '晚霞', '明亮', 135, ['#f093fb', 0], ['#f5576c', 100]),
  lin('g-sky', '晴空', '明亮', 135, ['#4facfe', 0], ['#00f2fe', 100]),
  lin('g-lime', '青柠', '明亮', 135, ['#43e97b', 0], ['#38f9d7', 100]),
  lin('g-warm', '暖阳', '明亮', 135, ['#fa709a', 0], ['#fee140', 100]),
  lin('g-berry', '莓果', '明亮', 135, ['#ff9a9e', 0], ['#fecfef', 100]),
  lin('g-royal', '皇家', '明亮', 135, ['#5ee7df', 0], ['#b490ca', 100]),
  lin('g-fire', '火焰', '明亮', 135, ['#f83600', 0], ['#f9d423', 100]),
  lin('g-grape', '葡萄', '明亮', 135, ['#a18cd1', 0], ['#fbc2eb', 100]),
  lin('g-tropic', '热带', '明亮', 135, ['#00c6fb', 0], ['#005bea', 100]),
  lin('g-mango', '芒果', '明亮', 135, ['#ffe259', 0], ['#ffa751', 100]),
  lin('g-bloom', '花开', '明亮', 135, ['#ee9ca7', 0], ['#ffdde1', 100]),
  lin('g-tri', '三色', '明亮', 135, ['#fccb90', 0], ['#d57eeb', 50], ['#5b86e5', 100]),
  lin('g-cotton', '棉花糖', '明亮', 160, ['#a1c4fd', 0], ['#c2e9fb', 100]),

  // --- 柔和 -----------------------------------------------------------------
  lin('p-blush', '腮红', '柔和', 135, ['#fdfbfb', 0], ['#ebedee', 100]),
  lin('p-cream', '奶油', '柔和', 135, ['#fff1eb', 0], ['#ace0f9', 100]),
  lin('p-lilac', '丁香', '柔和', 135, ['#e0c3fc', 0], ['#8ec5fc', 100]),
  lin('p-rose', '玫瑰', '柔和', 135, ['#ffdee9', 0], ['#b5fffc', 100]),
  lin('p-sage', '鼠尾草', '柔和', 135, ['#d4fc79', 0], ['#96e6a1', 100]),
  lin('p-ice', '冰川', '柔和', 135, ['#e6f0ff', 0], ['#f6f9ff', 100]),
  lin('p-linen', '亚麻', '柔和', 135, ['#fdfcfb', 0], ['#e2d1c3', 100]),
  lin('p-fog', '薄雾', '柔和', 135, ['#f5f7fa', 0], ['#c3cfe2', 100]),

  // --- 深色 -----------------------------------------------------------------
  lin('d-carbon', '碳黑', '深色', 135, ['#232526', 0], ['#414345', 100]),
  lin('d-space', '太空', '深色', 135, ['#0f0c29', 0], ['#302b63', 50], ['#24243e', 100]),
  lin('d-nightsky', '夜空', '深色', 135, ['#141e30', 0], ['#243b55', 100]),
  lin('d-wine', '酒红', '深色', 135, ['#42275a', 0], ['#734b6d', 100]),
  lin('d-emerald', '祖母绿', '深色', 135, ['#0b3d2e', 0], ['#14b8a6', 100]),
  lin('d-ember', '余烬', '深色', 135, ['#200122', 0], ['#6f0000', 100]),
  lin('d-steel', '钢铁', '深色', 135, ['#1f2937', 0], ['#4b5563', 100]),
  lin('d-neon', '霓虹', '深色', 135, ['#0f172a', 0], ['#312e81', 60], ['#7c3aed', 100]),

  // --- 单色 -----------------------------------------------------------------
  { id: 's-white', name: '纯白', group: '单色', patch: { kind: 'solid', color: '#ffffff' } },
  { id: 's-paper', name: '纸白', group: '单色', patch: { kind: 'solid', color: '#f5f5f4' } },
  { id: 's-black', name: '纯黑', group: '单色', patch: { kind: 'solid', color: '#000000' } },
  { id: 's-ink', name: '墨黑', group: '单色', patch: { kind: 'solid', color: '#0f1115' } },
  { id: 's-slate', name: '石板', group: '单色', patch: { kind: 'solid', color: '#334155' } },
  { id: 's-indigo', name: '靛青', group: '单色', patch: { kind: 'solid', color: '#4f46e5' } },
  { id: 's-teal', name: '青碧', group: '单色', patch: { kind: 'solid', color: '#0d9488' } },
  { id: 's-amber', name: '琥珀', group: '单色', patch: { kind: 'solid', color: '#f59e0b' } },
  { id: 's-rose', name: '玫红', group: '单色', patch: { kind: 'solid', color: '#e11d48' } },
  {
    id: 's-transparent',
    name: '透明',
    group: '单色',
    patch: { kind: 'transparent' },
  },
]

export const BG_GROUPS = ['网格', '明亮', '柔和', '深色', '单色']

// ---------------------------------------------------------------------------
// CSS generation
// ---------------------------------------------------------------------------

export function gradientCss(bg: Background): string {
  const list = [...bg.stops].sort((a, b) => a.pos - b.pos)
  const body = list.map((s) => `${s.color} ${s.pos}%`).join(', ')
  if (bg.kind === 'radial') {
    const rad = ((bg.angle - 90) * Math.PI) / 180
    const cx = Math.round(50 + Math.cos(rad) * 50)
    const cy = Math.round(50 + Math.sin(rad) * 50)
    return `radial-gradient(120% 120% at ${cx}% ${cy}%, ${body})`
  }
  return `linear-gradient(${bg.angle}deg, ${body})`
}

/** the bottom-most background layer (everything except image) */
export function baseLayerStyle(bg: Background): Record<string, string> {
  switch (bg.kind) {
    case 'solid':
      return { background: bg.color }
    case 'linear':
    case 'radial':
      return { background: gradientCss(bg) }
    case 'mesh':
      return {
        'background-color': bg.color,
        'background-image': bg.mesh.join(', '),
      }
    case 'image':
      return { background: bg.color }
    case 'transparent':
      return { background: 'transparent' }
    default:
      return { background: bg.color }
  }
}

export function patternStyle(bg: Background): Record<string, string> | null {
  if (bg.pattern === 'none') return null
  const c = bg.patternColor
  const s = bg.patternSize
  const common = { opacity: String(bg.patternOpacity / 100) }
  switch (bg.pattern) {
    case 'dots':
      return {
        ...common,
        'background-image': `radial-gradient(${c} 1.4px, transparent 1.5px)`,
        'background-size': `${s}px ${s}px`,
      }
    case 'grid':
      return {
        ...common,
        'background-image': `linear-gradient(${c} 1px, transparent 1px), linear-gradient(90deg, ${c} 1px, transparent 1px)`,
        'background-size': `${s}px ${s}px`,
      }
    case 'lines':
      return {
        ...common,
        'background-image': `repeating-linear-gradient(45deg, ${c} 0 1px, transparent 1px ${s}px)`,
      }
    case 'cross': {
      // centred grid lines masked to a disc around each intersection → plus signs
      const line = `transparent calc(50% - 0.8px), ${c} calc(50% - 0.8px), ${c} calc(50% + 0.8px), transparent calc(50% + 0.8px)`
      const r = s * 0.18
      return {
        ...common,
        'background-image': `linear-gradient(to bottom, ${line}), linear-gradient(to right, ${line})`,
        'background-size': `${s}px ${s}px`,
        'mask-image': `radial-gradient(circle, black ${r}px, transparent ${r + 0.5}px)`,
        'mask-size': `${s}px ${s}px`,
      }
    }
    case 'noise':
      return {
        ...common,
        'background-image': noiseUrl(0.85),
        'background-size': '180px 180px',
      }
    default:
      return null
  }
}

export function noiseUrl(freq: number): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`
  return `url("data:image/svg+xml,${svg.replace(/#/g, '%23').replace(/"/g, "'").replace(/</g, '%3C').replace(/>/g, '%3E')}")`
}

export function vignetteStyle(bg: Background): Record<string, string> | null {
  if (!bg.vignette) return null
  return {
    'background-image': `radial-gradient(circle at 50% 50%, transparent 35%, rgba(0,0,0,${(
      bg.vignette / 100
    ).toFixed(3)}) 100%)`,
  }
}

export function grainStyle(bg: Background): Record<string, string> | null {
  if (!bg.grain) return null
  return {
    'background-image': noiseUrl(0.9),
    'background-size': '160px 160px',
    opacity: String((bg.grain / 100) * 0.6),
    'mix-blend-mode': 'overlay',
  }
}

/** a small css string suitable for a swatch preview button */
export function presetSwatchCss(p: BgPreset): Record<string, string> {
  const patch = p.patch
  if (patch.kind === 'mesh') {
    return {
      'background-color': patch.color || '#000',
      'background-image': (patch.mesh || []).join(', '),
    }
  }
  if (patch.kind === 'solid') return { background: patch.color || '#000' }
  if (patch.kind === 'transparent') return {}
  const list = [...(patch.stops || [])].sort((a, b) => a.pos - b.pos)
  return {
    background: `linear-gradient(${patch.angle ?? 135}deg, ${list
      .map((s) => `${s.color} ${s.pos}%`)
      .join(', ')})`,
  }
}
