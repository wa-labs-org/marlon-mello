import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { pageTop, registerStops } from '../../lib/scrollStops'
import { deferredContext, gsap, ScrollTrigger, prefersReducedMotion } from '../../lib/motion'
import { useSmoothScroll } from '../../hooks/useSmoothScroll'
import { PressureTitle, type PressureRow } from '../../components/PressureTitle/PressureTitle'
import { BladeLogo } from '../../components/BladeLogo/BladeLogo'
import { site } from '../../content/site'
import { Photo } from '../../components/Photo/Photo'
import { Signature } from '../../components/Signature/Signature'
import { PhotoViewer } from '../../components/PhotoViewer/PhotoViewer'
import { photoUrl } from '../../lib/images'
import styles from './Highlights.module.css'
import btn from '../../styles/buttons.module.css'

const { kicker, title, intro, frames, closing, ribbon, viewFull } = site.highlights
const TITLE_ROWS: PressureRow[] = [{ text: title[0] }, { text: title[1], outline: true }]
const SIZE = { a: styles.wA, b: styles.wB, c: styles.wC } as const
/* frame width × 1.12, or the 62vh × 1.12 height × 2:3 cover, whichever is wider */
const SIZES = {
  a: '(max-width: 760px) max(88vw, 47vh), 50vw',
  b: '(max-width: 760px) max(72vw, 47vh), max(34vw, 47vh)',
  c: '(max-width: 760px) max(63vw, 47vh), max(27vw, 47vh)',
} as const

/** the reel moves slower than the scroll (the reference ran 1:1, too fast on request) */
const PACE = 1.6
/** after the reel ends, the last panel holds still for this much scroll, in screens (logo + signature are read here) */
const HOLD_SCREENS = 0.7

