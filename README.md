# PicShot

纯前端的截图美化器 —— 对标 [picyard.in](https://www.picyard.in/) 的能力，UI/UX 重做。
除了登录 / 授权 / 支付（暂未实现）之外，所有处理都在浏览器里完成，图片不上传任何服务器。

技术栈：pnpm + Vue 3 + Vite + TypeScript + Tailwind CSS v4 + Pinia。

## 跑起来

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # 输出到 dist/，纯静态，可直接丢 CDN
```

> 注意：不要在 dev server 还开着的时候跑 `pnpm build`，两者共用构建目录。

## 六个工具，一套引擎

首页是工具入口，六个工具共用同一个「美化画布」，区别只在**主体**是什么：

| 工具 | 主体 | 说明 |
| --- | --- | --- |
| 截图美化 | 上传的图片 | 拖拽 / 点击 / `⌘V` 粘贴均可 |
| 设备套壳 | 图片 + 真机外壳 | iPhone 16 Pro / iPhone SE / Android / iPad / MacBook Pro / iMac / Apple Watch |
| 代码配图 | 语法高亮的代码块 | shiki 渲染，23 种语言 + 10 套主题 |
| 社交帖截图 | 社交卡片 | X / Bluesky / LinkedIn / Reddit / Instagram / YouTube / 推荐语 |
| 二维码 | QR 码 | 自定义码点形状、配色、中心 Logo、纠错等级 |
| 空白画布 | 无 | 只有背景 + 文字 + 图形，做封面图 |

主体之外的所有能力（背景、外壳、变换、阴影、标注、水印、导出）对六个工具完全一致。

## 能力清单

**背景** — 纯色 / 线性 / 径向 / 网格渐变 / 上传图片 / 透明；50+ 内置预设分五组；
可编辑色标与角度；叠加圆点 / 网格 / 斜线 / 噪点图案；暗角与颗粒。

**外壳** — macOS 浅色 / 深色 / 毛玻璃、浏览器（可编辑地址栏）、Arc、Windows、相纸、极简描边；
或换成上面那七种设备外壳。

**变换** — 外边距、圆角、缩放、位移（画布上直接拖）、平面旋转、3D 俯仰 / 偏转 / 透视距离；
六个倾斜预设；内衬与外描边。

**阴影** — 无 / 柔和 / 中等 / 硬边 / 发光 / 长投六种预设，模糊、扩散、浓度、偏移、颜色可细调。

**标注** — 文字（双击就地编辑）、箭头（可弯曲）、矩形、椭圆、直线、序号徽章、高亮、
打码（真模糊或色块）、表情、贴纸图片；拖拽移动、四角缩放、方向键微调、图层列表。

**文字与水印** — 画布标题 / 副标题；文字或 Logo 水印，九宫格定位或平铺满屏。

**画布** — 自动尺寸，或 24 种预设（1:1、16:9、9:16、X、小红书、公众号封面、
Instagram、YouTube、Product Hunt、App Store 截图…），也可自定义宽高。

**导出** — PNG / JPG / WebP，1×–4×，透明背景，下载 / 复制到剪贴板 / 新标签打开。

**其它** — 8 个一键风格模板 + 自定义模板；撤销重做（`⌘Z` / `⌘⇧Z`）；
画布状态自动存本地；明暗主题。

## 实现要点

**渲染即导出。** 预览和导出跑的是同一个 `SceneRenderer` 组件，导出时用一份 1:1 的
离屏副本经 `modern-screenshot` 光栅化，所以所见即所得，不存在预览与成图对不上的问题。
3D 透视、阴影、毛玻璃这些直接吃浏览器的渲染能力，不用自己在 canvas 上重写一遍。

**一个 Scene 说明一切。** `src/types.ts` 里的 `Scene` 是可 JSON 序列化的单一状态对象，
撤销重做是它的快照栈，本地持久化是它的序列化，模板是往它身上 deep-merge 一个 patch。

**打码是真打码。** 模糊标注不是盖一层毛玻璃（那玩意导不出来），而是把整个主体图层复制一份、
加 `filter: blur()`、再用 `clip-path` 裁到标注框——几何完全对齐，导出后依然是糊的。

**尺寸测量避开变换。** 代码块和社交卡片高度不定，靠 `ResizeObserver` 回填。
测量用 `offsetHeight` 而不是 `getBoundingClientRect()`——后者会被舞台缩放污染，
量出来的值又会反过来影响画布尺寸，形成收敛到 0 的反馈环。
`ResizeObserver` 的 0×0 回调要忽略：被 `v-if` 拆下的元素会报 0×0，
不过滤会把「适应画布」的缩放基准打成 0。

**克隆状态不用 `structuredClone`。** 它对 Vue 的 reactive Proxy 直接抛
`DataCloneError`，而且异常发生在事件 handler 里时表现为「点了没反应」的静默失效。
场景模型本来就是可 JSON 序列化的，克隆一律 JSON 往返。

**裁剪图片要显式 `max-width: none`。** Tailwind preflight 给 `img` 设了
`max-width: 100%`，会把故意大于容器的裁剪图钳回去——宽度被钳、高度不钳，
症状是画面偏移加单侧黑边，且只在裁剪比例越过容器时出现。

**导出不等 `img.decode()`。** Chrome 把 decode 回调挂在帧调度器上，窗口被
遮挡时可能永不派发；而 `modern-screenshot` 对每张图都 `await decode()`，默认
30 秒超时——一次 3 秒的导出因此变成 31 秒。资源全是 `data:` URL 时把
`timeout` 压到 1.5 秒即可，像素在 `drawImage` 时反正会同步解码。

## 目录

```
src/
  lib/          背景/边框/设备/画布尺寸/模板/高亮/导出 等纯逻辑
  stores/       editor.ts：Scene 状态、派生尺寸、撤销重做、持久化
  components/
    scene/      渲染层：SceneRenderer → SubjectStack → 各类主体
    editor/     编辑器外壳：工具栏、侧栏、舞台、各控制面板
    ui/         Slider / ColorField / Segmented 等基础控件
  views/        HomeView（工具画廊）、EditorView
```

## 没做的部分

登录、授权、支付按要求跳过。要接的话，只有「保存到云端 / 团队模板 / 去水印」这类
需要账号的功能才需要后端，画布本身不需要。
