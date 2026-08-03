import type { Template } from '@/types'

/** one-click looks: each patch is deep-merged over the current scene */
export const BUILTIN_TEMPLATES: Template[] = [
  {
    id: 'tpl-aurora',
    name: '极光暗调',
    swatch: 'linear-gradient(135deg,#8b5cf6,#22d3ee,#ec4899)',
    builtin: true,
    patch: {
      background: {
        kind: 'mesh',
        color: '#1e1b4b',
        mesh: [
          'radial-gradient(at 20% 20%, #8b5cf6 0px, transparent 60%)',
          'radial-gradient(at 85% 15%, #22d3ee 0px, transparent 60%)',
          'radial-gradient(at 70% 85%, #ec4899 0px, transparent 60%)',
          'radial-gradient(at 10% 90%, #3b82f6 0px, transparent 60%)',
        ],
        vignette: 0,
        grain: 0,
      },
      frame: { window: 'macos-dark' },
      transform: { padding: 9, radius: 14, rotate: 0, tiltX: 0, tiltY: 0, inset: 0 },
      shadow: { preset: 'soft', blur: 70, opacity: 45, x: 0, y: 28, spread: 0 },
    },
  },
  {
    id: 'tpl-studio',
    name: '影棚白',
    swatch: 'linear-gradient(135deg,#ffffff,#e6e8ee)',
    builtin: true,
    patch: {
      background: { kind: 'linear', angle: 160, stops: [
        { color: '#ffffff', pos: 0 },
        { color: '#e9ebf0', pos: 100 },
      ], vignette: 0, grain: 0, pattern: 'none' },
      frame: { window: 'macos-light' },
      transform: { padding: 12, radius: 16, inset: 0, borderWidth: 0 },
      shadow: { preset: 'medium', blur: 50, opacity: 22, x: 0, y: 20, spread: -6, color: '#1e293b' },
    },
  },
  {
    id: 'tpl-tilt',
    name: '斜置展示',
    swatch: 'linear-gradient(135deg,#0f172a,#4338ca)',
    builtin: true,
    patch: {
      background: { kind: 'linear', angle: 135, stops: [
        { color: '#0f172a', pos: 0 },
        { color: '#4338ca', pos: 100 },
      ], grain: 20, vignette: 25 },
      frame: { window: 'browser-dark' },
      transform: { padding: 14, radius: 14, tiltX: 10, tiltY: 18, rotate: -5, perspective: 1600 },
      shadow: { preset: 'long', blur: 120, opacity: 55, x: -20, y: 60, spread: -20 },
    },
  },
  {
    id: 'tpl-polaroid',
    name: '相纸',
    swatch: 'linear-gradient(135deg,#fef3c7,#fca5a5)',
    builtin: true,
    patch: {
      background: { kind: 'linear', angle: 135, stops: [
        { color: '#fef3c7', pos: 0 },
        { color: '#fca5a5', pos: 100 },
      ], pattern: 'noise', patternOpacity: 22, grain: 0 },
      frame: { window: 'photograph', showTitle: true },
      transform: { padding: 12, radius: 6, rotate: -3, tiltX: 0, tiltY: 0 },
      shadow: { preset: 'medium', blur: 34, opacity: 30, x: 4, y: 14, spread: 0 },
    },
  },
  {
    id: 'tpl-glass',
    name: '玻璃拟态',
    swatch: 'linear-gradient(135deg,#a5f3fc,#c4b5fd,#fbcfe8)',
    builtin: true,
    patch: {
      background: {
        kind: 'mesh',
        color: '#ecfeff',
        mesh: [
          'radial-gradient(at 10% 15%, #a7f3d0 0px, transparent 60%)',
          'radial-gradient(at 90% 20%, #bae6fd 0px, transparent 60%)',
          'radial-gradient(at 50% 95%, #ddd6fe 0px, transparent 60%)',
        ],
      },
      frame: { window: 'macos-glass' },
      transform: { padding: 11, radius: 18, inset: 1.2, insetColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.65)' },
      shadow: { preset: 'soft', blur: 60, opacity: 28, x: 0, y: 22, spread: 0, color: '#334155' },
    },
  },
  {
    id: 'tpl-mono',
    name: '极简黑白',
    swatch: 'linear-gradient(135deg,#f5f5f4,#1c1917)',
    builtin: true,
    patch: {
      background: { kind: 'solid', color: '#f5f5f4', pattern: 'grid', patternColor: 'rgba(0,0,0,0.06)', patternSize: 26, patternOpacity: 100, vignette: 0, grain: 0 },
      frame: { window: 'minimal' },
      transform: { padding: 10, radius: 10, tiltX: 0, tiltY: 0, rotate: 0 },
      shadow: { preset: 'hard', blur: 0, opacity: 100, x: 14, y: 14, spread: 0, color: '#1c1917' },
    },
  },
  {
    id: 'tpl-neon',
    name: '霓虹发光',
    swatch: 'linear-gradient(135deg,#020617,#7c3aed)',
    builtin: true,
    patch: {
      background: { kind: 'linear', angle: 135, stops: [
        { color: '#0f172a', pos: 0 },
        { color: '#312e81', pos: 60 },
        { color: '#7c3aed', pos: 100 },
      ], vignette: 40, grain: 18 },
      frame: { window: 'arc-dark' },
      transform: { padding: 12, radius: 16, borderWidth: 1.5, borderColor: 'rgba(167,139,250,0.6)' },
      shadow: { preset: 'glow', blur: 90, opacity: 65, x: 0, y: 0, spread: 12, color: '#8b5cf6' },
    },
  },
  {
    id: 'tpl-device',
    name: '手机实拍',
    swatch: 'linear-gradient(135deg,#fb923c,#e11d48)',
    builtin: true,
    patch: {
      background: {
        kind: 'mesh',
        color: '#7c2d12',
        mesh: [
          'radial-gradient(at 15% 25%, #fb923c 0px, transparent 60%)',
          'radial-gradient(at 90% 10%, #fbbf24 0px, transparent 60%)',
          'radial-gradient(at 60% 90%, #e11d48 0px, transparent 60%)',
        ],
      },
      frame: { window: 'none', device: 'iphone-16-pro' },
      transform: { padding: 10, rotate: 0, tiltX: 4, tiltY: -12 },
      shadow: { preset: 'long', blur: 100, opacity: 50, x: 10, y: 50, spread: -20 },
    },
  },
]

const KEY = 'picshot.templates.v1'

export function loadUserTemplates(): Template[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

export function saveUserTemplates(list: Template[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* quota */
  }
}
