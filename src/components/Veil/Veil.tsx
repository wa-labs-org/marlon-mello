import { useLayoutEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { useSmoothScroll } from '../../hooks/useSmoothScroll'
import { useStage } from '../../hooks/useStage'
import { site } from '../../content/site'
import styles from './Veil.module.css'

/** Opening curtain. Lifts -100% in 0.9s power3.inOut after 0.25s; Home intro starts 0.3s before it clears;
 *  scroll unlocks at 1.6s on the timeline. Not rendered with reduced motion. */
export function Veil() {
  const [show] = useState(() => !prefersReducedMotion())
  const ref = useRef<HTMLDivElement>(null)
  const { lock, unlock } = useSmoothScroll()
  const { playIntro } = useStage()

  useLayoutEffect(() => {
    if (!show || !ref.current) return
    const veil = ref.current
    let locked = true
    const release = () => {
      if (!locked) return
      locked = false
      unlock()
    }
    lock()
    window.scrollTo(0, 0)

    const ctx = gsap.context(() => {
      gsap
        .timeline({ delay: 0.25 })
        .to(veil, { y: 0, yPercent: -100, duration: 0.9, ease: 'power3.inOut' })
        .set(veil, { display: 'none' })
        .add(playIntro, '-=0.3')
        .add(release, 1.6)
    })
    return () => {
      ctx.revert()
      release()
    }
  }, [show, lock, unlock, playIntro])

  if (!show) return null
  return (
    <div ref={ref} className={styles.veil} aria-hidden="true">
      <img className={styles.crown} src="/brand/crown-light.svg" alt="" width={64} height={46} />
      <div className={styles.line}>{site.tagline}</div>
      <img className={styles.logo} src="/brand/wordmark-line-light.svg" alt="" width={260} height={65} />
    </div>
  )
}
