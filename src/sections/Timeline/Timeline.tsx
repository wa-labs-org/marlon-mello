import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { layoutTop, pageTop, registerStops } from '../../lib/scrollStops'
import { deferredContext, gsap, ScrollTrigger, prefersReducedMotion } from '../../lib/motion'
import { PressureTitle, type PressureRow } from '../../components/PressureTitle/PressureTitle'
import { site, timelineEntries } from '../../content/site'
import { hoverAnimFor, playHoverAnim } from '../../lib/hoverAnims'
import styles from './Timeline.module.css'

const { kicker, title, sampleNote } = site.timeline
const TITLE_ROWS: PressureRow[] = [{ text: title }]
const ENTRIES = timelineEntries
const HAS_TODO = ENTRIES.some((e) => e.todo)
const pad2 = (n: number) => String(n).padStart(2, '0')
/** Rail position of item i (0–100%) */
const railPos = (i: number) => (ENTRIES.length > 1 ? (i / (ENTRIES.length - 1)) * 100 : 0)

/** 03 · Timeline — reference: overview/index.html #timeline, marlon.css "TIMELINE", page.js block 03. */
export function Timeline() {
  const root = useRef<HTMLElement>(null)
  const [cur, setCur] = useState(0)
  const entry = ENTRIES[cur]

  // scene stops: one per part, each landing with its row on the 55% line (where it becomes the active one);
  // the whole section is one passage, so no extra stops between the parts
  useEffect(() => registerStops(() => {
    const el = root.current
    if (!el) return { stops: [] }
    const top = pageTop(el), vh = innerHeight
    const rows = [...el.querySelectorAll<HTMLElement>(`.${styles.ev}`)]
    const stops = rows.map((r) => Math.max(top, layoutTop(r) + r.offsetHeight / 2 - vh * 0.55))
    return { stops: stops.length ? stops : [top], passages: [[top, top + el.offsetHeight - vh]] }
  }), [])

  useLayoutEffect(() => {
    const el = root.current
    if (!el || ENTRIES.length === 0) return
    const q = gsap.utils.selector(el)
    const reduce = prefersReducedMotion()

    const ctx = deferredContext(() => {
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

      // ENTRY · left: title rises, the year follows, the rail fades in (reverses when scrolling back above)
      const rise = gsap.timeline({ paused: true })
      rise
        .fromTo(q('[data-pressure-row]'), { y: '115%' }, { y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12 })
        .fromTo(q(`.${styles.yearRise}`), { y: 0, yPercent: 115 }, { y: 0, yPercent: 0, duration: 1.1, ease: 'expo.out' }, 0.2)
        .to(q(`.${styles.hud}`), { opacity: 1, duration: 0.6 }, '-=0.5')
      ScrollTrigger.create({
        trigger: el,
        start: 'top 70%',
        onEnter: () => { rise.timeScale(1).play() },
        onLeaveBack: () => { rise.timeScale(1.6).reverse() },
      })

      // EXIT · left: as the section leaves, the block lifts and is wiped from the bottom up (scrubbed)
      gsap.fromTo(
        q(`.${styles.leftInner}`),
          { y: 0, clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 },
          {
            y: -70,
            clipPath: 'inset(0% 0% 100% 0%)',
            opacity: 0.2,
            ease: 'power2.in',
            immediateRender: false,
            scrollTrigger: { trigger: el, start: 'bottom 95%', end: 'bottom 35%', scrub: 0.5 },
          },
        )

        // rows: ENTRY from below as they come up the screen, EXIT up and out as they pass the top.
        // Entry on the <li>, exit on the row inside it, so the two scrubs never fight over the same element.
        q(`.${styles.rows} > li`).forEach((li) => {
          const row = li.querySelector<HTMLElement>(`.${styles.ev}`)
          if (!row) return
          // not the kind label: its hover animation (hoverAnims, overwrite: 'auto') would kill this tween
        const inner = [row.querySelector('h3'), row.querySelector('p')]
          gsap.timeline({ scrollTrigger: { trigger: li, start: 'top bottom', end: 'top 72%', scrub: 0.5 } })
            .fromTo(li, { y: 80, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ease: 'power3.out' })
            .fromTo(inner, { x: 0, xPercent: 0, y: 0, yPercent: 60 }, { y: 0, yPercent: 0, ease: 'power3.out', stagger: 0.08 }, 0)
          gsap.timeline({ scrollTrigger: { trigger: li, start: 'bottom 30%', end: 'bottom 2%', scrub: 0.5 } })
            .fromTo(row, { y: 0, autoAlpha: 1, scale: 1 }, { y: -60, autoAlpha: 0, scale: 0.97, ease: 'power2.in', immediateRender: false })
        })
      }, el)

      return () => ctx.revert()
    }, [])

    return (
      <section ref={root} id="timeline" className={styles.timeline} aria-label="Timeline">
        <div className={styles.tl}>
          <div className={styles.left}>
            <div className={styles.leftInner}>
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
        </div>

        <div className={styles.right}>
          {HAS_TODO && <p className={styles.sample}>{sampleNote}</p>}
          <ol className={styles.rows}>
            {ENTRIES.map((e, i) => {
              const anim = hoverAnimFor(i)
              return (
                <li key={`${e.year}-${e.title}`}>
                  <div
                    className={`${styles.ev} ${i === cur ? styles.cur : ''}`}
                    data-cursor="link" /* ring on hover, like the reference's .ev */
                    onPointerEnter={(ev) => playHoverAnim(ev.currentTarget, anim)}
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
