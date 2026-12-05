import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/motion'

interface Props {
  /** e.g. "1.93", "92", "43 BR", "1.93 m". Text with no leading number ("Blond") is shown as is. */
  value: string
  /**
   * Controlled start: counts each time it turns true and each time the value changes while true.
   * Left out, the count starts once the element scrolls into view.
   */
  play?: boolean
  className?: string
  /** seconds before the count starts (to stagger a row of numbers) */
  delay?: number
}

/** leading number, its decimals, and whatever follows it */
function parse(value: string) {
  const m = /^(\d+(?:\.(\d+))?)(.*)$/.exec(value)
  if (!m) return null
  return { to: parseFloat(m[1]), decimals: m[2]?.length ?? 0, rest: m[3] }
}

/**
 * Count-up (after React Bits' Count Up): the number runs from 0 to its value with a soft stop,
 * keeping its decimals and suffix. The final text is in the DOM from the start (no JS, reduced motion).
 */
export function CountUp({ value, play, className, delay = 0 }: Props) {
  const el = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    // write into React's own text node (replacing it would leave React updating a detached one)
    const text = el.current?.firstChild
    if (!(text instanceof Text)) return
    // always start from the current value: React has already written it, but a running count
    // (or text with no number, like "Blond") must not keep the previous one on screen
    text.nodeValue = value
    const n = parse(value)
    if (!n || prefersReducedMotion()) return
    const write = (v: number) => { text.nodeValue = v.toFixed(n.decimals) + n.rest }
    const state = { v: 0 }
    let tween: gsap.core.Tween | undefined
    const run = () => {
      tween?.kill()
      state.v = 0
      tween = gsap.to(state, { v: n.to, duration: 1.6, delay, ease: 'expo.out', onUpdate: () => write(state.v) })
    }

    if (play === undefined) {
      write(0)
      // well inside the screen (its top past 70% of the height): at the edge it ran before the
      // row had even faded in, so the count was over before anyone saw it
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        run()
      }, { rootMargin: '0px 0px -30% 0px' })
      io.observe(text.parentElement!)
      return () => { io.disconnect(); tween?.kill() }
    }
    if (!play) { write(0); return }
    run()
    return () => tween?.kill()
  }, [value, play, delay])

  return <span ref={el} className={className}>{value}</span>
}
