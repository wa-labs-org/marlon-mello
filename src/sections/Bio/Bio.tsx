import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { deferredContext, gsap, ScrollTrigger, prefersReducedMotion } from '../../lib/motion'
import { pageTop, registerStops } from '../../lib/scrollStops'
import { hoverAnimFor, playHoverAnim } from '../../lib/hoverAnims'
import { site } from '../../content/site'
import { Photo } from '../../components/Photo/Photo'
import { CountUp } from '../../components/CountUp/CountUp'
import { StrokeWord } from '../../components/StrokeWord/StrokeWord'
import { Signature } from '../../components/Signature/Signature'
import { BladeLogo } from '../../components/BladeLogo/BladeLogo'
import styles from './Bio.module.css'
import btn from '../../styles/buttons.module.css'

const { bio, measurements: m, contact } = site
const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
const pad2 = (n: number) => String(n).padStart(2, '0')
const expoOut = gsap.parseEase('expo.out')

/* the lead, split into words; *word* lights orange */
const WORDS = bio.lead.trim().split(/\s+/).map((w) => {
  const hot = /^\*.*\*[.,]?$/.test(w)
  return { text: hot ? w.replace(/\*/g, '') : w, hot }
})

/* fact rows under the lead: the season's shows (from site.work, never retyped), then off duty and languages */
const FACTS: { label: string; value: string; note?: string }[] = [
  ...site.work.map((s) => ({
    label: `${s.kind} · ${s.year}`,
    value: s.shows.map((sh) => sh.designer).join(' · '),
    note: s.event,
  })),
  { label: bio.factLabels.offDuty, value: bio.offDuty.join(' · ') },
  { label: bio.factLabels.languages, value: site.languages.join(' · ') },
]

/* measures scene: giant value + label, in this order */
const im = m.imperial
/* value · label · unit line under the value (metric first, then US/UK) */
const MEASURES: [value: string, label: string, unit: string][] = [
  [m.height.replace(/\s*m$/, ''), 'height', `m · ${im.height}`],
  [m.chest, 'chest', `cm · ${im.chest}`],
  [m.waist, 'waist', `cm · ${im.waist}`],
  [m.hips, 'hips', `cm · ${im.hips}`],
  [m.shoes, 'shoes', ''],
  [m.hair, 'hair', ''],
  [m.eyes, 'eyes', ''],
]
const railPos = (i: number) => (i / (MEASURES.length - 1)) * 100
const COUNT = MEASURES.length
/** pinned phase progress → which measure (each gets an equal slice, see .measures height in the CSS) */
const measureAt = (p: number) => Math.min(COUNT - 1, Math.floor(p * COUNT))
/** the cursor (tick + reading) crosses each mark, top → bottom, in the middle of that measure's slice */
const tickAt = (p: number) => `${(clamp01((p * COUNT - 0.5) / (COUNT - 1)) * 100).toFixed(2)}%`

/* measures table (4 columns, 2 on phones) */
const LEDGER: [string, string, string?][] = [
  ['Height', m.height, im.height],
  ['Chest', `${m.chest} cm`, im.chest],
  ['Waist', `${m.waist} cm`, im.waist],
  ['Hips', `${m.hips} cm`, im.hips],
  ['Shoes', m.shoes],
  ['Hair', m.hair],
  ['Eyes', m.eyes],
  ['Based', 'São Paulo'],
]

/** E.164 digits → "+55 44 99977-9490" (Brazilian mobiles); other numbers just get the + */
const phone = (d: string) => {
  const br = d.match(/^55(\d{2})(\d{4,5})(\d{4})$/)
  return br ? `+55 ${br[1]} ${br[2]}-${br[3]}` : `+${d}`
}

/* big contact rows: real links, written address visible (WhatsApp first: the quickest way to reach him) */
const CONTACT_ROWS = [
  ...(contact.whatsapp
    ? [{ label: 'WhatsApp', shown: phone(contact.whatsapp), href: `https://wa.me/${contact.whatsapp}`, go: 'Message', external: true }]
    : []),
  { label: 'Email', shown: contact.email, href: `mailto:${contact.email}`, go: 'Write', external: false },
  { label: 'Instagram', shown: contact.instagram.handle, href: contact.instagram.url, go: 'Open', external: true },
]

