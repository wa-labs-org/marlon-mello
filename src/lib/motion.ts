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
