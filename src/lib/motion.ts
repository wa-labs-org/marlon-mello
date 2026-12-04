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
 * Below-the-fold scenes are set up one per task instead of all inside React's commit: building
 * every ScrollTrigger at once was one ~500ms long task on a mid phone (Lighthouse TBT). Jobs run
 * in mount order (Highlights' pin first, so later triggers measure the page with its spacer), and
 * one refresh closes the queue so the triggers created before the pin re-measure.
 * The preloader covers the page meanwhile; with reduced motion the scenes bail out anyway.
 */
const queue: (() => void)[] = []
let pumping = false
const pump = () => {
  const job = queue.shift()
  job?.()
  if (queue.length) setTimeout(pump, 0)
  else {
    pumping = false
    if (job) refreshAfterLoad()
  }
}

/** gsap.context(), created in its own task. Returns the cleanup (safe before the job ran). */
export function deferredContext(fn: gsap.ContextFunc, scope?: Element): { revert: () => void } {
  let ctx: gsap.Context | null = null
  let dead = false
  const job = () => { if (!dead) ctx = gsap.context(fn, scope) }
  queue.push(job)
  if (!pumping) {
    pumping = true
    setTimeout(pump, 0)
  }
  return {
    revert: () => {
      dead = true
      const i = queue.indexOf(job)
      if (i >= 0) queue.splice(i, 1)
      ctx?.revert()
    },
  }
}
