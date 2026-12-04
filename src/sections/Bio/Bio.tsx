import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../../lib/motion'
import { hoverAnimFor, playHoverAnim } from '../../lib/hoverAnims'
import { site } from '../../content/site'
import { Photo } from '../../components/Photo/Photo'
import { CountUp } from '../../components/CountUp/CountUp'
import { StrokeWord } from '../../components/StrokeWord/StrokeWord'
import styles from './Bio.module.css'

const { bio, measurements: m, contact } = site
const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
const pad2 = (n: number) => String(n).padStart(2, '0')
const expoOut = gsap.parseEase('expo.out')

/* the paragraph, split into words; every 9th lights orange (reference: i % 9 === 4) */
const WORDS = bio.text.trim().split(/\s+/)

/* measures scene: giant value + label, in this order */
const MEASURES: [value: string, label: string][] = [
  [m.height.replace(/\s*m$/, ''), 'height'],
  [m.chest, 'chest'],
  [m.waist, 'waist'],
  [m.hips, 'hips'],
  [m.shoes, 'shoes'],
  [m.hair, 'hair'],
  [m.eyes, 'eyes'],
]
const railPos = (i: number) => (i / (MEASURES.length - 1)) * 100
const COUNT = MEASURES.length
/** pinned phase progress → which measure (each gets an equal slice, see .measures height in the CSS) */
const measureAt = (p: number) => Math.min(COUNT - 1, Math.floor(p * COUNT))
/** the tick crosses each mark in the middle of that measure's slice */
const tickAt = (p: number) => `${(clamp01((p * COUNT - 0.5) / (COUNT - 1)) * 100).toFixed(2)}%`

/* measures table (4 columns, 2 on phones) */
const LEDGER: [string, string][] = [
  ['Height', m.height],
  ['Chest', m.chest],
  ['Waist', m.waist],
  ['Hips', m.hips],
  ['Shoes', m.shoes],
  ['Hair', m.hair],
  ['Eyes', m.eyes],
  ['Based', 'São Paulo'],
]

/* big contact rows: real links, written address visible */
const CONTACT_ROWS = [
  // TODO: WhatsApp number not provided yet — the row appears once site.contact.whatsapp is set
  ...(contact.whatsapp
    ? [{ label: 'WhatsApp', shown: `+${contact.whatsapp}`, href: `https://wa.me/${contact.whatsapp}`, go: 'Message', external: true }]
    : []),
  { label: 'Email', shown: contact.email, href: `mailto:${contact.email}`, go: 'Write', external: false },
  { label: 'Instagram', shown: contact.instagram.handle, href: contact.instagram.url, go: 'Open', external: true },
]

/* known photo credits, de-duplicated */
const CREDITS = [...new Set(site.photos.map((p) => p.credit).filter((c): c is string => !!c))]

/** The composite button shows only if the PDF really exists (dev/SPA fallbacks answer HTML). */
function useFileExists(href: string) {
  const [exists, setExists] = useState(false)
  useEffect(() => {
    const ctrl = new AbortController()
    fetch(href, { method: 'HEAD', signal: ctrl.signal })
      .then((r) => setExists(r.ok && (r.headers.get('content-type') ?? '').includes('pdf')))
      .catch(() => {})
    return () => ctrl.abort()
  }, [href])
  return exists
}