/** One ribbon line: the words, a crown after each (the loop stays seamless). */
function RibbonLine() {
  return (
    <>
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
  // scene stops (one wheel gesture each): the reel a screen of photos at a time, then the closing panel
  // once the signature has started; the whole pin is one passage (no extra stops inside it)
  useEffect(() => registerStops(() => {
    const el = root.current
    const track = el?.querySelector(`.${styles.reel}`)
    if (!el || !track) return { stops: [] }
    const top = pageTop(el)
    const dist = track.scrollWidth - innerWidth
    const run = dist * PACE
    const hold = innerHeight * HOLD_SCREENS
    const n = Math.max(1, Math.round(dist / (innerWidth * 0.9)))
    const stops = Array.from({ length: n }, (_, k) => top + (run * k) / n)
    stops.push(top + run + hold * 0.35)
    // to the section's end: its exit (logo lifts, ribbon drops) plays on the way to the Timeline
    return { stops, passages: [[top, top + el.offsetHeight]] }
  }), [])
  // frame opened at full size (null = closed)
  const [viewing, setViewing] = useState<number | null>(null)
  // the signature writes itself under the logo of the last panel
  // (reduced motion: shown whole from the start, Signature skips the writing)
  const [signOn, setSignOn] = useState(prefersReducedMotion)
  // the knockout logo: the loader's blade entrance, reversed as the section leaves
  const [knockOn, setKnockOn] = useState(prefersReducedMotion)
  useEffect(() => {
    lenisRef.current = lenis
  }, [lenis])

  useLayoutEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return // CSS holds the final state, no pin
    const q = gsap.utils.selector(el)

    // built in steps, one task each (see deferredContext): pin + reel, the frames two by two, then the logo and exit
    let move: gsap.core.Tween
    const frameStep = (frames: Element[]) => () => {
      frames.forEach((f) => {
        const img = f.querySelector('img')
        const marks = f.querySelectorAll(`.${styles.num}, .${styles.cap}`)
        // ENTRY · the clip opens from the right edge in, the photo settles from 1.25 inside, then num and caption
        gsap.timeline({ scrollTrigger: { trigger: f, containerAnimation: move, start: 'left right', end: 'left 45%', scrub: 0.5 } })
          .fromTo(f, { clipPath: 'inset(10% 0% 10% 55%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power3.out' })
          .fromTo(img, { scale: 1.25 }, { scale: 1, ease: 'power3.out' }, 0)
          .fromTo(marks, { opacity: 0, y: 12 }, { opacity: 1, y: 0, ease: 'power2.out', stagger: 0.1, duration: 0.4 }, 0.6)
        // the photo drifts inside its frame all the way across
        gsap.fromTo(
          img,
          { x: 0, xPercent: -8 },
          {
            x: 0,
            xPercent: 0,
            ease: 'none',
            scrollTrigger: { trigger: f, containerAnimation: move, start: 'left right', end: 'right left', scrub: true },
          },
        )
        // EXIT · as it leaves on the left it shrinks toward the edge and dims
        gsap.fromTo(
          f,
          { scale: 1, opacity: 1 },
          {
            scale: 0.84,
            opacity: 0.15,
            transformOrigin: '0% 50%',
            ease: 'power1.in',
            immediateRender: false,
            scrollTrigger: { trigger: f, containerAnimation: move, start: 'right 40%', end: 'right left', scrub: true },
          },
        )
      })
    }
    const frames = q(`.${styles.frame}`)
    const pairs = Array.from({ length: Math.ceil(frames.length / 2) }, (_, i) => frameStep(frames.slice(i * 2, i * 2 + 2)))

    const pin = q(`.${styles.pin}`)[0]
    const track = q(`.${styles.reel}`)[0]
    const dist = () => track.scrollWidth - innerWidth
    const HOLD = () => innerHeight * HOLD_SCREENS

    const reel = () => {
      // the pin lasts the reel + the hold; the reel itself moves only during the first part
      ScrollTrigger.create({
        trigger: pin,
        start: 'top top',
        end: () => '+=' + (dist() * PACE + HOLD()),
        pin: true,
        anticipatePin: 1, // no one-frame jump when the pin engages on fast touch scrolls
        invalidateOnRefresh: true,
      })
      move = gsap.to(track, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          start: 'top top',
          end: () => '+=' + dist() * PACE,
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      })

      // ENTRY · intro: title rises from its mask, the paragraph lifts 20px (reverses when scrolling back above)
      const rise = gsap.timeline({ paused: true })
      rise
        .fromTo(q(`.${styles.kicker}`), { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0)
        .fromTo(q('[data-pressure-row]'), { y: '115%' }, { y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12 }, 0)
        .fromTo(q(`.${styles.sub}`), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, '-=0.6')
        .fromTo(q(`.${styles.bookLink}`), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out' }, '-=0.65')
      // ENTRY · ribbon: wiped in from the left as the reel settles
      const ribbonIn = gsap.fromTo(
        q(`.${styles.ribbons}`),
        { clipPath: 'inset(0% 100% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut', paused: true },
      )
      ScrollTrigger.create({
        trigger: el,
        start: 'top 70%',
        onEnter: () => { rise.timeScale(1).play(); ribbonIn.timeScale(1).play() },
        onLeaveBack: () => { rise.timeScale(1.6).reverse(); ribbonIn.timeScale(1.6).reverse() },
      })

      // EXIT · intro: fades and falls behind as it leaves on the left
      gsap.fromTo(
        q(`.${styles.intro}`),
        { opacity: 1, scale: 1 },
        {
          opacity: 0.1,
          scale: 0.94,
          transformOrigin: '0% 50%',
          ease: 'power1.in',
          immediateRender: false,
          scrollTrigger: { trigger: q(`.${styles.intro}`)[0], containerAnimation: move, start: 'left left', end: 'right left', scrub: true },
        },
      )
    }
    const logoAndExit = () => {
      // ENTRY · the logo cut from the photo rises letter by letter through its blades, once the panel is
      // almost all in (left edge at 12% of the screen, the logo whole in view); reverses if the reel goes back
      ScrollTrigger.create({
        trigger: q(`.${styles.knock}`)[0],
        containerAnimation: move,
        start: 'left 12%',
        onEnter: () => setKnockOn(true),
        onLeaveBack: () => setKnockOn(false),
      })
      // ENTRY · then the signature writes itself, only once the reel has stopped: 15% into the hold
      // (a plain trigger on the section, which shares the pin's top: the pinned element itself never
      // moves, and the reel's containerAnimation ends where the hold begins)
      ScrollTrigger.create({
        trigger: el,
        start: () => `top top-=${Math.round(dist() * PACE + HOLD() * 0.15)}`,
        invalidateOnRefresh: true,
        onEnter: () => setSignOn(true),
        onLeaveBack: () => setSignOn(false),
      })

      // EXIT · section leaves (after the pin): the logo lifts away, the photo darkens, the ribbon drops out
      // refreshPriority −1: measured after the pin, whatever order a refresh sorts them in (a resize while pinned
      // otherwise measures the section without its pin spacing and the exit shows as already done)
      // EXIT · the logo sinks back into its blades (reverse of its entrance) as the section starts to leave
      ScrollTrigger.create({
        trigger: el,
        start: 'bottom 90%',
        refreshPriority: -1,
        onEnter: () => setKnockOn(false),
        onLeaveBack: () => setKnockOn(true),
      })
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'bottom 85%', end: 'bottom 15%', scrub: 0.5, refreshPriority: -1 } })
        .fromTo(q(`.${styles.knockCenter}`), { y: 0, opacity: 1 }, { y: -120, opacity: 0, ease: 'power2.in', immediateRender: false })
        .fromTo(q(`.${styles.knockBg}`), { opacity: 1 }, { opacity: 0.25, ease: 'none', immediateRender: false }, 0)
        .fromTo(q(`.${styles.ribbons}`), { y: 0, opacity: 1 }, { y: 40, opacity: 0, ease: 'power2.in', immediateRender: false }, 0)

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
    }

    const ctx = deferredContext([reel, ...pairs, logoAndExit], el)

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
            <a className={`${styles.bookLink} ${btn.wipe}`} href="#book">
              {site.book.open} <i aria-hidden="true">↗</i>
            </a>
          </div>

          {frames.map((f, i) => (
            <figure key={f.photo.src} className={`${styles.frame} ${SIZE[f.size]} ${f.bw ? styles.bw : ''}`}>
              {/* click: the photo at full size (whole frame is the target) */}
              <button
                type="button"
                className={styles.open}
                onClick={() => setViewing(i)}
                aria-label={`${viewFull}: ${f.caption}`}
              />
              {/* hover zoom lives on this wrapper: the img's transform belongs to the scroll scene */}
              <span className={styles.zoom}>
                <Photo photo={f.photo} sizes={SIZES[f.size]} />
              </span>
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
              <div className={styles.knockMark}>
                <BladeLogo
                  variant="stacked"
                  shown={knockOn}
                  label="Marlon Mello"
                  className={styles.knockLogo}
                  photo={{ href: photoUrl(closing.src, 933), x: -200, y: -1672, width: 7028, height: 7344 }}
                />
                <Signature draw={signOn} className={styles.knockSig} duration={1.8} />
              </div>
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
      <PhotoViewer items={frames} index={viewing} onIndex={setViewing} />
    </section>
  )
}
