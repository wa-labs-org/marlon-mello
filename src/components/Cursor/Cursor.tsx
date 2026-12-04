import { useEffect, useRef, useState } from 'react'
import { gsap, isCoarsePointer, prefersReducedMotion, CURSOR_LINK_SELECTOR } from '../../lib/motion'
import styles from './Cursor.module.css'

/**
 * Orange 8px dot, lerp 0.22 per tick. Ring (42px) over links, buttons and [data-cursor="link"].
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
  return <div ref={ref} className={`${styles.cursor} ${styles.isOut}`} aria-hidden="true" />
}
