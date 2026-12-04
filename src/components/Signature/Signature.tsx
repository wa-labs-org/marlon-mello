import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import styles from './Signature.module.css'

const SRC = '/brand/signature-light.svg'
let cache: Promise<string> | null = null
/** fetched once, on first use (≈117 kB): the file is ours, served from public/brand */
const load = () => (cache ??= fetch(SRC).then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.statusText)))))

interface Props {
  /** true: writes itself stroke by stroke; false: fades out and resets */
  draw: boolean
  className?: string
  /** seconds to write the whole signature */
  duration?: number
}

/**
 * Marlon's signature, written by hand: signature-light.svg is drawn as thousands of short <line>
 * segments in pen order, so revealing them in document order replays the gesture.
 * Inline (fetched) so each segment can be shown; decorative (aria-hidden).
 */
export function Signature({ draw, className, duration = 2.2 }: Props) {
  const box = useRef<HTMLSpanElement>(null)
  const [svg, setSvg] = useState<string | null>(null)

  // load on first draw
  useEffect(() => {
    if (!draw || svg) return
    let alive = true
    load().then((t) => { if (alive) setSvg(t) }).catch(() => {})
    return () => { alive = false }
  }, [draw, svg])

  useLayoutEffect(() => {
    const el = box.current
    if (!el || !svg) return
    const lines = [...el.querySelectorAll<SVGLineElement>('line')]
    const show = (n: number, from: number) => {
      for (let i = from; i < n; i++) lines[i].style.visibility = 'visible'
    }
    const hideAll = () => lines.forEach((l) => { l.style.visibility = 'hidden' })

    if (!draw) {
      const t = gsap.to(el, { autoAlpha: 0, duration: 0.4, onComplete: hideAll })
      return () => { t.kill() }
    }
    if (prefersReducedMotion()) {
      show(lines.length, 0)
      gsap.set(el, { autoAlpha: 1 })
      return
    }
    hideAll()
    gsap.set(el, { autoAlpha: 1 })
    const st = { n: 0 }
    let shown = 0
    const t = gsap.to(st, {
      n: lines.length,
      duration,
      ease: 'power1.inOut',
      onUpdate: () => {
        const n = Math.round(st.n)
        if (n > shown) { show(n, shown); shown = n }
      },
    })
    return () => { t.kill() }
  }, [svg, draw, duration])

  return (
    <span
      ref={box}
      className={`${styles.sig} ${className ?? ''}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  )
}
