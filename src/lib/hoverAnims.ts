import { gsap } from './motion'

/** Hover animations on a row's label (reference: page.js Timeline "anims"), alternating by row. */
export type HoverAnim = 'case' | 'blade' | 'arrows'
export const HOVER_ANIMS: HoverAnim[] = ['case', 'blade', 'arrows']

export const hoverAnimFor = (i: number): HoverAnim => HOVER_ANIMS[i % HOVER_ANIMS.length]

const ANIM: Record<HoverAnim, (el: HTMLElement) => void> = {
  // letter-spacing .2em → 0
  case: (el) =>
    gsap.fromTo(el, { letterSpacing: '0.2em', opacity: 0.4 }, { letterSpacing: '0em', opacity: 1, duration: 0.6, ease: 'expo.out', overwrite: 'auto' }),
  // blade: skewY −6° + yPercent 18 → 0 (y: 0 alongside yPercent — CLAUDE.md pitfalls)
  blade: (el) =>
    gsap.fromTo(el, { skewY: -6, y: 0, yPercent: 18, opacity: 0.3 }, { skewY: 0, y: 0, yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out', overwrite: 'auto' }),
  // arrows: x −16 → 0, back.out
  arrows: (el) =>
    gsap.fromTo(el, { x: -16, opacity: 0.3 }, { x: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.6)', overwrite: 'auto' }),
}

/** Plays `anim` on the row's `[data-demo]` element. No-op with reduced motion. */
export function playHoverAnim(row: HTMLElement, anim: HoverAnim) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const demo = row.querySelector<HTMLElement>('[data-demo]')
  if (demo) ANIM[anim](demo)
}
