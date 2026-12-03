import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { useStage } from '../../hooks/useStage'
import styles from './DiagonalLine.module.css'

/** Fixed hairline from (w/2 − h/2, h) to (w/2 + h/2, 0), drawn by stroke-dashoffset.
 *  Home calls useStage().line.draw(). Fades to .16 past Home. Hidden below 1024px. */
export function DiagonalLine() {
  const { registerLine, pastHome } = useStage()
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRef = useRef<SVGPathElement>(null)

  useLayoutEffect(() => {
    const svg = svgRef.current
    const path = pathRef.current
    if (!svg || !path) return
    const reduce = prefersReducedMotion()
    // progress survives resizes: the dash is recomputed from it, not from a stale length
    const state = { p: reduce ? 1 : 0, len: 0 }
    let tween: gsap.core.Tween | null = null

    const apply = () => { path.style.strokeDashoffset = String(state.len * (1 - state.p)) }
    const layout = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      const x1 = w / 2 - h / 2
      const x2 = w / 2 + h / 2
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
      path.setAttribute('d', `M${x1} ${h} L${x2} 0`)
      state.len = Math.hypot(x2 - x1, h)
      path.style.strokeDasharray = String(state.len)
      apply()
    }
    layout()
    window.addEventListener('resize', layout)

    registerLine({
      draw: () => {
        tween?.kill()
        if (reduce) {
          state.p = 1
          apply()
          return null
        }
        tween = gsap.to(state, { p: 1, duration: 2, ease: 'expo.inOut', onUpdate: apply })
        return tween
      },
    })

    return () => {
      window.removeEventListener('resize', layout)
      tween?.kill()
      registerLine(null)
    }
  }, [registerLine])

  return (
    <div className={`${styles.line} ${pastHome ? styles.faint : ''}`} aria-hidden="true">
      <svg ref={svgRef} preserveAspectRatio="none">
        <path ref={pathRef} d="" />
      </svg>
    </div>
  )
}
