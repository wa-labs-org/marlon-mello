import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { site } from '../../content/site'
import styles from './Portal.module.css'

const { eyebrow, line } = site.portal

/** The page flips to ink here; the O is gone by then. */
const FLIP = 0.69
const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
const steer = gsap.parseEase('power2.inOut')
const toInk = gsap.utils.interpolate('#EFE9E1', '#0E0E0E') // --paper → --ink

type Depth = 'deep' | 'mid' | 'near'
/** How far each depth rises over the scene (vh) */
const RISE: Record<Depth, number> = { deep: 85, mid: 130, near: 190 }
/* fragments: positions copied from the reference */
const SHARDS: { depth: Depth; left: string; top: string; glyph: 'M' | '&' | 'crown' }[] = [
  { depth: 'deep', left: '12%', top: '70%', glyph: 'M' },
  { depth: 'mid', left: '64%', top: '85%', glyph: 'crown' },
  { depth: 'near', left: '30%', top: '110%', glyph: 'M' },
  { depth: 'deep', left: '80%', top: '120%', glyph: 'crown' },
  { depth: 'mid', left: '8%', top: '135%', glyph: '&' },
]

/**
 * Portal — reference: overview/index.html #portal, page.js "portal".
 * A scroll-driven passage from Timeline to Bio: the camera dives into the stroke of a giant O
 * (font-size, not scale, so the vector stays sharp) and the paper turns to ink.
 */
export function Portal() {
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const oWrap = useRef<HTMLDivElement>(null)
  const oGlyph = useRef<HTMLSpanElement>(null)
  const eyebrowEl = useRef<HTMLDivElement>(null)
  const lineEl = useRef<HTMLParagraphElement>(null)
  const shards = useRef<(HTMLSpanElement | null)[]>([])

  useLayoutEffect(() => {
    const el = root.current
    const st = stage.current, ow = oWrap.current, og = oGlyph.current, eb = eyebrowEl.current, ln = lineEl.current
    if (!el || !st || !ow || !og || !eb || !ln || prefersReducedMotion()) return // CSS: already ink, line visible

    const shardEls = shards.current.slice()
    const prox = { p: 0 }
    const render = () => {
      const p = prox.p
      const travel = clamp01((p - 0.15) / 0.597)
      if (p < FLIP + 0.03) {
        og.style.fontSize = `${(64 * Math.pow(46, travel)).toFixed(2)}vmin`
        // Anton's O has a narrow counter: steer into the stroke, not the hole
        ow.style.transform = `translate3d(${(30 * steer(clamp01((travel - 0.1) / 0.7))).toFixed(2)}%,0,0)`
      }
      ow.style.opacity = p >= FLIP ? '0' : '1'
      eb.style.opacity = String(0.55 * (1 - clamp01((p - 0.42) / 0.16)))
      st.style.backgroundColor = toInk(clamp01((p - 0.613) / 0.077))

      const lk = clamp01((p - 0.66) / 0.1)
      ln.style.opacity = String(lk)
      ln.style.transform = `translate(-50%,-50%) translateY(${((1 - lk) * 22).toFixed(2)}px)`

      const ip = clamp01((p - 0.4) / 0.6)
      shardEls.forEach((sh, i) => {
        if (!sh) return
        const drift = (i % 2 ? 1 : -1) * ip * 7
        sh.style.transform = `translate3d(${drift.toFixed(2)}vw,${(-ip * RISE[SHARDS[i].depth]).toFixed(2)}vh,0)`
      })
    }

    const ctx = gsap.context(() => {
      gsap.to(prox, {
        p: 1,
        ease: 'none',
        onUpdate: render,
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
      })
    }, el)
    render()

    return () => {
      ctx.revert()
      for (const node of [st, ow, og, eb, ln]) node.removeAttribute('style')
      // shards keep their React left/top: clear only what the scene wrote
      shardEls.forEach((sh) => sh?.style.removeProperty('transform'))
    }
  }, [])

  return (
    <section ref={root} id="portal" className={styles.portal} aria-hidden="true">
      <div ref={stage} className={styles.stage}>
        <div ref={eyebrowEl} className={styles.eyebrow}>{eyebrow}</div>
        <div ref={oWrap} className={styles.oWrap}>
          <span ref={oGlyph} className={styles.o}>O</span>
        </div>
        <p ref={lineEl} className={styles.line}>{line}</p>
        <div className={styles.shards}>
          {SHARDS.map((s, i) => (
            <span
              key={i}
              ref={(n) => { shards.current[i] = n }}
              className={`${styles.shard} ${styles[s.depth]}`}
              style={{ left: s.left, top: s.top }}
            >
              {s.glyph === 'crown' ? <img src="/brand/crown-light.svg" alt="" width={1040} height={740} loading="lazy" /> : s.glyph}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
