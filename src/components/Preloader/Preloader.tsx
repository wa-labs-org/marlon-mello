import { useLayoutEffect } from 'react'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { useSmoothScroll } from '../../hooks/useSmoothScroll'
import { useStage } from '../../hooks/useStage'
import { LETTERS, bladePoints, glyphShift } from './markup'

/**
 * Opening loader — inspired by the Wa Labs preloader (corners, real progress, giant counter, 4px bar).
 * Its DOM is static in index.html (markup.ts, injected by vite.config.ts) so it paints before the JS;
 * this component only drives it and renders nothing.
 *
 * The logo: each letter of the stacked wordmark rises through a slanted blade mask, in reading order,
 * as the page really loads. At 100 the crown stamps, an orange cut runs along the page diagonal and
 * the screen splits in two along it (the logo cut with it), revealing Home; Home's intro starts there.
 *
 * full  = first visit (letters follow the progress, ≥ 2.4s)
 * quick = already seen in this session, or arriving on a /#section link (logo already set, ≥ 0.8s)
 * Reduced motion: hidden by CSS, removed here (CLAUDE.md: no curtain).
 */
type Mode = 'full' | 'quick'

const SEEN_KEY = 'mm-loader-seen'
const MIN_DURATION = { full: 2400, quick: 800 } as const
const MAX_DURATION = 8000 // ceiling: then force 100
const HOLD = 0.35 // s at 100 before the cut
const OVERLAP = 2.2 // how many letters are moving at once
const N = LETTERS.length

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

