export interface RatioPreset {
  id: string
  name: string
  group: string
  w: number
  h: number
  hint?: string
}

export const RATIO_PRESETS: RatioPreset[] = [
  { id: 'auto', name: '自动', group: '基础', w: 0, h: 0, hint: '跟随内容' },
  { id: '1-1', name: '1:1', group: '基础', w: 1200, h: 1200 },
  { id: '4-3', name: '4:3', group: '基础', w: 1440, h: 1080 },
  { id: '3-2', name: '3:2', group: '基础', w: 1440, h: 960 },
  { id: '16-9', name: '16:9', group: '基础', w: 1600, h: 900 },
  { id: '2-1', name: '2:1', group: '基础', w: 1600, h: 800 },
  { id: '3-4', name: '3:4', group: '基础', w: 1080, h: 1440 },
  { id: '9-16', name: '9:16', group: '基础', w: 900, h: 1600 },

  { id: 'x-post', name: 'X 帖子', group: '社交', w: 1600, h: 900, hint: '16:9' },
  { id: 'x-header', name: 'X 头图', group: '社交', w: 1500, h: 500 },
  { id: 'og', name: 'Open Graph', group: '社交', w: 1200, h: 630 },
  { id: 'li-post', name: 'LinkedIn', group: '社交', w: 1200, h: 627 },
  { id: 'ig-square', name: 'IG 方形', group: '社交', w: 1080, h: 1080 },
  { id: 'ig-portrait', name: 'IG 竖版', group: '社交', w: 1080, h: 1350 },
  { id: 'ig-story', name: 'IG 快拍', group: '社交', w: 1080, h: 1920 },
  { id: 'yt-thumb', name: 'YouTube 封面', group: '社交', w: 1280, h: 720 },
  { id: 'xhs', name: '小红书', group: '社交', w: 1080, h: 1440, hint: '3:4' },
  { id: 'wechat', name: '公众号封面', group: '社交', w: 900, h: 383, hint: '2.35:1' },

  { id: 'ph', name: 'Product Hunt', group: '产品', w: 1270, h: 760 },
  { id: 'dribbble', name: 'Dribbble', group: '产品', w: 800, h: 600 },
  { id: 'appstore-6-7', name: 'App Store 6.7"', group: '产品', w: 1290, h: 2796 },
  { id: 'appstore-ipad', name: 'App Store iPad', group: '产品', w: 2048, h: 2732 },
  { id: 'macbook', name: 'MacBook 壁纸', group: '产品', w: 2560, h: 1600 },
  { id: 'slide', name: '幻灯片 16:9', group: '产品', w: 1920, h: 1080 },
]

export const RATIO_GROUPS = ['基础', '社交', '产品']

export function findRatio(id: string): RatioPreset | undefined {
  return RATIO_PRESETS.find((r) => r.id === id)
}
