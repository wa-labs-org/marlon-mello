import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
// phones: the address bar showing/hiding must not re-measure every trigger mid-scroll (pin jumps)
ScrollTrigger.config({ ignoreMobileResize: true })

export { gsap, ScrollTrigger }

/** Read once per mount, like the reference (page.js). */
export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const isCoarsePointer = () => window.matchMedia('(pointer: coarse)').matches

/** Elements that turn the cursor into a ring. Clickable rows get data-cursor="link". */
export const CURSOR_LINK_SELECTOR = 'a, button, [data-cursor="link"]'

/**
 * WebKit (Safari, and every browser on iOS) measures stroke-dasharray / -dashoffset on SVG <text>
 * in device pixels, not user units: on a 3x iPhone a 300px dash covers 100px of outline, so a
 * "draw the letters" dash never closes and never fully hides. Multiply text dash lengths by this.
 */
export const textDashScale = () => {
  const ua = navigator.userAgent
  const webkit = /AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg|Android/.test(ua)
  return webkit ? window.devicePixelRatio || 1 : 1
}

/**
 * One full ScrollTrigger.refresh() costs ~100ms on a mid phone. ScrollTrigger already refreshes on
 * DOMContentLoaded and load, so later layout changes (scenes set up, fonts swapped) only need their
 * own refresh once the page has loaded, and calls in the same task share one.
 */
let refreshQueued = false
export function refreshAfterLoad() {
  if (document.readyState !== 'complete' || refreshQueued) return
  refreshQueued = true
  setTimeout(() => {
    refreshQueued = false
    ScrollTrigger.refresh()
  }, 0)
}

/*
 * Below-the-fold scenes are set up one step per task instead of all inside React's commit: building
 * every ScrollTrigger at once was one ~500ms long task on a mid phone (Lighthouse TBT). Steps run in
 * mount order (Highlights' pin first, so later triggers measure the page with its spacer). A pin
 * queues a full refresh by itself, which also re-measures the triggers made before it; only when no
 * full refresh happened while the queue ran does it close with one.
 * The preloader covers the page meanwhile; with reduced motion the scenes bail out anyway.
 */
const queue: (() => void)[] = []
let pumping = false
let refreshedSinceStart = false
let scenesDone = false
const readyWaiters: (() => void)[] = []

/** Resolves once every queued scene is built and measured (the page has its final height, pins included). */
export const whenScenesReady = () => new Promise<void>((resolve) => (scenesDone ? resolve() : readyWaiters.push(resolve)))
ScrollTrigger.addEventListener('refresh', () => { refreshedSinceStart = true })
const pump = () => {
  queue.shift()?.()
  if (queue.length) setTimeout(pump, 0)
  else {
    pumping = false
    // after the next frame: a pin's queued refresh runs on requestAnimationFrame
    requestAnimationFrame(() => setTimeout(() => {
      if (pumping) return
      if (!refreshedSinceStart) refreshAfterLoad()
      // after that refresh (it runs in a task of its own)
      setTimeout(() => {
        if (pumping) return
        scenesDone = true
        readyWaiters.splice(0).forEach((resolve) => resolve())
      }, 0)
    }, 0))
  }
}

/**
 * gsap.context() built in later tasks: the first step creates it, each further step is added to it
 * in a task of its own (keep each step under ~50ms on a mid phone). Share values between steps through
 * variables of the effect. Returns the cleanup (safe at any point of the queue).
 */
export function deferredContext(steps: gsap.ContextFunc | gsap.ContextFunc[], scope?: Element): { revert: () => void } {
  let ctx: gsap.Context | null = null
  let dead = false
  const jobs = (Array.isArray(steps) ? steps : [steps]).map((step) => () => {
    if (dead) return
    if (ctx) ctx.add(step)
    else ctx = gsap.context(step, scope)
  })
  queue.push(...jobs)
  if (!pumping) {
    pumping = true
    scenesDone = false
    refreshedSinceStart = false
    setTimeout(pump, 0)
  }
  return {
    revert: () => {
      dead = true
      for (const job of jobs) {
        const i = queue.indexOf(job)
        if (i >= 0) queue.splice(i, 1)
      }
      ctx?.revert()
    },
  }
}
