import { useEffect, useRef } from 'react'
import { gsap } from '../../lib/motion'
import styles from './RevealBlob.module.css'

interface Props {
  /** the image revealed under the cursor */
  src: string
  /** its intrinsic ratio (width / height): placed like the hero, full height, centred */
  ratio: number
  /** starts listening and drawing only when true (from the start of the Home intro); the image loads before */
  active: boolean
}

/*
 * Liquid blob reveal (adapted from prisoner849's "Helmet / Reveal" pen, after landonorris.com).
 * A mask lives in a texture that is fed back into itself every frame: the previous value fades
 * (dt / DURATION, at most 0.1) and a soft disc at the cursor adds 0.1. The image shows where the
 * mask is above 0.01 — that hard threshold over a soft, decaying field is what makes the blob.
 * Plain WebGL2 (no three.js): two ping-pong textures + one composite pass.
 * Punk: the stamp is not a disc but a spiked star (SPIKES points, slowly turning), so the blob and
 * its trail come out jagged, like the studs Marlon likes.
 */
const DURATION = 2.5 // s for a full mask to fade
const RADIUS = 0.31 // of the −1..1 screen height (aspect corrected); the pen used 0.375; 0.28 was a touch small
const RIM = 3 // orange rim, CSS px
const MASK_SCALE = 0.5 // mask resolution vs the canvas (linear filtering hides it)
const IDLE_AFTER = DURATION + 0.5 // s with no pointer on the hero before the loop sleeps
const SPIKES = 9 // points of the star stamp
const SPIN = 0.6 // rad/s the star turns (the trail gets jagged as it moves)

/** The revealed photo, fetched once and early (low priority, so it never slows the hero). */
const pics = new Map<string, Promise<HTMLImageElement>>()
function preloadReveal(src: string) {
  let p = pics.get(src)
  if (!p) {
    const pic = new Image()
    pic.decoding = 'async'
    pic.fetchPriority = 'low'
    pic.src = src
    p = pic.decode().then(() => pic)
    p.catch(() => pics.delete(src))
    pics.set(src, p)
  }
  return p
}

const VERT = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`

const MASK = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D prev; uniform float decay, aspect, radius, on, spin; uniform vec2 pointer;
const float SPIKES = float(${SPIKES}), TAU = 6.2831853;
void main(){
  float r = clamp(texture(prev, vUv).r - decay, 0., 1.);
  vec2 uv = (vUv - .5) * 2. * vec2(aspect, 1.);
  vec2 v = uv - pointer * vec2(aspect, 1.);
  // star: the reach swings between .62 (valleys) and 1.25 (tips) of the radius, tips sharpened by the power
  float tri = 1. - abs(fract((atan(v.y, v.x) + spin) * SPIKES / TAU) * 2. - 1.);
  float reach = radius * (.62 + .63 * pow(tri, 2.6));
  float f = on * (1. - smoothstep(.1, 1., length(v) / reach));
  o = vec4(clamp(r + f * .1, 0., 1.), 0., 0., 1.);
}`

