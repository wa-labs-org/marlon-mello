import { useEffect, useRef, useState } from 'react'
import { gsap, isCoarsePointer, prefersReducedMotion, CURSOR_LINK_SELECTOR } from '../../lib/motion'
import styles from './Cursor.module.css'

/** n-point star in a 100×100 box, tips at `outer`, valleys at `inner` (first tip straight up). */
function star(n: number, outer: number, inner: number) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? inner : outer
    const a = (i * Math.PI) / n - Math.PI / 2
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`)
  }
  return pts.join(' ')
}
const STUD = star(8, 50, 20) // the dot: a punk stud
const COLLAR = star(14, 49, 36) // over links: a spiked collar

/**
 * Orange spiked stud (14px), lerp 0.22 per tick, slowly turning. Over links, buttons and
 * [data-cursor="link"] it opens into a spiked collar (44px).
 * Replaces the system cursor: `html.has-cursor` (global.css) hides it, set on the first mouse move so
 * the native one stays until ours is actually tracking. The dot hides when the mouse leaves the window.
 */
export function Cursor() {
  const [enabled] = useState(() => !prefersReducedMotion() && !isCoarsePointer())
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!enabled || !el) return
    let cx = window.innerWidth / 2
    let cy = window.innerHeight / 2
    let tx = cx
    let ty = cy
    const root = document.documentElement
    let seen = false
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      tx = e.clientX; ty = e.clientY
      if (!seen) {
        seen = true
        cx = tx; cy = ty // start under the mouse, not flying in from the centre
        root.classList.add('has-cursor')
      }
      el.classList.remove(styles.isOut)
    }
    const onLeave = () => el.classList.add(styles.isOut)
    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null
      el.classList.toggle(styles.isLink, !!t?.closest?.(CURSOR_LINK_SELECTOR))
    }
    const tick = () => {
      cx += (tx - cx) * 0.22
      cy += (ty - cy) * 0.22
      el.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`
    }
    window.addEventListener('pointermove', onMove)
    document.documentElement.addEventListener('pointerleave', onLeave)
    document.addEventListener('pointerover', onOver)
    gsap.ticker.add(tick)
    return () => {
      window.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
      root.classList.remove('has-cursor')
      document.removeEventListener('pointerover', onOver)
      gsap.ticker.remove(tick)
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <div ref={ref} className={`${styles.cursor} ${styles.isOut}`} aria-hidden="true">
      <svg className={styles.stud} viewBox="0 0 100 100"><polygon points={STUD} /></svg>
      <svg className={styles.collar} viewBox="0 0 100 100"><polygon className={styles.edge} points={COLLAR} /><polygon points={COLLAR} /></svg>
    </div>
  )
}
