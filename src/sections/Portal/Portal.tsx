import { useEffect, useLayoutEffect, useRef } from 'react'
import { pageTop, registerStops } from '../../lib/scrollStops'
import { deferredContext, gsap, prefersReducedMotion, textDashScale } from '../../lib/motion'
import { site } from '../../content/site'
import crownSvg from '../../../public/brand/crown-ink.svg?raw'
import styles from './Portal.module.css'

const { eyebrow, line } = site.portal
/** the same words, stacked, for the giant outline behind the line */
const WORDS = line.split(' · ')

/* outline draw, scroll-driven: starts once the stage is ink, done just before Bio */
const DRAW_FROM = 0.68
const DRAW_TO = 0.97
const DRAW_OVERLAP = 6 // how many letters draw at once
const DASH = 7 // dash length in em: longer than any Anton outline

/** The crown's thickest ink (base band, left of the central blade), as a fraction of its box:
 *  computed from crown-ink.svg (inner radius ≈ 8.5% of the width), so the dive lands in solid ink. */
const DIVE = { x: 0.314, y: 0.805 }
/** The page flips to ink here; the crown is gone by then. */
const FLIP = 0.69
const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
const steer = gsap.parseEase('power2.inOut')
const toInk = gsap.utils.interpolate('#EFE9E1', '#0E0E0E') // --paper → --ink

type Depth = 'deep' | 'mid' | 'near'
/** How far each depth rises over the scene (vh) */
const RISE: Record<Depth, number> = { deep: 85, mid: 130, near: 190 }
/* fragments: the brand's crowns and Marlon's signature, rising at three depths (the reference had M and &).
   The signature only at mid/near depth, so its thin strokes stay legible. */
type Glyph = 'crown' | 'signature'
const SHARDS: { depth: Depth; left: string; top: string; glyph: Glyph }[] = [
  { depth: 'deep', left: '12%', top: '70%', glyph: 'crown' },
  { depth: 'mid', left: '64%', top: '85%', glyph: 'crown' },
  { depth: 'deep', left: '52%', top: '92%', glyph: 'crown' },
  { depth: 'near', left: '26%', top: '110%', glyph: 'signature' },
  { depth: 'deep', left: '80%', top: '120%', glyph: 'crown' },
  { depth: 'mid', left: '8%', top: '135%', glyph: 'crown' },
  { depth: 'mid', left: '46%', top: '142%', glyph: 'signature' },
  { depth: 'deep', left: '40%', top: '160%', glyph: 'crown' },
  { depth: 'near', left: '4%', top: '205%', glyph: 'crown' },
]

function ShardGlyph({ glyph }: { glyph: Glyph }) {
  return glyph === 'signature'
    ? <img className={styles.signature} src="/brand/signature-light.svg" alt="" width={1842} height={1216} loading="lazy" />
    : <img src="/brand/crown-light.svg" alt="" width={1040} height={740} loading="lazy" />
}

