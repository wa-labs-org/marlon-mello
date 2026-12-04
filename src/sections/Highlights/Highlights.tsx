import { Fragment, useEffect, useLayoutEffect, useRef } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../../lib/motion'
import { useSmoothScroll } from '../../hooks/useSmoothScroll'
import { PressureTitle, type PressureRow } from '../../components/PressureTitle/PressureTitle'
import { KnockoutLogo } from '../../components/KnockoutLogo/KnockoutLogo'
import { site } from '../../content/site'
import { Photo } from '../../components/Photo/Photo'
import { photoUrl } from '../../lib/images'
import styles from './Highlights.module.css'

const { kicker, title, intro, frames, closing, ribbon } = site.highlights
const TITLE_ROWS: PressureRow[] = [{ text: title[0] }, { text: title[1], outline: true }]
const SIZE = { a: styles.wA, b: styles.wB, c: styles.wC } as const
/* frame width × 1.12, or the 62vh × 1.12 height × 2:3 cover, whichever is wider */
const SIZES = {
  a: '(max-width: 760px) max(88vw, 47vh), 50vw',
  b: '(max-width: 760px) max(72vw, 47vh), max(34vw, 47vh)',
  c: '(max-width: 760px) max(63vw, 47vh), max(27vw, 47vh)',
} as const

/** One ribbon line: line wordmark, then the words with a crown before each. */
function RibbonLine() {
  return (
    <>
      <img className={styles.wm} src="/brand/wordmark-line-light.svg" alt="" width={12971} height={3240} loading="lazy" />{' '}
      <img className={styles.cr} src="/brand/crown-light.svg" alt="" width={1040} height={740} loading="lazy" />{' '}
      {ribbon.map((w) => (
        <Fragment key={w}>
          {w} <img className={styles.cr} src="/brand/crown-light.svg" alt="" width={1040} height={740} loading="lazy" />{' '}
        </Fragment>
      ))}
    </>
  )
}
const RibbonHalf = () => (
  <span>
    {[0, 1, 2, 3].map((i) => <RibbonLine key={i} />)}
  </span>
)

/** 02 · Highlights — reference: overview/index.html #highlights, marlon.css "HIGHLIGHTS", page.js block 02. */
export function Highlights() {
  const root = useRef<HTMLElement>(null)
  const { lenis } = useSmoothScroll()
  const lenisRef = useRef(lenis)
  useEffect(() => {
    lenisRef.current = lenis
  }, [lenis])

  useLayoutEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return // CSS holds the final state, no pin
    const q = gsap.utils.selector(el)

    const ctx = gsap.context(() => {
      const pin = q(`.${styles.pin}`)[0]
      const track = q(`.${styles.reel}`)[0]
      const dist = () => track.scrollWidth - innerWidth
      // the reel moves slower than the scroll (the reference ran 1:1, too fast on request)
      const PACE = 1.6

      // the pinned horizontal reel
      const move = gsap.to(track, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          start: 'top top',
          end: () => '+=' + dist() * PACE,
          pin: true,
          anticipatePin: 1, // no one-frame jump when the pin engages on fast touch scrolls
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      })

      // title rises from its mask, the paragraph lifts 20px
      const rise = gsap.timeline({ paused: true })
      rise
        .fromTo(q('[data-pressure-row]'), { y: '115%' }, { y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12 })
        .fromTo(q(`.${styles.sub}`), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, '-=0.6')
      ScrollTrigger.create({ trigger: el, start: 'top 70%', once: true, onEnter: () => { rise.play() } })

      // frames: clip opens from the left, the photo drifts inside
      q(`.${styles.frame}`).forEach((f) => {
        gsap.fromTo(
          f,
          { clipPath: 'inset(0 0 0 28%)' },
          {
            clipPath: 'inset(0 0 0 0%)',
            duration: 1,
            ease: 'expo.out',
            scrollTrigger: { trigger: f, containerAnimation: move, start: 'left 90%' },
          },
        )
        gsap.fromTo(
          f.querySelector('img'),
          { x: 0, xPercent: -8 },
          {
            x: 0,
            xPercent: 0,
            ease: 'none',
            scrollTrigger: { trigger: f, containerAnimation: move, start: 'left right', end: 'right left', scrub: true },
          },
        )
      })

      // the logo cut from the photo rises with a fade
      gsap.fromTo(
        q(`.${styles.knockLogo}`),
        { y: 0, yPercent: 30, opacity: 0 },
        {
          y: 0,
          yPercent: 0,
          opacity: 1,
          duration: 1.5,
          ease: 'expo.out',
          scrollTrigger: { trigger: q(`.${styles.knock}`)[0], containerAnimation: move, start: 'left 70%' },
        },
      )

      // ribbon runs left, faster with Lenis' velocity
      const band = q(`.${styles.ribbon}`)[0]
      const r = { x: 0 }
      const tick = (_t: number, dt: number) => {
        const l = lenisRef.current
        const v = l ? Math.abs(l.velocity) / 40 : 0
        r.x -= dt * 0.0022 * (1 + Math.min(v, 3))
        if (r.x <= -50) r.x += 50
        band.style.transform = `translate3d(${r.x}%,0,0)`
      }
      gsap.ticker.add(tick)
      return () => gsap.ticker.remove(tick)
    }, el)

    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} id="highlights" className={styles.highlights} aria-label="Highlights">
      <div className={styles.pin}>
        <div className={styles.reel}>
          <div className={styles.intro}>
            <span className={styles.kicker}>{kicker}</span>
            <PressureTitle rows={TITLE_ROWS} label={title[0]} rise />
            <p className={styles.sub}>{intro}</p>
          </div>

          {frames.map((f, i) => (
            <figure key={f.photo.src} className={`${styles.frame} ${SIZE[f.size]} ${f.bw ? styles.bw : ''}`}>
              <Photo photo={f.photo} sizes={SIZES[f.size]} />
              <span className={styles.num} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <figcaption className={styles.cap}>
                {f.caption}
                {f.photo.credit && <span className={styles.credit}> · {f.photo.credit}</span>}
              </figcaption>
            </figure>
          ))}

          <div className={styles.knock}>
            <Photo photo={closing} sizes="100vw" className={styles.knockBg} decorative />
            <div className={styles.knockCenter}>
              <KnockoutLogo src={photoUrl(closing.src, 933)} className={styles.knockLogo} />
            </div>
          </div>
        </div>

        <div className={styles.ribbons} aria-hidden="true">
          <div className={styles.ribbon}>
            <RibbonHalf />
            <RibbonHalf />
          </div>
        </div>
      </div>
    </section>
  )
}