/* known photo credits, de-duplicated */
const ALL_PHOTOS = [...site.photos, ...site.book.items.map((i) => i.photo)]
const CREDITS = [...new Set(ALL_PHOTOS.map((p) => p.credit).filter((c): c is string => !!c))]
const SOME_UNCREDITED = ALL_PHOTOS.some((p) => !p.credit)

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
  // the closing signature writes itself as the page ends (reduced motion: whole from the start)
  const [signOn, setSignOn] = useState(prefersReducedMotion)
  // the two wordmarks: the loader's blade entrance; reversed on the way out
  const [openLogoOn, setOpenLogoOn] = useState(prefersReducedMotion)
  const [footLogoOn, setFootLogoOn] = useState(prefersReducedMotion)
  const hasComposite = useFileExists(site.compositeHref)

  // scene stops: the opening and its end, one per measure (the rail's slices), then contact.
  // The measure stage is one passage (its stops are the measures); free gaps get filled elsewhere.
  useEffect(() => registerStops(() => {
    const el = root.current
    const open = el?.querySelector<HTMLElement>(`.${styles.open}`)
    const meas = el?.querySelector<HTMLElement>(`.${styles.measures}`)
    const contact = el?.querySelector<HTMLElement>(`.${styles.contact}`)
    if (!el || !open || !meas || !contact) return { stops: [] }
    const vh = innerHeight
    const oTop = pageTop(open), mTop = pageTop(meas), run = meas.offsetHeight - vh
    const stops = [oTop, oTop + open.offsetHeight - vh, pageTop(contact)]
    for (let i = 0; i < COUNT; i++) stops.push(mTop + (i === 0 ? 0 : ((i + 0.5) / COUNT) * run))
    return { stops, passages: [[mTop, mTop + run]] }
  }), [])

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const q = gsap.utils.selector(el)
    const reduce = prefersReducedMotion()

    const measures = q(`.${styles.measures}`)[0]
    const word = q(`.${styles.measWord}`)[0]
    const hud = q(`.${styles.measHud}`)[0]
    const tick = q(`.${styles.measCursor}`)[0]

    // built in steps, one task each (see deferredContext): opening, the measure stage, contact + close
    const opening = () => {
      if (reduce) {
        setLabelOn(true)
        // no motion, but the measure still follows the scroll (content, not animation)
        ScrollTrigger.create({
          trigger: measures,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (s) => {
            setDet(measureAt(s.progress))
            tick.style.top = tickAt(s.progress)
          },
        })
        return // CSS holds every other final state
      }

      const open = q(`.${styles.open}`)[0]

      // ENTRY · opening: photo clip opens, the logo rises from its mask, kicker and aside fade in
      // (reverses when scrolling back above, plays again on the way down)
      const rise = gsap.timeline({ paused: true })
      rise
        .fromTo(q(`.${styles.photo} img`), { clipPath: 'inset(0 0 0 28%)', scale: 1.12 }, { clipPath: 'inset(0 0 0 0%)', scale: 1, duration: 1.4, ease: 'expo.out' }, 0)
        .fromTo(q(`.${styles.kicker}, .${styles.aside}`), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.1 }, 0.2)
      // trigger on the whole opening: on phones the photo sits above the text and must open as it enters
      ScrollTrigger.create({
        trigger: open,
        start: 'top 70%',
        onEnter: () => { rise.timeScale(1).play(); setOpenLogoOn(true) },
        onLeaveBack: () => { rise.timeScale(1.6).reverse(); setOpenLogoOn(false) },
      })
      // EXIT · the wordmark sinks back into its blades as it nears the top; rises again coming back
      ScrollTrigger.create({
        trigger: q(`.${styles.logo}`)[0],
        start: 'center 25%',
        onEnter: () => setOpenLogoOn(false),
        onLeaveBack: () => setOpenLogoOn(true),
      })

      // ENTRY · fact rows rise from below as they come up the screen, the hairline draws left → right;
      // EXIT · they lift and fade as they pass the top (entry on the <li>, exit on the row inside)
      q(`.${styles.facts} > li`).forEach((li) => {
        const row = li.querySelector(`.${styles.fact}`)
        gsap.timeline({ scrollTrigger: { trigger: li, start: 'top bottom', end: 'top 75%', scrub: 0.5 } })
          .fromTo(li, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ease: 'power3.out' })
          .fromTo(li.querySelector(`.${styles.factLine}`), { scaleX: 0 }, { scaleX: 1, ease: 'power2.out' }, 0)
        gsap.fromTo(
          row,
          { y: 0, autoAlpha: 1 },
          { y: -40, autoAlpha: 0, ease: 'power2.in', immediateRender: false, scrollTrigger: { trigger: li, start: 'top 22%', end: 'bottom top', scrub: 0.5 } },
        )
      })

      // EXIT · the lead lifts and dims as it passes the top
      gsap.fromTo(
        q(`.${styles.para}`),
        { y: 0, opacity: 1 },
        { y: -60, opacity: 0, ease: 'power2.in', immediateRender: false, scrollTrigger: { trigger: q(`.${styles.para}`)[0], start: 'bottom 35%', end: 'bottom top', scrub: 0.5 } },
      )
      // EXIT · the logo block lifts away first
      gsap.fromTo(
        q(`.${styles.textHead}`),
        { y: 0, opacity: 1 },
        { y: -50, opacity: 0, ease: 'power2.in', immediateRender: false, scrollTrigger: { trigger: q(`.${styles.textHead}`)[0], start: 'bottom 30%', end: 'bottom top', scrub: 0.5 } },
      )
      // EXIT · the photo closes toward the left and darkens as the opening ends (it is sticky until then)
      gsap.fromTo(
        q(`.${styles.photo}`),
        { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 },
        {
          clipPath: 'inset(0% 100% 0% 0%)',
          opacity: 0.4,
          ease: 'power2.inOut',
          immediateRender: false,
          scrollTrigger: { trigger: open, start: 'bottom 90%', end: 'bottom 20%', scrub: 0.5 },
        },
      )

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

    }
    const measureStage = () => {
      if (reduce) return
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
      // ENTRY · the TOP / BASE rules draw from the left as the stage comes in
      gsap.fromTo(
        q(`.${styles.rule}`),
        { scaleX: 0 },
        { scaleX: 1, transformOrigin: '0% 50%', ease: 'power2.out', stagger: 0.15, scrollTrigger: { trigger: measures, start: 'top 80%', end: 'top 10%', scrub: 0.5 } },
      )
      // EXIT · once the last measure is read the stage shrinks back and fades as the paper block comes over it
      gsap.fromTo(
        q(`.${styles.stage}`),
        { scale: 1, opacity: 1 },
        { scale: 0.9, opacity: 0, ease: 'power2.in', immediateRender: false, scrollTrigger: { trigger: measures, start: 'bottom bottom', end: 'bottom 30%', scrub: 0.5 } },
      )
      // measures, 2 · pinned: one equal slice of scroll per measure, the rail runs through the seven
      const step = { p: 0 }
      gsap.to(step, {
        p: 1,
        ease: 'none',
        scrollTrigger: { trigger: measures, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
        onUpdate: () => {
          setDet(measureAt(step.p))
          tick.style.top = tickAt(step.p)
        },
      })

    }
    const contactAndClose = () => {
      if (reduce) return
      // CONTACT · each piece comes up from below as it enters (scrubbed, reversible) and lifts out at the top.
      // Entry on the outer element, exit on what is inside it, so the two never fight.
      const enterExit = (outer: Element, inner: Element | Element[], enterEnd = 'top 78%') => {
        gsap.fromTo(outer, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ease: 'power3.out', scrollTrigger: { trigger: outer, start: 'top bottom', end: enterEnd, scrub: 0.5 } })
        gsap.fromTo(inner, { y: 0, autoAlpha: 1 }, { y: -40, autoAlpha: 0, ease: 'power2.in', immediateRender: false, scrollTrigger: { trigger: outer, start: 'top 18%', end: 'bottom top', scrub: 0.5 } })
      }
      const head = q(`.${styles.head}`)[0]
      enterExit(head, [...head.children])
      q(`.${styles.ledRow}`).forEach((r) => enterExit(r, [...r.children], 'top 85%'))
      q(`.${styles.rows} > li`).forEach((li) => enterExit(li, li.querySelector(`.${styles.row}`)!))
      const composite = q(`.${styles.composite}`)[0]
      if (composite) gsap.fromTo(composite, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ease: 'power3.out', scrollTrigger: { trigger: composite, start: 'top bottom', end: 'top 80%', scrub: 0.5 } })

      // close: the outline crown rises slowly, the line logo is revealed left → right
      const credits = q(`.${styles.endmark}`)[0]
      // ENTRY · tagline first, then (after the logo) the signature writes itself, then the legal lines
      gsap.fromTo(q(`.${styles.tagline}`), { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 0.85, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: credits, start: 'top 80%', toggleActions: 'play none none reverse' } })
      ScrollTrigger.create({ trigger: credits, start: 'top 55%', onEnter: () => setSignOn(true), onLeaveBack: () => setSignOn(false) })
      gsap.fromTo(q(`.${styles.legal} p`), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: q(`.${styles.legal}`)[0], start: 'top 95%', toggleActions: 'play none none reverse' } })
      gsap.fromTo(q(`.${styles.endmark} .${styles.cross}`), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 0.8, duration: 0.7, ease: 'back.out(2)', scrollTrigger: { trigger: credits, start: 'top 70%', toggleActions: 'play none none reverse' } })
      gsap.fromTo(
        q(`.${styles.footCrown}`),
        { y: 0, yPercent: 16 },
        { y: 0, yPercent: -6, ease: 'none', scrollTrigger: { trigger: credits, start: 'top bottom', end: 'bottom bottom', scrub: true } },
      )
      // ENTRY · the line wordmark rises letter by letter through its blades (sinks back if scrolled away up)
      ScrollTrigger.create({
        trigger: credits,
        start: 'top 75%',
        onEnter: () => setFootLogoOn(true),
        onLeaveBack: () => setFootLogoOn(false),
      })
    }

    const ctx = deferredContext([opening, measureStage, contactAndClose], el)

    return () => ctx.revert()
  }, [])

  const [value, label, unit] = MEASURES[det]

  return (
    <section ref={root} id="bio" className={styles.bio} aria-label="Bio">
      {/* 1 · opening */}
      <div className={styles.open}>
        <div className={styles.photo}>
          <Photo photo={bio.photo} sizes="(max-width: 900px) 100vw, 45vw" />
        </div>
        <div className={styles.text}>
          <div className={styles.textHead}>
            <span className={styles.kicker}>{bio.kicker}</span>
            <h2 className={styles.logo} aria-label="Marlon Mello">
              <span className={styles.logoRow}>
                <BladeLogo variant="stacked" shown={openLogoOn} />
              </span>
            </h2>
            <span className={styles.aside}>{bio.aside}</span>
          </div>
          {/* read once as a sentence; the dim words that light up on scroll are decoration */}
          <p className={styles.para}>
            <span className={styles.sr}>{WORDS.map((w) => w.text).join(' ')}</span>
            <span aria-hidden="true">
              {WORDS.map((w, i) => (
                <span key={i}>
                  <span className={`${styles.w} ${w.hot ? styles.hot : ''}`}>{w.text}</span>{' '}
                </span>
              ))}
            </span>
          </p>
          <ul className={styles.facts}>
            {FACTS.map((f) => (
              <li key={f.label}>
                <span className={styles.factLine} aria-hidden="true" />
                <div className={styles.fact}>
                  <span className={styles.factK}>{f.label}</span>
                  <span className={styles.factV}>
                    {f.value}
                    {f.note && <small>{f.note}</small>}
                  </span>
                </div>
              </li>
            ))}
          </ul>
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
          {unit && labelOn && <span key={det} className={styles.measUnit}>{unit}</span>}
          {/* vertical rail between the TOP and BASE rules; the cursor (tick + reading) runs down it */}
          <div className={styles.measHud}>
            <div className={styles.rail}>
              {MEASURES.map((_, i) => (
                <i key={i} style={{ top: `${railPos(i)}%` }} />
              ))}
              <div className={styles.measCursor}>
                <span className={styles.measTick} />
                <div className={styles.read}>
                  <span className={styles.n}>{`${pad2(det + 1)} / ${pad2(MEASURES.length)}`}</span>
                  {/* key: each change remounts the label and replays the stamp */}
                  <span key={det} className={styles.k}>{label}</span>
                </div>
              </div>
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
          {LEDGER.map(([k, v, alt]) => (
            <div key={k} className={styles.ledRow}>
              <dt className={styles.ledK}>{k}</dt>
              <dd className={styles.ledV}>
                <CountUp value={v} />
                {alt && <small className={styles.ledAlt}>{alt}</small>}
              </dd>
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
          <a className={`${styles.composite} ${btn.wipe}`} href={site.compositeHref} download>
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
        <BladeLogo variant="line" shown={footLogoOn} label="Marlon Mello" className={styles.footLogo} duration={1.8} />
        {/* the signature writes itself, stroke by stroke (brand rule: here, at the close) */}
        <Signature draw={signOn} className={styles.sig} duration={2} />
        <div className={styles.legalRow}>
          <div className={styles.legal}>
            <p>
              Credits · {CREDITS.length ? CREDITS.map((c) => `Photography: ${c}`).join(' · ') : bio.creditsFallback}
              {CREDITS.length > 0 && SOME_UNCREDITED && ` · ${bio.creditsPartial}`}
            </p>
            <p>{bio.privacy}</p>
          </div>
          {/* smooth scroll back to the Home (SmoothScrollProvider handles data-to) */}
          <a className={`${styles.toTop} ${btn.wipe}`} href="#home" data-to="#home">
            {bio.backToTop} <i aria-hidden="true">↑</i>
          </a>
        </div>
      </footer>
    </section>
  )
}
