import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { loadPressureFont } from '../../lib/pressureFont'
import styles from './PressureTitle.module.css'

export interface PressureRow {
  text: string
  /** Outline only (1.5px paper stroke), indented like the reference's .row.thin */
  outline?: boolean
}

interface Props {
  rows: PressureRow[]
  /** Accessible name (the glyph spans are hidden from screen readers) */
  label: string
  as?: 'h1' | 'h2' | 'h3'
  className?: string
  /** Rows start hidden below their mask (translateY 115%) for the section to rise them.
      Targets: `[data-pressure-row]`. Reduced motion shows them in place. */
  rise?: boolean
}

/* rest: heavy and condensed, next to Anton */
const REST = "'wght' 900, 'wdth' 40, 'slnt' 0, 'opsz' 144"

/** React Bits' attribute curve: max at d = 0, floor at min. */
const attr = (d: number, max: number, min: number, maxV: number) =>
  Math.min(maxV, Math.max(min, maxV - Math.abs((maxV * d) / max) + min))

/**
 * Text Pressure (React Bits) on Roboto Flex — reference: page.js "TextPressure".
 * The pointer is eased 1/15 per frame; each glyph's distance to it, over max(half the title's
 * width, 420), maps to wdth 45→100, wght 600→1000, slnt 0→−10. Works with touchmove.
 * Sits at rest until the pointer first moves, and always with reduced motion.
 */
export function PressureTitle({ rows, label, as: Tag = 'h2', className, rise = false }: Props) {
  const root = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    loadPressureFont() // shared, once per page
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const chars = Array.from(el.querySelectorAll<HTMLElement>('[data-ch]'))
    const mouse = { x: innerWidth / 2, y: innerHeight / 2 }
    const cursor = { ...mouse }
    let active = false

    const point = (x: number, y: number) => {
      mouse.x = x
      mouse.y = y
      active = true
    }
    const onPointer = (e: PointerEvent) => point(e.clientX, e.clientY)
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0]
      if (t) point(t.clientX, t.clientY)
    }

    const tick = () => {
      if (!active) return
      cursor.x += (mouse.x - cursor.x) / 15
      cursor.y += (mouse.y - cursor.y) / 15
      const box = el.getBoundingClientRect()
      if (box.bottom < -100 || box.top > innerHeight + 100 || box.right < -100 || box.left > innerWidth + 100) return
      const maxDist = Math.max(box.width / 2, 420)
      for (const ch of chars) {
        const r = ch.getBoundingClientRect()
        const d = Math.hypot(cursor.x - (r.left + r.width / 2), cursor.y - (r.top + r.height / 2))
        const wdth = Math.floor(attr(d, maxDist, 45, 100))
        const wght = Math.floor(attr(d, maxDist, 600, 1000))
        const slnt = -(attr(d, maxDist, 0, 1) * 10).toFixed(2)
        ch.style.fontVariationSettings = `'wght' ${wght}, 'wdth' ${wdth}, 'slnt' ${slnt}, 'opsz' 144`
      }
    }

    addEventListener('pointermove', onPointer, { passive: true })
    addEventListener('touchmove', onTouch, { passive: true })
    gsap.ticker.add(tick)
    return () => {
      removeEventListener('pointermove', onPointer)
      removeEventListener('touchmove', onTouch)
      gsap.ticker.remove(tick)
      chars.forEach((ch) => (ch.style.fontVariationSettings = REST))
    }
  }, [rows])

  return (
    <Tag ref={root} className={`${styles.title} ${rise ? styles.rise : ''} ${className ?? ''}`} aria-label={label}>
      {rows.map((row, i) => (
        <span key={i} className={`${styles.row} ${row.outline ? styles.outline : ''}`} aria-hidden="true">
          <span className={styles.rowInner} data-pressure-row="">
            {Array.from(row.text).map((c, k) => (
              <span key={k} className={styles.ch} data-ch="">
                {c}
              </span>
            ))}
          </span>
        </span>
      ))}
    </Tag>
  )
}