/** 04 · Bio — reference: overview/index.html #bio, marlon.css "BIO", page.js block 04. The page's close. */
export function Bio() {
  const root = useRef<HTMLElement>(null)
  const [det, setDet] = useState(0)
  // the outline label behind the value: appears (and draws) as the value starts to rise
  const [labelOn, setLabelOn] = useState(false)
  const hasComposite = useFileExists(site.compositeHref)

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const q = gsap.utils.selector(el)
    const reduce = prefersReducedMotion()

    const ctx = gsap.context(() => {
      const measures = q(`.${styles.measures}`)[0]
      const word = q(`.${styles.measWord}`)[0]
      const hud = q(`.${styles.measHud}`)[0]
      const tick = q(`.${styles.measTick}`)[0]

      if (reduce) {
        setLabelOn(true)
        // no motion, but the measure still follows the scroll (content, not animation)
        ScrollTrigger.create({
          trigger: measures,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (s) => {
            setDet(measureAt(s.progress))
            tick.style.left = tickAt(s.progress)
          },
        })
        return // CSS holds every other final state
      }

      // opening: photo clip opens, the logo rises from its mask
      const rise = gsap.timeline({ paused: true })
      rise
        .fromTo(q(`.${styles.logoRow} > span`), { y: '115%' }, { y: 0, duration: 1.1, ease: 'expo.out' })
        .fromTo(q(`.${styles.photo} img`), { clipPath: 'inset(0 0 0 28%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 1.2, ease: 'expo.out' }, 0)
      // trigger on the whole opening: on phones the photo sits above the text and must open as it enters
      ScrollTrigger.create({ trigger: q(`.${styles.open}`)[0], start: 'top 70%', once: true, onEnter: () => { rise.play() } })

      // the paragraph lights word by word
      const words = q(`.${styles.w}`)
      ScrollTrigger.create({
        trigger: q(`.${styles.para}`)[0],
        start: 'top 80%',
        end: 'bottom 45%',
        scrub: 0.4,
        onUpdate: (s) => {
          const n = Math.floor(clamp01(s.progress / 0.9) * words.length)
          words.forEach((w, i) => w.classList.toggle(styles.on, i < n))
        },
      })

      // measures, 1 · entry (the stage scrolls in): the first value rises, the HUD fades in
      const inn = { p: 0 }
      gsap.to(inn, {
        p: 1,
        ease: 'none',
        scrollTrigger: { trigger: measures, start: 'top bottom', end: 'top top', scrub: 0.5, invalidateOnRefresh: true },
        onUpdate: () => {
          const p = inn.p
          setLabelOn(p > 0.2)
          word.style.transform = `translateY(${((1 - expoOut(clamp01((p - 0.2) / 0.6))) * 115).toFixed(2)}%)`
          hud.style.opacity = String(clamp01((p - 0.6) / 0.3))
        },
      })
      // measures, 2 · pinned: one equal slice of scroll per measure, the rail runs through the seven
      const step = { p: 0 }
      gsap.to(step, {
        p: 1,
        ease: 'none',
        scrollTrigger: { trigger: measures, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
        onUpdate: () => {
          setDet(measureAt(step.p))
          tick.style.left = tickAt(step.p)
        },
      })

      // contact rows come in by batch
      ScrollTrigger.batch(q(`.${styles.ledRow}, .${styles.row}`), {
        start: 'top 92%',
        onEnter: (els) =>
          gsap.fromTo(els, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'expo.out', stagger: 0.06 }),
      })

      // close: the outline crown rises slowly, the line logo is revealed left → right
      const credits = q(`.${styles.endmark}`)[0]
      gsap.fromTo(
        q(`.${styles.footCrown}`),
        { y: 0, yPercent: 16 },
        { y: 0, yPercent: -6, ease: 'none', scrollTrigger: { trigger: credits, start: 'top bottom', end: 'bottom bottom', scrub: true } },
      )
      gsap.fromTo(
        q(`.${styles.footLogo}`),
        { clipPath: 'inset(0 100% 0 0)' },
        { clipPath: 'inset(0 0% 0 0)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: credits, start: 'top 75%' } },
      )
    }, el)

    return () => ctx.revert()
  }, [])

  const [value, label] = MEASURES[det]

  return (
    <section ref={root} id="bio" className={styles.bio} aria-label="Bio">
      {/* 1 · opening */}
      <div className={styles.open}>
        <div className={styles.photo}>
          <Photo photo={bio.photo} sizes="(max-width: 900px) 100vw, 45vw" />
        </div>
        <div className={styles.text}>
          <span className={styles.kicker}>{bio.kicker}</span>
          <h2 className={styles.logo} aria-label="Marlon Mello">
            <span className={styles.logoRow}>
              <span>
                <img src="/brand/wordmark-light.svg" alt="" width={1757} height={1530} loading="lazy" />
              </span>
            </span>
          </h2>
          <span className={styles.aside}>{bio.aside}</span>
          <p className={styles.para}>
            {WORDS.map((w, i) => (
              <span key={i}>
                <span className={`${styles.w} ${i % 9 === 4 ? styles.hot : ''}`}>{w}</span>{' '}
              </span>
            ))}
          </p>
        </div>
      </div>

      {/* 2 · measures */}
      <div className={styles.measures} aria-hidden="true">
        <div className={styles.stage}>
          <span className={styles.rule} style={{ top: '24%' }}><small>top</small></span>
          <span className={styles.rule} style={{ bottom: '24%' }}><small>base</small></span>
          {/* what is being measured, huge and in outline only, behind the value */}
          <StrokeWord text={label} visible={labelOn} className={styles.measLabel} />
          <div className={styles.mask}>
            <CountUp className={styles.measWord} value={value} play={labelOn} />
          </div>
          <div className={styles.measHud}>
            <div className={styles.rail}>
              {MEASURES.map((_, i) => (
                <i key={i} style={{ left: `${railPos(i)}%` }} />
              ))}
              <span className={styles.measTick} />
            </div>
            <div className={styles.read}>
              <span className={styles.n}>{`${pad2(det + 1)} / ${pad2(MEASURES.length)}`}</span>
              {/* key: each change remounts the label and replays the stamp */}
              <span key={det} className={styles.k}>{label}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3 · contact */}
      <div id="contact" className={styles.contact}>
        <div className={styles.head}>
          <h2>{bio.contact.title}</h2>
          <span className={styles.note}>{bio.contact.note}</span>
        </div>
        <dl className={styles.led}>
          {LEDGER.map(([k, v]) => (
            <div key={k} className={styles.ledRow}>
              <dt className={styles.ledK}>{k}</dt>
              <dd className={styles.ledV}><CountUp value={v} /></dd>
            </div>
          ))}
        </dl>
        <ul className={styles.rows}>
          {CONTACT_ROWS.map((r, i) => {
            const anim = hoverAnimFor(i)
            return (
              <li key={r.label}>
                <a
                  className={styles.row}
                  href={r.href}
                  {...(r.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  onPointerEnter={(e) => playHoverAnim(e.currentTarget, anim)}
                >
                  <div>
                    <h3>{r.label}</h3>
                    <p>{r.shown}</p>
                  </div>
                  <span className={styles.go} data-demo="">
                    {r.go} <i aria-hidden="true">→</i>
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
        {hasComposite && (
          <a className={styles.composite} href={site.compositeHref} download>
            Download composite (PDF) <i aria-hidden="true">↓</i>
          </a>
        )}
      </div>

      {/* 4 · close */}
      <footer id="credits" className={styles.endmark}>
        <span className={styles.footCrown} aria-hidden="true">
          <img src="/brand/crown-outline.svg" alt="" width={1040} height={740} loading="lazy" />
        </span>
        <span className={styles.cross} aria-hidden="true" />
        <div className={styles.tagline}>{site.tagline}</div>
        <img className={styles.footLogo} src="/brand/wordmark-line-light.svg" alt="Marlon Mello" width={12971} height={3240} loading="lazy" />
        <img className={styles.sig} src="/brand/signature-light.svg" alt="Marlon's signature" width={1842} height={1216} loading="lazy" />
        <div className={styles.legal}>
          <p>
            Credits · {CREDITS.length ? CREDITS.map((c) => `Photography: ${c}`).join(' · ') : bio.creditsFallback}
          </p>
          <p>{bio.privacy}</p>
        </div>
      </footer>
    </section>
  )
}