const COMPOSITE = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D mask, img; uniform float aspect, imgRatio, rim; uniform vec2 px;
const vec3 BLOOD = vec3(1., .302, .102);                               // --blood #FF4D1A
void main(){
  float m = texture(mask, vUv).r;
  float k = smoothstep(.01, .02, m);                                    // the blob edge (pen: discard below .01)
  // slope of the field per canvas px, by central differences over 2 px (fwidth steps at the mask's texels)
  float gx = texture(mask, vUv + vec2(px.x * 2., 0.)).r - texture(mask, vUv - vec2(px.x * 2., 0.)).r;
  float gy = texture(mask, vUv + vec2(0., px.y * 2.)).r - texture(mask, vUv - vec2(0., px.y * 2.)).r;
  float d = (m - .015) / max(length(vec2(gx, gy)) * .25, 1e-5);         // canvas px inside the edge
  float edge = (1. - smoothstep(rim - 1., rim + .5, d))                 // orange rim, constant width
             * (1. - smoothstep(.035, .06, m));                         // only near the contour (8-bit masks step)
  vec2 iuv = vec2((vUv.x - .5) * aspect / imgRatio + .5, 1. - vUv.y); // full height, centred, like the hero
  float inside = step(0., iuv.x) * step(iuv.x, 1.);
  float fade = smoothstep(0., .22, iuv.x) * (1. - smoothstep(.78, 1., iuv.x)); // the hero's side mask
  vec3 c = mix(texture(img, clamp(iuv, 0., 1.)).rgb, BLOOD, edge);
  float a = k * inside * fade;
  o = vec4(c * a, a); // premultiplied
}`

function program(gl: WebGL2RenderingContext, frag: string) {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  const p = gl.createProgram()!
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT))
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, frag))
  gl.bindAttribLocation(p, 0, 'p')
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link')
  const u = (name: string) => gl.getUniformLocation(p, name)
  return { p, u }
}

function texture(gl: WebGL2RenderingContext, w: number, h: number, float: boolean) {
  const t = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, t)
  if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return t
}

export function RevealBlob({ src, ratio, active }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  // fetch the photo as soon as the component exists, not when the blob turns on
  useEffect(() => { preloadReveal(src).catch(() => {}) }, [src])

  useEffect(() => {
    const cv = canvas.current
    if (!active || !cv) return
    const gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true })
    if (!gl) return // no WebGL2: the hero simply stays as it is

    let maskProg: ReturnType<typeof program>, compProg: ReturnType<typeof program>
    try {
      maskProg = program(gl, MASK)
      compProg = program(gl, COMPOSITE)
    } catch {
      return
    }
    // half-float mask where the GPU can render to it: smooth edge, exact fade. Else 8-bit.
    const float = !!gl.getExtension('EXT_color_buffer_float')
    const quad = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    // ping-pong mask
    let mw = 1, mh = 1
    let tex: WebGLTexture[] = []
    let fbo: WebGLFramebuffer[] = []
    let cur = 0
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5)
      const { width, height } = cv.getBoundingClientRect()
      cv.width = Math.max(1, Math.round(width * dpr))
      cv.height = Math.max(1, Math.round(height * dpr))
      mw = Math.max(1, Math.round(cv.width * MASK_SCALE))
      mh = Math.max(1, Math.round(cv.height * MASK_SCALE))
      tex.forEach((t) => gl.deleteTexture(t))
      fbo.forEach((f) => gl.deleteFramebuffer(f))
      tex = [texture(gl, mw, mh, float), texture(gl, mw, mh, float)]
      fbo = tex.map((t) => {
        const f = gl.createFramebuffer()!
        gl.bindFramebuffer(gl.FRAMEBUFFER, f)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
        gl.clearColor(0, 0, 0, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
        return f
      })
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      wake()
    }

    // the revealed image
    const img = gl.createTexture()!
    let imgReady = false
    let alive = true
    preloadReveal(src).then((pic) => {
      if (!alive) return
      gl.bindTexture(gl.TEXTURE_2D, img)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      imgReady = true
    }, () => { /* no photo: nothing is drawn */ })

    // pointer, in −1..1 of the canvas (far away when off the hero)
    const pointer = { x: 10, y: 10 }
    let onHero = false
    let lastSeen = 0
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const r = cv.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width) * 2 - 1
      const y = -(((e.clientY - r.top) / r.height) * 2 - 1)
      onHero = Math.abs(x) <= 1 && Math.abs(y) <= 1
      pointer.x = onHero ? x : 10
      pointer.y = onHero ? y : 10
      if (onHero) { lastSeen = performance.now(); wake() }
    }
    const leave = () => { onHero = false; pointer.x = pointer.y = 10 }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)

    let running = false
    let spin = 0
    let visible = true
    const frame = (_t: number, dtMs: number) => {
      const dt = Math.min(dtMs / 1000, 0.1)
      // mask: prev → next
      const next = 1 - cur
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[next])
      gl.viewport(0, 0, mw, mh)
      gl.useProgram(maskProg.p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex[cur])
      gl.uniform1i(maskProg.u('prev'), 0)
      // 8-bit mask: never fade by less than one step, or high refresh rates would never clear it
      gl.uniform1f(maskProg.u('decay'), Math.min(Math.max(dt / DURATION, float ? 0 : 1.5 / 255), 0.1))
      gl.uniform1f(maskProg.u('aspect'), cv.width / cv.height)
      gl.uniform1f(maskProg.u('radius'), RADIUS)
      gl.uniform1f(maskProg.u('on'), onHero ? 1 : 0)
      spin += dt * SPIN
      gl.uniform1f(maskProg.u('spin'), spin % 6.2831853)
      gl.uniform2f(maskProg.u('pointer'), pointer.x, pointer.y)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      cur = next
      // composite
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, cv.width, cv.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (imgReady) {
        gl.useProgram(compProg.p)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, tex[cur])
        gl.uniform1i(compProg.u('mask'), 0)
        gl.activeTexture(gl.TEXTURE1)
        gl.bindTexture(gl.TEXTURE_2D, img)
        gl.uniform1i(compProg.u('img'), 1)
        gl.uniform1f(compProg.u('aspect'), cv.width / cv.height)
        gl.uniform1f(compProg.u('imgRatio'), ratio)
        gl.uniform2f(compProg.u('px'), 1 / cv.width, 1 / cv.height)
        gl.uniform1f(compProg.u('rim'), RIM * (cv.width / Math.max(1, cv.clientWidth)))
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      // sleep once the pointer has been away long enough for the mask to be empty
      if (!onHero && performance.now() - lastSeen > IDLE_AFTER * 1000) sleep()
    }
    function wake() {
      if (running || !visible) return
      running = true
      gsap.ticker.add(frame)
    }
    function sleep() {
      if (!running) return
      running = false
      gsap.ticker.remove(frame)
    }

    // only while the hero is on screen
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) wake()
      else sleep()
    })
    io.observe(cv)
    const ro = new ResizeObserver(resize)
    ro.observe(cv)
    resize()

    return () => {
      sleep()
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      alive = false
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [src, ratio, active])

  return <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
}