/**
 * Portal — reference: overview/index.html #portal, page.js "portal".
 * A scroll-driven passage from Timeline to Bio: the camera dives into the ink of the giant brand crown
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
  const outline = useRef<SVGSVGElement>(null)

  // no scene stops: the Portal scrolls normally (asked for), from the moment it starts to show until Bio
  // reaches the top; the stepper takes over again on either side
  useEffect(() => registerStops(() => {
    const el = root.current
    if (!el) return { stops: [] }
    const top = pageTop(el)
    return { stops: [], free: [[top - innerHeight, top + el.offsetHeight]] }
  }), [])

  // the outline fills the stage: viewBox = its pixel size, font fitted to the widest word and to the height
  useLayoutEffect(() => {
    const svg = outline.current
    if (!svg) return
    const rows = [...svg.querySelectorAll<SVGTextElement>('text')]
    const fit = () => {
      const { width: w, height: h } = svg.getBoundingClientRect()
      if (!w || !h) return
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
      rows.forEach((r) => r.setAttribute('font-size', '100'))
      const widest = Math.max(...rows.map((r) => r.getComputedTextLength()))
      const step = 0.94 // line step in em (Anton caps, no leading)
      const fs = Math.min((w * 0.9) / (widest / 100), (h * 0.86) / (rows.length * step))
      const top = h / 2 - ((rows.length - 1) * step * fs) / 2
      rows.forEach((r, i) => {
        r.setAttribute('font-size', fs.toFixed(1))
        r.setAttribute('x', String(w / 2))
        r.setAttribute('y', (top + i * step * fs).toFixed(1))
      })
      svg.style.setProperty('--dash', `${(fs * DASH * textDashScale()).toFixed(0)}px`)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(svg)
    document.fonts?.ready.then(fit)
    return () => ro.disconnect()
  }, [])

  useLayoutEffect(() => {
    const el = root.current
    const st = stage.current, ow = oWrap.current, og = oGlyph.current, eb = eyebrowEl.current, ln = lineEl.current
    if (!el || !st || !ow || !og || !eb || !ln || prefersReducedMotion()) return // CSS: already ink, line visible

    const shardEls = shards.current.slice()
    const chars = [...(outline.current?.querySelectorAll<SVGTSpanElement>('tspan') ?? [])]
    const n = chars.length
    const prox = { p: 0 }
    const render = () => {
      const p = prox.p
      const travel = clamp01((p - 0.15) / 0.597)
      if (p < FLIP + 0.03) {
        // width, not scale: the inline SVG stays sharp at any size
        og.style.width = `${(70 * Math.pow(46, travel)).toFixed(2)}vmin`
        // the crown is mostly air: steer from its centre into its thickest ink
        const k = steer(clamp01((travel - 0.1) / 0.7))
        const fx = 0.5 + (DIVE.x - 0.5) * k, fy = 0.5 + (DIVE.y - 0.5) * k
        og.style.transform = `translate3d(${(-fx * 100).toFixed(3)}%,${(-fy * 100).toFixed(3)}%,0)`
      }
      ow.style.opacity = p >= FLIP ? '0' : '1'
      eb.style.opacity = String(0.55 * (1 - clamp01((p - 0.42) / 0.16)))
      st.style.backgroundColor = toInk(clamp01((p - 0.613) / 0.077))

      const lk = clamp01((p - 0.66) / 0.1)
      ln.style.opacity = String(lk)
      ln.style.transform = `translate(-50%,-50%) translateY(${((1 - lk) * 22).toFixed(2)}px)`

      // outline: each letter draws in reading order as the page scrolls (and undraws going back)
      const q = clamp01((p - DRAW_FROM) / (DRAW_TO - DRAW_FROM))
      chars.forEach((c, i) => {
        const e = clamp01((q * (n - 1 + DRAW_OVERLAP) - i) / DRAW_OVERLAP)
        c.style.strokeDashoffset = `calc(var(--dash) * ${(1 - e).toFixed(4)})`
      })

      const ip = clamp01((p - 0.4) / 0.6)
      shardEls.forEach((sh, i) => {
        if (!sh) return
        const drift = (i % 2 ? 1 : -1) * ip * 7
        sh.style.transform = `translate3d(${drift.toFixed(2)}vw,${(-ip * RISE[SHARDS[i].depth]).toFixed(2)}vh,0)`
      })
    }

    const ctx = deferredContext(() => {
      gsap.to(prox, {
        p: 1,
        ease: 'none',
        onUpdate: render,
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
      })
      // EXIT · once the stage stops being sticky, the words lift and fade as Bio comes up
      gsap.fromTo(
        `.${styles.words}`,
        { y: 0, opacity: 1 },
        { y: -120, opacity: 0, ease: 'power2.in', immediateRender: false, scrollTrigger: { trigger: el, start: 'bottom bottom', end: 'bottom 30%', scrub: 0.5 } },
      )
    }, el)
    render()

    return () => {
      ctx.revert()
      for (const node of [st, ow, og, eb, ln]) node.removeAttribute('style')
      // shards keep their React left/top: clear only what the scene wrote
      shardEls.forEach((sh) => sh?.style.removeProperty('transform'))
      chars.forEach((c) => c.style.removeProperty('stroke-dashoffset'))
    }
  }, [])

  return (
    <section ref={root} id="portal" className={styles.portal} aria-hidden="true">
      <div ref={stage} className={styles.stage}>
        <div ref={eyebrowEl} className={styles.eyebrow}>{eyebrow}</div>
        <div ref={oWrap} className={styles.oWrap}>
          {/* the brand crown, inline so it stays vector while it grows (the file is trusted, from public/brand) */}
          <span ref={oGlyph} className={styles.o} dangerouslySetInnerHTML={{ __html: crownSvg }} />
        </div>
        <div className={styles.words}>
          <svg ref={outline} className={styles.outline}>
            {WORDS.map((w) => (
              <text key={w} textAnchor="middle" dominantBaseline="central">
                {Array.from(w).map((c, i) => <tspan key={i}>{c}</tspan>)}
              </text>
            ))}
          </svg>
          <p ref={lineEl} className={styles.line}>
            {WORDS.map((w, i) => (
              <span key={w}>
                {i > 0 && <i className={styles.dot}>·</i>}
                {w}
              </span>
            ))}
          </p>
        </div>
        <div className={styles.shards}>
          {SHARDS.map((s, i) => (
            <span
              key={i}
              ref={(n) => { shards.current[i] = n }}
              className={`${styles.shard} ${styles[s.depth]}`}
              style={{ left: s.left, top: s.top }}
            >
              <ShardGlyph glyph={s.glyph} />
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
