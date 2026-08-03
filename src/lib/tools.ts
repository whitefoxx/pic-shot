import { Code2, Image as ImageIcon, LayoutTemplate, MessageSquare, QrCode, Smartphone } from 'lucide-vue-next'
import type { ToolId } from '@/types'

export interface ToolMeta {
  id: ToolId
  name: string
  tagline: string
  desc: string
  icon: unknown
  accent: string
}

export const TOOLS: ToolMeta[] = [
  {
    id: 'screenshot',
    name: '截图美化',
    tagline: '给截图加背景和窗口外壳',
    desc: '渐变背景、macOS/浏览器外壳、阴影、3D 倾斜、标注打码，一步到位。',
    icon: ImageIcon,
    accent: 'linear-gradient(135deg,#6366f1,#a855f7)',
  },
  {
    id: 'device',
    name: '设备套壳',
    tagline: '放进 iPhone / MacBook',
    desc: 'App 截图套上真机外壳，做 App Store 截图和产品页配图。',
    icon: Smartphone,
    accent: 'linear-gradient(135deg,#f97316,#e11d48)',
  },
  {
    id: 'code',
    name: '代码配图',
    tagline: '把代码变成好看的图',
    desc: '语法高亮、行号、高亮行、十种主题，适合发推和写文章。',
    icon: Code2,
    accent: 'linear-gradient(135deg,#10b981,#0ea5e9)',
  },
  {
    id: 'social',
    name: '社交帖截图',
    tagline: '推文 / Reddit / 小红书风',
    desc: '生成 X、Bluesky、LinkedIn、Reddit、Instagram、YouTube、推荐语卡片。',
    icon: MessageSquare,
    accent: 'linear-gradient(135deg,#0ea5e9,#6366f1)',
  },
  {
    id: 'qr',
    name: '二维码',
    tagline: '带 Logo 的高清码',
    desc: '自定义颜色和码点形状，中心放 Logo，导出任意倍率的高清图。',
    icon: QrCode,
    accent: 'linear-gradient(135deg,#8b5cf6,#ec4899)',
  },
  {
    id: 'canvas',
    name: '空白画布',
    tagline: '从零开始拼一张图',
    desc: '没有主体，只用背景加文字和图形，做封面图和引用卡片。',
    icon: LayoutTemplate,
    accent: 'linear-gradient(135deg,#f59e0b,#84cc16)',
  },
]

export function findTool(id: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.id === id)
}
