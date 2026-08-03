import type { DeviceFrameId } from '@/types'

export interface DeviceSpec {
  id: DeviceFrameId
  name: string
  group: '手机' | '平板' | '电脑' | '手表'
  /** logical screen size in px */
  screen: [number, number]
  bezel: { t: number; r: number; b: number; l: number }
  radius: number
  screenRadius: number
  /** css background of the shell */
  body: string
  /** inner hairline highlight */
  ring: string
  notch: 'island' | 'notch' | 'punch' | 'home' | 'none'
  /** extra height below the shell (macbook base / imac stand) */
  foot: 'none' | 'macbook' | 'imac'
  footHeight: number
  buttons: boolean
  crown: boolean
}

const TITANIUM = 'linear-gradient(150deg,#8d8d92 0%,#3f4045 22%,#6b6c71 48%,#2e2f33 74%,#7d7e83 100%)'
const SPACE_GREY = 'linear-gradient(155deg,#5b5d63 0%,#2a2c31 30%,#44464c 60%,#1f2126 100%)'
const SILVER = 'linear-gradient(155deg,#e8e9ec 0%,#b8bbc2 28%,#dcdee3 55%,#a7aab2 80%,#e2e4e8 100%)'

export const DEVICES: DeviceSpec[] = [
  {
    id: 'iphone-16-pro',
    name: 'iPhone 16 Pro',
    group: '手机',
    screen: [393, 852],
    bezel: { t: 13, r: 13, b: 13, l: 13 },
    radius: 62,
    screenRadius: 50,
    body: TITANIUM,
    ring: 'rgba(255,255,255,0.28)',
    notch: 'island',
    foot: 'none',
    footHeight: 0,
    buttons: true,
    crown: false,
  },
  {
    id: 'iphone-se',
    name: 'iPhone SE',
    group: '手机',
    screen: [375, 667],
    bezel: { t: 66, r: 13, b: 82, l: 13 },
    radius: 44,
    screenRadius: 3,
    body: SPACE_GREY,
    ring: 'rgba(255,255,255,0.2)',
    notch: 'home',
    foot: 'none',
    footHeight: 0,
    buttons: true,
    crown: false,
  },
  {
    id: 'android',
    name: 'Android',
    group: '手机',
    screen: [412, 892],
    bezel: { t: 11, r: 11, b: 11, l: 11 },
    radius: 46,
    screenRadius: 36,
    body: 'linear-gradient(155deg,#3c4048 0%,#15171b 40%,#2c2f36 70%,#101216 100%)',
    ring: 'rgba(255,255,255,0.18)',
    notch: 'punch',
    foot: 'none',
    footHeight: 0,
    buttons: true,
    crown: false,
  },
  {
    id: 'ipad-air',
    name: 'iPad Air',
    group: '平板',
    screen: [820, 1140],
    bezel: { t: 26, r: 26, b: 26, l: 26 },
    radius: 44,
    screenRadius: 20,
    body: SPACE_GREY,
    ring: 'rgba(255,255,255,0.2)',
    notch: 'none',
    foot: 'none',
    footHeight: 0,
    buttons: false,
    crown: false,
  },
  {
    id: 'macbook-pro',
    name: 'MacBook Pro',
    group: '电脑',
    screen: [1512, 950],
    bezel: { t: 26, r: 20, b: 22, l: 20 },
    radius: 20,
    screenRadius: 6,
    body: SPACE_GREY,
    ring: 'rgba(255,255,255,0.14)',
    notch: 'notch',
    foot: 'macbook',
    footHeight: 34,
    buttons: false,
    crown: false,
  },
  {
    id: 'imac',
    name: 'iMac',
    group: '电脑',
    screen: [1470, 828],
    bezel: { t: 22, r: 22, b: 100, l: 22 },
    radius: 22,
    screenRadius: 4,
    body: SILVER,
    ring: 'rgba(255,255,255,0.5)',
    notch: 'none',
    foot: 'imac',
    footHeight: 150,
    buttons: false,
    crown: false,
  },
  {
    id: 'watch-ultra',
    name: 'Apple Watch',
    group: '手表',
    screen: [205, 251],
    bezel: { t: 16, r: 16, b: 16, l: 16 },
    radius: 62,
    screenRadius: 48,
    body: 'linear-gradient(150deg,#d9a441 0%,#8a6420 30%,#c9973a 60%,#6d4d17 100%)',
    ring: 'rgba(255,255,255,0.35)',
    notch: 'none',
    foot: 'none',
    footHeight: 0,
    buttons: false,
    crown: true,
  },
]

export function getDevice(id: DeviceFrameId): DeviceSpec | null {
  if (id === 'none') return null
  return DEVICES.find((d) => d.id === id) ?? null
}

/** total footprint of the device including bezels + stand */
export function deviceOuterSize(spec: DeviceSpec): { w: number; h: number } {
  return {
    w: spec.screen[0] + spec.bezel.l + spec.bezel.r,
    h: spec.screen[1] + spec.bezel.t + spec.bezel.b + spec.footHeight,
  }
}
