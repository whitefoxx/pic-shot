// ---------------------------------------------------------------------------
// Scene model — everything the editor renders is derived from a single Scene
// object. It is JSON-serialisable so it can be persisted, duplicated, shared
// through the URL and turned into a template.
// ---------------------------------------------------------------------------

export type ToolId = 'screenshot' | 'device' | 'code' | 'social' | 'qr' | 'canvas'

// --- background -------------------------------------------------------------

export interface GradientStop {
  color: string
  pos: number // 0..100
}

export type BackgroundKind =
  | 'solid'
  | 'linear'
  | 'radial'
  | 'mesh'
  | 'image'
  | 'transparent'

export type PatternKind = 'none' | 'dots' | 'grid' | 'lines' | 'cross' | 'noise'

export interface Background {
  kind: BackgroundKind
  /** solid colour, also used as the base layer under patterns */
  color: string
  angle: number // linear gradient angle, degrees
  stops: GradientStop[]
  /** for `mesh`: a raw list of css background-image layers */
  mesh: string[]
  /** for `image` */
  imageSrc: string | null
  imageFit: 'cover' | 'contain' | 'repeat'
  imageBlur: number
  imageBrightness: number
  imageScale: number
  /** overlay pattern drawn on top of the base */
  pattern: PatternKind
  patternColor: string
  patternOpacity: number
  patternSize: number
  /** whole-background noise/grain */
  grain: number
  /** vignette strength 0..100 */
  vignette: number
}

// --- subject ----------------------------------------------------------------

export type SubjectKind = 'image' | 'code' | 'social' | 'qr' | 'none'

export interface ImageSubject {
  src: string | null
  naturalWidth: number
  naturalHeight: number
  /** crop in normalised 0..1 units */
  crop: { x: number; y: number; w: number; h: number } | null
  flipX: boolean
  flipY: boolean
  brightness: number
  contrast: number
  saturation: number
  blur: number
  grayscale: number
}

export type CodeTheme =
  | 'github-dark'
  | 'github-light'
  | 'dracula'
  | 'nord'
  | 'one-dark-pro'
  | 'catppuccin-mocha'
  | 'vitesse-dark'
  | 'vitesse-light'
  | 'monokai'
  | 'min-light'

export interface CodeSubject {
  code: string
  lang: string
  theme: CodeTheme
  fontSize: number
  lineHeight: number
  showLineNumbers: boolean
  startLine: number
  tabSize: number
  padding: number
  fileName: string
  showFileName: boolean
  wrap: boolean
  /** highlight these 1-based line numbers */
  highlightLines: number[]
}

export type SocialPlatform =
  | 'x'
  | 'reddit'
  | 'linkedin'
  | 'instagram'
  | 'bluesky'
  | 'testimonial'
  | 'youtube'

export interface SocialSubject {
  platform: SocialPlatform
  theme: 'light' | 'dark' | 'dim'
  name: string
  handle: string
  avatar: string | null
  verified: boolean
  text: string
  time: string
  media: string | null
  likes: string
  reposts: string
  replies: string
  views: string
  showStats: boolean
  /** reddit */
  subreddit: string
  upvotes: string
  /** testimonial */
  rating: number
  role: string
  /** youtube */
  title: string
  channel: string
}

export interface QrSubject {
  text: string
  fg: string
  bg: string
  transparent: boolean
  margin: number
  ecc: 'L' | 'M' | 'Q' | 'H'
  dotStyle: 'square' | 'rounded' | 'dots'
  logo: string | null
  logoSize: number
  size: number
  label: string
}

// --- frames -----------------------------------------------------------------

export type WindowFrameId =
  | 'none'
  | 'macos-light'
  | 'macos-dark'
  | 'macos-glass'
  | 'browser-light'
  | 'browser-dark'
  | 'arc-light'
  | 'arc-dark'
  | 'windows-light'
  | 'windows-dark'
  | 'photograph'
  | 'minimal'

export type DeviceFrameId =
  | 'none'
  | 'iphone-16-pro'
  | 'iphone-se'
  | 'android'
  | 'ipad-air'
  | 'macbook-pro'
  | 'imac'
  | 'watch-ultra'
  | 'browser-tab'

