import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, isCoarsePointer, prefersReducedMotion } from '../../lib/motion'
import { useStage } from '../../hooks/useStage'
import { site } from '../../content/site'
import { Photo } from '../../components/Photo/Photo'
import { BladeLogo } from '../../components/BladeLogo/BladeLogo'
import { photoUrl } from '../../lib/images'
import styles from './Home.module.css'
import btn from '../../styles/buttons.module.css'

// desktop with a mouse only: phones never download the WebGL reveal
const RevealBlob = lazy(() => import('../../components/RevealBlob/RevealBlob').then((m) => ({ default: m.RevealBlob })))

/** Rendered width of the hero (height: 100svh, width: auto, 16:9 photo). Also in index.html's preload. */
const HERO_SIZES = '178vh'

/** 01 · Home — reference: overview/index.html #home, marlon.css "HOME", page.js homeIn(). */
export function Home() {
  const root = useRef<HTMLElement>(null)
  const { line, registerIntro, setHomeReady, homeReady } = useStage()
  const { hero, reveal, nav, meta } = site.home
  // the cursor reveal: desktop with a mouse, with motion
  const [canReveal] = useState(() => !prefersReducedMotion() && !isCoarsePointer())
  // MARLON / MELLO: the loader's blade entrance during the intro, reversed when Home is scrolled away
  const [logoOn, setLogoOn] = useState(prefersReducedMotion)
  // the reveal turns on as the screen splits, not after the whole intro (~4 s later)
  const [revealOn, setRevealOn] = useState(false)

  useLayoutEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return // CSS already holds the final state
    const q = gsap.utils.selector(el)
    const ctx = gsap.context(() => {
      // lockup sinks as Highlights arrives (y: 0 alongside yPercent — see CLAUDE.md pitfalls)
      gsap.to(q(`.${styles.lockup}`), {
        y: 0,
        yPercent: -18,
        opacity: 0.2,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true },
      })
      // EXIT · the name sinks back into its blades halfway out; rises again on the way back
      ScrollTrigger.create({
        trigger: el,
        start: '45% top',
        refreshPriority: -1,
        onEnter: () => setLogoOn(false),
        onLeaveBack: () => setLogoOn(true),
      })
      // EXIT · the photo comes closer and darkens, the corner lines lift away
      gsap.fromTo(
        q(`.${styles.bg}, .${styles.blurReveal}`),
        { scale: 1, opacity: 1 },
        { scale: 1.1, opacity: 0.35, ease: 'none', immediateRender: false, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } },
      )
      gsap.fromTo(
        q(`.${styles.kicker}, .${styles.meta}`),
        { y: 0, opacity: 1 },
        { y: -40, opacity: 0, ease: 'power1.in', immediateRender: false, scrollTrigger: { trigger: el, start: 'top top', end: '45% top', scrub: true } },
      )
    }, el)

    // played by the Preloader as the screen splits
    registerIntro(() =>
      ctx.add(() => {
        const tl = gsap.timeline()
        tl.add(() => setRevealOn(true), 0.3)
        tl.to(q(`.${styles.blur}`), { autoAlpha: 0, duration: 4, ease: 'none' })
        const draw = line.draw()
        if (draw) tl.add(draw, '<')
        // MARLON / MELLO rise through their blades, like the loader's logo
        tl.add(() => setLogoOn(true), 1.1)
          .fromTo(q(`.${styles.crown}`), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 2.1)
          .fromTo(q(`.${styles.nav} li`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, stagger: 0.08 }, '-=0.4')
          .fromTo(q(`.${styles.social} li`), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.1 }, '<0.1')
          .to(q(`.${styles.cross}`), { opacity: 0.9, duration: 0.6 }, '<')
          .add(() => setHomeReady(true))
      }),
    )

    return () => {
      registerIntro(null)
      ctx.revert()
    }
  }, [line, registerIntro, setHomeReady])

  return (
    <section ref={root} id="home" className={styles.home} aria-label="Home">
      <div className={styles.bg}>
        {/* height: 100%, width: auto → rendered width ≈ 178vh (16:9) */}
        <Photo photo={hero} sizes={HERO_SIZES} loading="eager" fetchPriority="high" />
      </div>
      <div className={styles.blur} aria-hidden="true">
        {/* same file as the hero (one download), blurred in CSS */}
        <Photo photo={hero} sizes={HERO_SIZES} loading="eager" decorative />
      </div>
      {canReveal && (
        <div className={styles.blurReveal}>
          <Suspense fallback={null}>
            <RevealBlob src={photoUrl(reveal.src, 1600)} ratio={(reveal.width ?? 16) / (reveal.height ?? 9)} active={revealOn || homeReady} />
          </Suspense>
        </div>
      )}
      <div className={styles.tint} />
      <span className={styles.cross} aria-hidden="true" />
      <p className={styles.kicker}>{site.tagline}</p>

      <div className={styles.lockup}>
        <div className={styles.lockupInner}>
          <span className={styles.crown} aria-hidden="true">
            <img src="/brand/crown-light.svg" alt="" width={118} height={84} />
          </span>
          <h1 className={styles.name}>
            <span className={`${styles.half} ${styles.marlon}`}>
              <BladeLogo variant="marlon" shown={logoOn} label="Marlon Mello" duration={1.3} />
            </span>
            <span className={`${styles.half} ${styles.mello}`}>
              <BladeLogo variant="mello" shown={logoOn} duration={1.2} delay={0.25} />
            </span>
          </h1>
          <nav className={styles.nav} aria-label="Main">
            <ul>
              {nav.map((n) => (
                <li key={n.to}>
                  <a className={btn.wipe} href={n.to} data-to={n.to}>
                    {n.label}
                    <i className={styles.arrow} aria-hidden="true">{n.to === '#book' ? '↗' : '↓'}</i>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ul className={styles.social}>
            <li>
              <a className={btn.wipe} href={site.contact.instagram.url} target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4.2" />
                  <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
                </svg>
                Instagram
                <i className={styles.arrow} aria-hidden="true">↗</i>
              </a>
            </li>
            <li>
              <a className={btn.wipe} href="#contact" data-to="#contact">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="1" />
                  <path d="M3.5 6l8.5 7 8.5-7" />
                </svg>
                Contact
                <i className={styles.arrow} aria-hidden="true">↓</i>
              </a>
            </li>
          </ul>
        </div>
      </div>

      <p className={styles.meta}>
        {meta.map((lineSegs, i) => (
          <span key={i} className={styles.metaLine}>
            {lineSegs.map((seg, k) => (seg.strong ? <b key={k}>{seg.text}</b> : <span key={k}>{seg.text}</span>))}
          </span>
        ))}
      </p>
    </section>
  )
}
