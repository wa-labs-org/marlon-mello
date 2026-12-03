import { useEffect, useRef, useState } from 'react'
import { gsap, isCoarsePointer, prefersReducedMotion, CURSOR_LINK_SELECTOR } from '../../lib/motion'
import styles from './Cursor.module.css'

/** Orange 8px dot, lerp 0.22 per tick. Ring (42px) over links, buttons and [data-cursor="link"]. */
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
    const onMove = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY }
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
    document.addEventListener('pointerover', onOver)
    gsap.ticker.add(tick)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerover', onOver)
      gsap.ticker.remove(tick)
    }
  }, [enabled])

  if (!enabled) return null
  return <div ref={ref} className={styles.cursor} aria-hidden="true" />
}
