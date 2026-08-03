import type { WindowFrameId } from '@/types'

export interface FrameSpec {
  id: WindowFrameId
  name: string
  style: 'none' | 'macos' | 'browser' | 'arc' | 'windows' | 'photo' | 'minimal'
  theme: 'light' | 'dark' | 'glass'
  /** titlebar height in logical px (before the unit scale) */
  bar: number
}

export const FRAMES: FrameSpec[] = [
  { id: 'none', name: '无', style: 'none', theme: 'light', bar: 0 },
  { id: 'macos-light', name: 'macOS 浅色', style: 'macos', theme: 'light', bar: 34 },
  { id: 'macos-dark', name: 'macOS 深色', style: 'macos', theme: 'dark', bar: 34 },
  { id: 'macos-glass', name: 'macOS 毛玻璃', style: 'macos', theme: 'glass', bar: 34 },
  { id: 'browser-light', name: '浏览器 浅色', style: 'browser', theme: 'light', bar: 46 },
  { id: 'browser-dark', name: '浏览器 深色', style: 'browser', theme: 'dark', bar: 46 },
  { id: 'arc-light', name: 'Arc 浅色', style: 'arc', theme: 'light', bar: 30 },
  { id: 'arc-dark', name: 'Arc 深色', style: 'arc', theme: 'dark', bar: 30 },
  { id: 'windows-light', name: 'Windows 浅色', style: 'windows', theme: 'light', bar: 32 },
  { id: 'windows-dark', name: 'Windows 深色', style: 'windows', theme: 'dark', bar: 32 },
  { id: 'photograph', name: '相纸', style: 'photo', theme: 'light', bar: 0 },
  { id: 'minimal', name: '极简描边', style: 'minimal', theme: 'light', bar: 0 },
]

export function getFrame(id: WindowFrameId): FrameSpec {
  return FRAMES.find((f) => f.id === id) ?? FRAMES[0]
}

export const FRAME_SURFACE: Record<string, { bg: string; fg: string; border: string; sub: string }> =
  {
    light: {
      bg: 'linear-gradient(180deg,#fdfdfe,#f0f1f4)',
      fg: '#3a3f4b',
      border: 'rgba(0,0,0,0.10)',
      sub: '#ffffff',
    },
    dark: {
      bg: 'linear-gradient(180deg,#32363f,#22262e)',
      fg: '#c8ccd6',
      border: 'rgba(255,255,255,0.09)',
      sub: 'rgba(255,255,255,0.07)',
    },
    glass: {
      bg: 'linear-gradient(180deg,rgba(255,255,255,0.30),rgba(255,255,255,0.14))',
      fg: 'rgba(255,255,255,0.92)',
      border: 'rgba(255,255,255,0.28)',
      sub: 'rgba(255,255,255,0.18)',
    },
  }
