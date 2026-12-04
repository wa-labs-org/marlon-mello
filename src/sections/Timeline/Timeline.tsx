import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../../lib/motion'
import { PressureTitle, type PressureRow } from '../../components/PressureTitle/PressureTitle'
import { site, timelineEntries } from '../../content/site'
import styles from './Timeline.module.css'

const { kicker, title, sampleNote } = site.timeline
const TITLE_ROWS: PressureRow[] = [{ text: title }]
const ENTRIES = timelineEntries
const HAS_TODO = ENTRIES.some((e) => e.todo)
const pad2 = (n: number) => String(n).padStart(2, '0')
/** Rail position of item i (0–100%) */
const railPos = (i: number) => (ENTRIES.length > 1 ? (i / (ENTRIES.length - 1)) * 100 : 0)

/* hover animations on the kind label, alternating by row */
type Anim = 'case' | 'blade' | 'arrows'
const ANIMS: Anim[] = ['case', 'blade', 'arrows']
const playAnim: Record<Anim, (el: HTMLElement) => void> = {
  case: (el) =>
    gsap.fromTo(el, { letterSpacing: '0.2em', opacity: 0.4 }, { letterSpacing: '0em', opacity: 1, duration: 0.6, ease: 'expo.out', overwrite: 'auto' }),
  blade: (el) =>
    gsap.fromTo(el, { skewY: -6, y: 0, yPercent: 18, opacity: 0.3 }, { skewY: 0, y: 0, yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out', overwrite: 'auto' }),
  arrows: (el) =>
    gsap.fromTo(el, { x: -16, opacity: 0.3 }, { x: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.6)', overwrite: 'auto' }),
}

/** 03 · Timeline — reference: overview/index.html #timeline, marlon.css "TIMELINE", page.js block 03. */
export function Timeline() {
  const root = useRef<HTMLElement>(null)
  const [cur, setCur] = useState(0)
  const entry = ENTRIES[cur]

  useLayoutEffect(() => {
    const el = root.current
    if (!el || ENTRIES.length === 0) return
    const q = gsap.utils.selector(el)
    const reduce = prefersReducedMotion()

    const ctx = gsap.context(() => {
      // the active row is the one crossing 55% of the screen (also with reduced motion: it is state, not motion)
      q(`.${styles.ev}`).forEach((row, i) =>
        ScrollTrigger.create({
          trigger: row,
          start: 'top 55%',
          end: 'bottom 55%',
          onToggle: (s) => { if (s.isActive) setCur(i) },
        }),
      )
      if (reduce) return // CSS holds the final state

      // title rises, the year follows, the rail fades in
      const rise = gsap.timeline({ paused: true })
      rise
        .fromTo(q('[data-pressure-row]'), { y: '115%' }, { y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12 })
        .fromTo(q(`.${styles.yearRise}`), { y: 0, yPercent: 115 }, { y: 0, yPercent: 0, duration: 1.1, ease: 'expo.out' }, 0.2)
        .to(q(`.${styles.hud}`), { opacity: 1, duration: 0.6 }, '-=0.5')
      ScrollTrigger.create({ trigger: el, start: 'top 70%', once: true, onEnter: () => { rise.play() } })

      // rows come in by batch
      ScrollTrigger.batch(q(`.${styles.ev}`), {
        start: 'top 92%',
        onEnter: (els) =>
          gsap.fromTo(els, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'expo.out', stagger: 0.08 }),
      })
    }, el)

    return () => ctx.revert()
  }, [])

  const onEnterRow = (e: PointerEvent<HTMLDivElement>, anim: Anim) => {
    if (prefersReducedMotion()) return
    const demo = e.currentTarget.querySelector<HTMLElement>('[data-demo]')
    if (demo) playAnim[anim](demo)
  }

  return (
    <section ref={root} id="timeline" className={styles.timeline} aria-label="Timeline">
      <div className={styles.tl}>
        <div className={styles.left}>
          <span className={styles.kicker}>{kicker}</span>
          <PressureTitle rows={TITLE_ROWS} label={title} rise />
          {entry && (
            <>
              <div className={styles.yearMask} aria-hidden="true">
                <span className={styles.yearRise}>
                  {/* key: a new year remounts the span and replays the stamp */}
                  <span key={entry.year} className={styles.year}>{entry.year}</span>
                </span>
              </div>
              <div className={styles.hud} aria-hidden="true">
                <div className={styles.rail}>
                  {ENTRIES.map((_, i) => (
                    <i key={i} style={{ left: `${railPos(i)}%` }} />
                  ))}
                  <span className={styles.tick} style={{ left: `${railPos(cur)}%` }} />
                </div>
                <div className={styles.read}>
                  <span className={styles.n}>{`${pad2(cur + 1)} / ${pad2(ENTRIES.length)}`}</span>
                  <span key={cur} className={styles.k}>{entry.kind}</span>
                </div>
              </div>
            </>
          )}
        </div>

        <div className={styles.right}>
          {HAS_TODO && <p className={styles.sample}>{sampleNote}</p>}
          <ol className={styles.rows}>
            {ENTRIES.map((e, i) => {
              const anim = ANIMS[i % ANIMS.length]
              return (
                <li key={`${e.year}-${e.title}`}>
                  <div
                    className={`${styles.ev} ${i === cur ? styles.cur : ''}`}
                    data-cursor="link" /* ring on hover, like the reference's .ev */
                    onPointerEnter={(ev) => onEnterRow(ev, anim)}
                  >
                    <span className={styles.idx}>{pad2(i + 1)}</span>
                    <div>
                      <h3>{e.title}</h3>
                      <p>{e.detail}</p>
                    </div>
                    <span className={styles.demo} data-demo="">
                      {e.kind}
                      {anim === 'arrows' && <span aria-hidden="true"> →</span>}
                    </span>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