export interface FrameConfig {
  window: WindowFrameId
  device: DeviceFrameId
  /** browser url bar text */
  url: string
  title: string
  showUrl: boolean
  showTitle: boolean
  showControls: boolean
  /** device screen colour behind a transparent screenshot */
  deviceColor: string
}

// --- transform / shadow -----------------------------------------------------

export interface Transform {
  /** outer padding as a % of the canvas' smaller side */
  padding: number
  /** inner white/coloured border around the subject */
  inset: number
  insetColor: string
  radius: number
  scale: number
  offsetX: number
  offsetY: number
  rotate: number
  tiltX: number
  tiltY: number
  perspective: number
  borderWidth: number
  borderColor: string
}

export interface ShadowConfig {
  preset: 'none' | 'soft' | 'medium' | 'hard' | 'glow' | 'long' | 'custom'
  spread: number
  blur: number
  opacity: number
  x: number
  y: number
  color: string
  /** coloured reflection derived from the image */
  reflection: number
}

// --- annotations ------------------------------------------------------------

export type AnnotationKind =
  | 'text'
  | 'arrow'
  | 'rect'
  | 'ellipse'
  | 'line'
  | 'badge'
  | 'blur'
  | 'highlight'
  | 'emoji'
  | 'image'

export interface Annotation {
  id: string
  kind: AnnotationKind
  /** position + size in canvas percentage units (0..100) */
  x: number
  y: number
  w: number
  h: number
  rotate: number
  color: string
  fill: string
  strokeWidth: number
  opacity: number
  // text
  text: string
  fontSize: number
  fontWeight: number
  fontFamily: string
  align: 'left' | 'center' | 'right'
  background: string
  padding: number
  radius: number
  // blur
  blurAmount: number
  pixelate: number
  // arrow
  curve: number
  src: string | null
}

// --- watermark --------------------------------------------------------------

export type WatermarkPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'

export interface Watermark {
  enabled: boolean
  type: 'text' | 'image'
  text: string
  imageSrc: string | null
  position: WatermarkPosition
  size: number
  opacity: number
  color: string
  margin: number
  rotate: number
  tiled: boolean
}

// --- canvas -----------------------------------------------------------------

export interface CanvasConfig {
  mode: 'auto' | 'ratio' | 'custom'
  ratioId: string
  width: number
  height: number
  radius: number
}

// --- caption / heading text -------------------------------------------------

export interface CaptionConfig {
  enabled: boolean
  title: string
  subtitle: string
  position: 'top' | 'bottom'
  align: 'left' | 'center' | 'right'
  color: string
  subtitleColor: string
  titleSize: number
  subtitleSize: number
  fontWeight: number
  gap: number
}

// --- motion -----------------------------------------------------------------

export interface MotionConfig {
  /** id from MOTION_PRESETS, or 'none' */
  preset: string
  /** length of the animation body, seconds */
  duration: number
  /** still frames before it starts, seconds */
  delay: number
  /** still frames after it lands, seconds */
  hold: number
  /** easing override; 'auto' keeps each keyframe's own curve */
  ease: string
  /** loop the preview on the stage */
  loop: boolean
}

// --- scene ------------------------------------------------------------------

export interface Scene {
  version: number
  tool: ToolId
  canvas: CanvasConfig
  background: Background
  subjectKind: SubjectKind
  image: ImageSubject
  code: CodeSubject
  social: SocialSubject
  qr: QrSubject
  frame: FrameConfig
  transform: Transform
  shadow: ShadowConfig
  caption: CaptionConfig
  annotations: Annotation[]
  watermark: Watermark
  motion: MotionConfig
}

export interface ExportSettings {
  format: 'png' | 'jpeg' | 'webp'
  scale: number
  quality: number
  fileName: string
  transparent: boolean
}

export interface VideoSettings {
  format: 'mp4' | 'webm'
  fps: number
  quality: 'high' | 'medium' | 'low'
  /** resolution multiplier over the canvas size */
  scale: number
}

export interface Template {
  id: string
  name: string
  /** partial scene merged over the current one */
  patch: Record<string, unknown>
  swatch: string
  builtin?: boolean
}
