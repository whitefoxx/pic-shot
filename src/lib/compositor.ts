// ---------------------------------------------------------------------------
// A tiny WebGL layer compositor.
//
// The video exporter rasterises the scene ONCE into two textures (background /
// foreground) and then redraws them per frame under an animated transform.
// Re-rasterising the DOM every frame would cost seconds per frame; this costs
// microseconds.
//
// WebGL rather than canvas 2d because half the presets are 3D — canvas 2d only
// does affine transforms, so `rotateY` would have to be faked with a squash.
// Here we replicate CSS' own projection (`perspective(d) · T · Rx · Ry · Rz ·
// S`) as a real 4×4 matrix, which makes the exported video match the CSS
// preview instead of merely resembling it.
// ---------------------------------------------------------------------------

import type { LayerMotion } from './motion'

const VERT = `
attribute vec2 aPos;
uniform mat4 uMat;
uniform vec2 uSize;
varying vec2 vUv;
void main() {
  vUv = aPos;
  vec2 p = (aPos - 0.5) * uSize;
  vec4 q = uMat * vec4(p, 0.0, 1.0);
  // q.xy is already in pixels on the projection plane; the perspective divide
  // by q.w happens for free between here and the fragment stage
  gl_Position = vec4(q.x * 2.0 / uSize.x, -q.y * 2.0 / uSize.y, 0.0, q.w);
}`

const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  // textures are uploaded premultiplied, so a flat multiply is the correct fade
  gl_FragColor = texture2D(uTex, vUv) * uOpacity;
}`

// --- 4×4 matrices, column-major (m[col * 4 + row]) ---------------------------

type Mat4 = Float32Array

function identity(): Mat4 {
  const m = new Float32Array(16)
  m[0] = m[5] = m[10] = m[15] = 1
  return m
}

function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16)
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[r] * b[c * 4] +
        a[4 + r] * b[c * 4 + 1] +
        a[8 + r] * b[c * 4 + 2] +
        a[12 + r] * b[c * 4 + 3]
    }
  }
  return out
}

function translate(x: number, y: number): Mat4 {
  const m = identity()
  m[12] = x
  m[13] = y
  return m
}

function rotateX(deg: number): Mat4 {
  const a = (deg * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  const m = identity()
  m[5] = c
  m[6] = s
  m[9] = -s
  m[10] = c
  return m
}

function rotateY(deg: number): Mat4 {
  const a = (deg * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  const m = identity()
  m[0] = c
  m[2] = -s
  m[8] = s
  m[10] = c
  return m
}

function rotateZ(deg: number): Mat4 {
  const a = (deg * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  const m = identity()
  m[0] = c
  m[1] = s
  m[4] = -s
  m[5] = c
  return m
}

function scaleM(s: number): Mat4 {
  const m = identity()
  m[0] = m[5] = m[10] = s
  return m
}

function perspectiveM(d: number): Mat4 {
  const m = identity()
  m[11] = -1 / d
  return m
}

/** the exact composition CSS applies for `perspective(d) translate rotate scale` */
export function layerMatrix(m: LayerMotion, w: number, h: number): Mat4 {
  const maxDim = Math.max(w, h)
  let out = m.rotateX || m.rotateY ? perspectiveM(Math.max(1, m.perspective * maxDim)) : identity()
  out = multiply(out, translate(m.x * w, m.y * h))
  if (m.rotateX) out = multiply(out, rotateX(m.rotateX))
  if (m.rotateY) out = multiply(out, rotateY(m.rotateY))
  if (m.rotate) out = multiply(out, rotateZ(m.rotate))
  if (m.scale !== 1) out = multiply(out, scaleM(m.scale))
  return out
}

// --- compositor -------------------------------------------------------------

export type LayerSource = TexImageSource

export class LayerCompositor {
  readonly canvas: HTMLCanvasElement
  private gl: WebGLRenderingContext
  private program: WebGLProgram
  private loc: {
    aPos: number
    uMat: WebGLUniformLocation
    uSize: WebGLUniformLocation
    uTex: WebGLUniformLocation
    uOpacity: WebGLUniformLocation
  }
  private textures: WebGLTexture[] = []

  constructor(width: number, height: number) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    // `alpha: false` gives an opaque backbuffer, which is what a video wants;
    // `preserveDrawingBuffer` keeps the pixels readable when the encoder grabs
    // the frame outside of the rAF that drew it
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      desynchronized: false,
    })
    if (!gl) throw new Error('浏览器没有可用的 WebGL 上下文')

    this.canvas = canvas
    this.gl = gl
    this.program = buildProgram(gl)
    this.loc = {
      aPos: gl.getAttribLocation(this.program, 'aPos'),
      uMat: gl.getUniformLocation(this.program, 'uMat')!,
      uSize: gl.getUniformLocation(this.program, 'uSize')!,
      uTex: gl.getUniformLocation(this.program, 'uTex')!,
      uOpacity: gl.getUniformLocation(this.program, 'uOpacity')!,
    }

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    // a unit quad as a triangle strip, (0,0) = top-left of the layer
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(this.loc.aPos)
    gl.vertexAttribPointer(this.loc.aPos, 2, gl.FLOAT, false, 0, 0)

    gl.useProgram(this.program)
    gl.uniform2f(this.loc.uSize, width, height)
    gl.uniform1i(this.loc.uTex, 0)
    gl.viewport(0, 0, width, height)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }

  /** upload a rasterised layer; returns a handle to pass to `draw` */
  addLayer(source: LayerSource): WebGLTexture {
    const gl = this.gl
    const tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, tex)
    // canvases hand over straight alpha — let the driver premultiply so the
    // blend equation above stays correct
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    this.textures.push(tex)
    return tex
  }

  clear(color: [number, number, number] = [0, 0, 0]) {
    const gl = this.gl
    gl.clearColor(color[0], color[1], color[2], 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }

  draw(tex: WebGLTexture, m: LayerMotion) {
    if (m.opacity <= 0.001) return
    const gl = this.gl
    gl.useProgram(this.program)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniformMatrix4fv(this.loc.uMat, false, layerMatrix(m, this.canvas.width, this.canvas.height))
    gl.uniform1f(this.loc.uOpacity, m.opacity)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  dispose() {
    const gl = this.gl
    for (const t of this.textures) gl.deleteTexture(t)
    this.textures = []
    gl.deleteProgram(this.program)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    this.canvas.width = this.canvas.height = 1
  }
}

function buildProgram(gl: WebGLRenderingContext): WebGLProgram {
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh)
      gl.deleteShader(sh)
      throw new Error(`着色器编译失败：${log}`)
    }
    return sh
  }
  const vs = compile(gl.VERTEX_SHADER, VERT)
  const fs = compile(gl.FRAGMENT_SHADER, FRAG)
  const p = gl.createProgram()!
  gl.attachShader(p, vs)
  gl.attachShader(p, fs)
  gl.linkProgram(p)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(`着色器链接失败：${gl.getProgramInfoLog(p)}`)
  }
  return p
}
