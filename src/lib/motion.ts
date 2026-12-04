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