function readMode(): Mode {
  // a link straight to a part of the page (/#bio, /#book…: sent by Marlon): no full opening to sit through
  if (/^#[\w-]/.test(location.hash)) return 'quick'
  try {
    if (sessionStorage.getItem(SEEN_KEY)) return 'quick'
  } catch {
    /* storage blocked: first visit */
  }
  return 'full'
}

/** What counts as really loaded. Each task is an equal share of the progress. */
function loadingTasks(): Promise<unknown>[] {
  const hero = document.querySelector<HTMLImageElement>('#home img')
  return [
    document.fonts?.ready ?? Promise.resolve(),
    hero ? (hero.complete ? Promise.resolve() : hero.decode().catch(() => {})) : Promise.resolve(),
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise((r) => window.addEventListener('load', r, { once: true })),
  ]
}

/** The parts of one sheet of the static loader. */
function partsOf(sheet: HTMLElement) {
  const clips: SVGPolygonElement[] = []
  const glyphs: SVGPathElement[] = []
  sheet.querySelectorAll<SVGPolygonElement>('[data-pl-clip]').forEach((n) => { clips[Number(n.dataset.plClip)] = n })
  sheet.querySelectorAll<SVGPathElement>('[data-pl-glyph]').forEach((n) => { glyphs[Number(n.dataset.plGlyph)] = n })
  return {
    sheet,
    crown: sheet.querySelector<HTMLElement>('[data-pl-crown]'),
    strips: [...sheet.querySelectorAll<HTMLElement>('[data-pl-strip]')],
    bar: sheet.querySelector<HTMLElement>('[data-pl-bar]'),
    clips,
    glyphs,
  }
}
type Parts = ReturnType<typeof partsOf>

function drawLogo(s: Parts, p: number) {
  LETTERS.forEach((l, i) => {
    const e = easeOut(clamp01((p * (N - 1 + OVERLAP) - i) / OVERLAP))
    s.clips[i]?.setAttribute('points', bladePoints(l, e))
    s.glyphs[i]?.setAttribute('transform', glyphShift(l, e)) // the letter rises inside its mask
  })
}

function drawCount(s: Parts, n: number, v: number) {
  // odometer: digits are painted once, only their strips move (the counter never becomes the LCP)
  const text = String(n).padStart(3, '0')
  s.strips.forEach((st, i) => { st.style.transform = `translateY(${-Number(text[i])}em)` })
  if (s.bar) s.bar.style.transform = `scaleX(${v / 100})`
}

export function Preloader() {
  const { lock, unlock } = useSmoothScroll()
  const { playIntro } = useStage()

  useLayoutEffect(() => {
    const el = document.getElementById('preloader')
    if (!el) return
    if (prefersReducedMotion()) {
      el.remove()
      return
    }
    const [sa, sb] = [...el.querySelectorAll<HTMLElement>('[data-pl-sheet]')].map(partsOf)
    const cut = el.querySelector<SVGPathElement>('[data-pl-cut]')
    if (!sa || !sb || !cut) return

    let locked = true
    const release = () => {
      if (!locked) return
      locked = false
      unlock()
    }
    lock()
    window.scrollTo(0, 0)
    el.style.removeProperty('display')

    const mode = readMode()
    const full = mode === 'full'
    // the second sheet stays hidden until the split: only the first one is drawn while loading
    drawLogo(sa, full ? 0 : 1)
    if (!full) gsap.set(sa.crown, { autoAlpha: 1 })

    // ----- real progress (Wa Labs rule): tasks settle, the counter chases with easing -----
    const tasks = loadingTasks()
    let settled = 0
    const start = performance.now()
    let lastSettle = start
    tasks.forEach((t) => t.finally(() => { settled++; lastSettle = performance.now() }))
    const target = (now: number) => {
      const elapsed = now - start
      let real: number
      if (elapsed >= MAX_DURATION || settled >= tasks.length) real = 100
      else real = ((settled + 0.9 * (1 - Math.exp(-(now - lastSettle) / 1200))) / tasks.length) * 100
      return Math.min(real, (elapsed / MIN_DURATION[mode]) * 100)
    }

    let shown = 0
    let last = -1
    const render = (v: number) => {
      const n = Math.floor(v)
      if (n !== last) {
        last = n
        el.setAttribute('aria-valuenow', String(n))
      }
      drawCount(sa, n, v)
      if (full) drawLogo(sa, v / 100)
    }

    let raf = 0
    const ctx = gsap.context(() => {})

    const exit = () => ctx.add(() => {
      try { sessionStorage.setItem(SEEN_KEY, '1') } catch { /* no storage */ }
      const w = window.innerWidth, h = window.innerHeight
      // the page diagonal (same as DiagonalLine): (w/2 − h/2, h) → (w/2 + h/2, 0)
      const x1 = w / 2 - h / 2, x2 = w / 2 + h / 2
      cut.setAttribute('d', `M${x1} ${h} L${x2} 0`)
      const len = Math.hypot(x2 - x1, h)
      const away = (w + h) / 2 // far enough for every corner to leave the screen

      const tl = gsap.timeline()
      if (full) tl.fromTo(sa.crown, { autoAlpha: 0, y: 14, scale: 1.08 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, ease: 'expo.out' })
      tl.fromTo(cut, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: 'expo.inOut' }, full ? HOLD : 0.1)
        .add(() => {
          // split along the cut: the second sheet takes the lower-right half, in the final state
          drawLogo(sb, 1)
          drawCount(sb, 100, 100)
          gsap.set(sb.crown, { autoAlpha: 1 })
          sa.sheet.style.clipPath = `polygon(0 0, ${x2}px 0, ${x1}px ${h}px, 0 ${h}px)`
          sb.sheet.style.clipPath = `polygon(${x2}px 0, ${w}px 0, ${w}px ${h}px, ${x1}px ${h}px)`
          sb.sheet.style.visibility = 'visible'
        })
        .to(cut, { opacity: 0, duration: 0.3 }, '>')
        .addLabel('split', '<')
        .to(sa.sheet, { x: -away, y: -away, duration: 1.1, ease: 'expo.inOut' }, 'split')
        .to(sb.sheet, { x: away, y: away, duration: 1.1, ease: 'expo.inOut' }, 'split')
        .add(playIntro, 'split+=0.25')
        .add(release, 'split+=0.7')
        .set(el, { display: 'none' }, 'split+=1.15')
    })

    const tick = (now: number) => {
      const gap = target(Math.max(now, start)) - shown
      // chase the target, never go back; a minimum step avoids a stall at 98–99
      if (gap > 0) shown += Math.min(gap, Math.max(gap * 0.12, 0.5))
      render(shown)
      if (shown >= 100) { exit(); return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      // back to the static first state (StrictMode mounts twice in dev)
      cancelAnimationFrame(raf)
      ctx.revert()
      for (const s of [sa, sb]) {
        s.sheet.style.removeProperty('clip-path')
        drawLogo(s, 0)
        drawCount(s, 0, 0)
      }
      sb.sheet.style.removeProperty('visibility')
      el.setAttribute('aria-valuenow', '0')
      release()
    }
  }, [lock, unlock, playIntro])

  return null
}
