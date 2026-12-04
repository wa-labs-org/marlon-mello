import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion, textDashScale } from '../../lib/motion'
import styles from './StrokeWord.module.css'

interface Props {
  text: string
  /** Hidden while false; each time it turns true (and each time the text changes) the outline redraws. */
  visible: boolean
  className?: string
}

/**
 * A giant word in outline only, drawn letter by letter (after React Bits' Stroke Text: SVG <text>,
 * one <tspan> per letter, strokeDashoffset from a dash longer than the outline to 0, staggered).
 * No fill. Decorative: aria-hidden. Size comes from CSS (font-size on the <svg>); the viewBox follows
 * the element's pixel size, so the font-size is in px.
 */
export function StrokeWord({ text, visible, className }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const label = useRef<SVGTextElement>(null)

  // viewBox = the element's own size, so CSS font sizes read as pixels
  useLayoutEffect(() => {
    const el = svg.current
    if (!el) return
    const fit = () => {
      const { width, height } = el.getBoundingClientRect()
      el.setAttribute('viewBox', `0 0 ${width} ${height}`)
      label.current?.setAttribute('x', String(width / 2))
      label.current?.setAttribute('y', String(height / 2))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // draw: every letter's outline runs from a dash longer than itself to 0
  useLayoutEffect(() => {
    const el = svg.current
    const t = label.current
    if (!el || !t) return
    if (!visible) {
      gsap.set(el, { autoAlpha: 0 })
      return
    }
    const chars = t.querySelectorAll<SVGTSpanElement>('tspan')
    const size = parseFloat(getComputedStyle(t).fontSize) || 200
    const dash = Math.max(size * 7, 200) * textDashScale()
    const ctx = gsap.context(() => {
      gsap.set(el, { autoAlpha: 1 })
      if (prefersReducedMotion()) {
        gsap.set(chars, { strokeDasharray: 'none', strokeDashoffset: 0 })
        return
      }
      gsap.fromTo(
        chars,
        { strokeDasharray: dash, strokeDashoffset: dash },
        { strokeDashoffset: 0, duration: 1.6, ease: 'power2.out', stagger: 0.05 },
      )
    })
    return () => ctx.revert()
  }, [text, visible])

  return (
    <svg ref={svg} className={`${styles.svg} ${className ?? ''}`} aria-hidden="true">
      <text ref={label} className={styles.text} textAnchor="middle" dominantBaseline="central">
        {Array.from(text).map((c, i) => (
          <tspan key={`${text}-${i}`}>{c}</tspan>
        ))}
      </text>
    </svg>
  )
}
