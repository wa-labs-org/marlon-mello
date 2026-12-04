import { useId, useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { bladePoints, glyphShift } from '../Preloader/markup'
import { WORDMARK_WORDS } from '../Preloader/wordmarkLetters'
import styles from './BladeLogo.module.css'

/**
 * The wordmark with the loader's entrance: each letter rises through a slanted blade mask, in
 * reading order (same masks, drop, slant, easing and overlap as the Preloader). `shown` false plays
 * it backwards: the letters sink back into their blades, last one first.
 * Same letter data as wordmark-light.svg; the variants only place the two words differently.
 */
export type BladeVariant = 'stacked' | 'line' | 'marlon' | 'mello'

const LAYOUT: Record<BladeVariant, { viewBox: string; ratio: number; words: [word: number, tx: number, ty: number][] }> = {
  stacked: { viewBox: '-200 -1060 7028 6120', ratio: 7028 / 6120, words: [[0, 0, 0], [1, 330, 2880]] }, // wordmark-light.svg
  line: { viewBox: '-200 -1060 12971 3240', ratio: 12971 / 3240, words: [[0, 0, 0], [1, 7400, 0]] }, // wordmark-line-light.svg
  marlon: { viewBox: '38 -602 6552 2719', ratio: 6552 / 2719, words: [[0, 0, 0]] }, // marlon-light.svg
  mello: { viewBox: '38 -579 5173 2620', ratio: 5173 / 2620, words: [[1, 0, 0]] }, // mello-light.svg
}

const OVERLAP = 2.2 // letters moving at once (Preloader)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3) // Preloader
const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/** blade points are in the word's space: move them into the logo's */
const offsetPoints = (pts: string, tx: number, ty: number) =>
  tx || ty
    ? pts.split(' ').map((p) => { const [x, y] = p.split(',').map(Number); return `${(x + tx).toFixed(1)},${(y + ty).toFixed(1)}` }).join(' ')
    : pts

interface Props {
  variant: BladeVariant
  /** true: letters rise in; false: they sink back (reverse) */
  shown: boolean
  /** accessible name (the name is never typeset); omit for a decorative copy */
  label?: string
  className?: string
  /** a photo seen through the letters (Highlights' knockout logo), in viewBox units */
  photo?: { href: string; x: number; y: number; width: number; height: number }
  /** seconds for the whole word in (out is a little quicker) */
  duration?: number
  /** seconds before it starts (entrance only) */
  delay?: number
}

export function BladeLogo({ variant, shown, label, className, photo, duration = 1.5, delay = 0 }: Props) {
  const id = `bl-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const svg = useRef<SVGSVGElement>(null)
  const progress = useRef<number | null>(null)
  const layout = LAYOUT[variant]
  const letters = layout.words.flatMap(([w, tx, ty]) => WORDMARK_WORDS[w].letters.map((l) => ({ l, tx, ty })))
  const n = letters.length

  useLayoutEffect(() => {
    const el = svg.current
    if (!el) return
    const clips = [...el.querySelectorAll<SVGPolygonElement>('[data-blade]')]
    const glyphs = [...el.querySelectorAll<SVGPathElement>('[data-glyph]')]
    const draw = (p: number) => {
      letters.forEach(({ l, tx, ty }, i) => {
        const e = easeOut(clamp01((p * (n - 1 + OVERLAP) - i) / OVERLAP))
        clips[i]?.setAttribute('points', offsetPoints(bladePoints(l, e), tx, ty))
        glyphs[i]?.setAttribute('transform', `translate(${tx} ${ty}) ${glyphShift(l, e)}`)
      })
    }
    const target = shown ? 1 : 0
    if (progress.current === null || prefersReducedMotion()) {
      // first render (or no motion): start hidden, or already whole with reduced motion
      progress.current = prefersReducedMotion() ? target : 0
      draw(progress.current)
      if (prefersReducedMotion() || !shown) return
    }
    const st = { p: progress.current }
    const t = gsap.to(st, {
      p: target,
      duration: (shown ? duration : duration * 0.7) * Math.abs(target - st.p),
      delay: shown ? delay : 0,
      ease: 'none', // per-letter easing is in draw(), like the Preloader's progress
      onUpdate: () => { progress.current = st.p; draw(st.p) },
    })
    return () => { t.kill() }
    // letters/n follow variant
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, variant, duration, delay])

  return (
    <svg
      ref={svg}
      className={`${styles.logo} ${className ?? ''}`}
      viewBox={layout.viewBox}
      style={{ aspectRatio: String(layout.ratio) }}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <defs>
        {letters.map(({ l, tx, ty }, i) => (
          <clipPath key={`b${i}`} id={`${id}-b${i}`}>
            <polygon data-blade="" points={offsetPoints(bladePoints(l, 0), tx, ty)} />
          </clipPath>
        ))}
        {/* photo variant: the letter itself is a clip (transform on each <path>, never a <g> — CLAUDE.md) */}
        {photo &&
          letters.map(({ l, tx, ty }, i) => (
            <clipPath key={`l${i}`} id={`${id}-l${i}`}>
              <path data-glyph="" transform={`translate(${tx} ${ty}) ${glyphShift(l, 0)}`} d={l.d} />
            </clipPath>
          ))}
      </defs>
      {letters.map(({ l, tx, ty }, i) => (
        <g key={i} clipPath={`url(#${id}-b${i})`}>
          {photo ? (
            <image
              href={photo.href}
              x={photo.x}
              y={photo.y}
              width={photo.width}
              height={photo.height}
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#${id}-l${i})`}
            />
          ) : (
            <path data-glyph="" className={styles.glyph} transform={`translate(${tx} ${ty}) ${glyphShift(l, 0)}`} d={l.d} />
          )}
        </g>
      ))}
    </svg>
  )
}
