import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { site, type Film, type Photo as PhotoData } from '../../content/site'
import { useSmoothScroll } from '../../hooks/useSmoothScroll'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { Photo } from '../Photo/Photo'
import styles from './Book.module.css'

const { book } = site
type Filter = keyof typeof book.filters
type Tile = { kind: 'photo'; photo: PhotoData; caption: string } | { kind: 'film'; film: Film; caption: string }

const TILES: Tile[] = book.items.map((it): Tile => ({ kind: 'photo', photo: it.photo, caption: it.caption }))
// films interleaved in "All" (4th tile, then every 7th), not parked at the end
book.films.forEach((f, k) => TILES.splice(Math.min(3 + k * 7, TILES.length), 0, { kind: 'film', film: f, caption: f.title }))
const FILTERS = (Object.keys(book.filters) as Filter[]).filter((f) => f === 'all' || TILES.some((t) => matches(t, f)))

function matches(t: Tile, f: Filter) {
  if (f === 'all') return true
  if (f === 'film') return t.kind === 'film'
  return t.kind === 'photo' && t.photo.kind === f
}
const credit = (t: Tile) => (t.kind === 'photo' ? t.photo.credit : t.film.credit)
const pad2 = (n: number) => String(n).padStart(2, '0')
const ratio = (t: Tile) => (t.kind === 'photo' ? (t.photo.height ?? 4) / (t.photo.width ?? 3) : t.film.height / t.film.width)
/* masonry that keeps the reading order: each tile goes to the shortest column (heights from the known ratios) */
function columns(list: Tile[], n: number) {
  const cols: { t: Tile; i: number }[][] = Array.from({ length: n }, () => [])
  const h = new Array(n).fill(0)
  list.forEach((t, i) => {
    const c = h.indexOf(Math.min(...h))
    cols[c].push({ t, i })
    h[c] += ratio(t) + 0.12 // + caption
  })
  return cols
}
const colCount = () => (window.innerWidth <= 640 ? 2 : window.innerWidth <= 1100 ? 3 : 4)
const HASH = '#book'
/** React sets the muted property but never the attribute, and Safari only autoplays with the attribute */
const autoplay = (v: HTMLVideoElement | null) => {
  if (!v) return
  v.muted = true
  v.setAttribute('muted', '')
  v.play().catch(() => {})
}
const GRID_SIZES = '(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 25vw'

/**
 * The full book: a gallery over the page, opened by any link to #book (Home nav, Highlights intro)
 * or by landing on /#book (a link bookers can be sent). Filters by kind, a viewer with ←/→, swipe and Esc.
 * The page behind stays put (scroll lock); the overlay scrolls natively (data-lenis-prevent).
 */
export function Book() {
  const { lock, unlock } = useSmoothScroll()
  const [open, setOpen] = useState(() => location.hash === HASH) // landed on /#book
  const [filter, setFilter] = useState<Filter>('all')
  const [view, setView] = useState<number | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const pushed = useRef(false)
  const closing = useRef(false)

  const list = useMemo(() => TILES.filter((t) => matches(t, filter)), [filter])
  const [nCols, setNCols] = useState(colCount)
  useEffect(() => {
    const onResize = () => setNCols(colCount())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  const cols = useMemo(() => columns(list, nCols), [list, nCols])

  /* ---------- open / close, kept in sync with the #book hash ---------- */
  const show = useCallback((push: boolean) => {
    opener.current = document.activeElement as HTMLElement | null
    if (push) {
      history.pushState({ book: true }, '', HASH)
      pushed.current = true
    }
    setOpen(true)
  }, [])

  const finish = useCallback(() => {
    closing.current = false
    setOpen(false)
    setView(null)
    opener.current?.focus?.({ preventScroll: true })
  }, [])

  const hide = useCallback(
    (fromHistory = false) => {
      if (closing.current) return
      closing.current = true
      if (!fromHistory) {
        if (pushed.current) history.back()
        else history.replaceState(null, '', location.pathname + location.search)
      }
      pushed.current = false
      const el = root.current
      if (!el || prefersReducedMotion()) return finish()
      gsap.to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.6, ease: 'power3.in', onComplete: finish })
    },
    [finish],
  )

  // any <a href="#book"> opens it (capture: before the smooth-scroll handler of data-to links)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href="#book"]')
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return
      e.preventDefault()
      e.stopPropagation()
      show(true)
    }
    const onPop = () => {
      if (location.hash === HASH) show(false)
      else hide(true)
    }
    document.addEventListener('click', onClick, true)
    window.addEventListener('popstate', onPop)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('popstate', onPop)
    }
  }, [show, hide])

  // scroll lock + entrance while open
  useLayoutEffect(() => {
    if (!open) return
    const el = root.current
    lock()
    const html = document.documentElement
    const prevOverflow = html.style.overflow
    html.style.overflow = 'hidden' // native scroll (reduced motion) has no Lenis to stop
    closeBtn.current?.focus({ preventScroll: true })
    const ctx = gsap.context(() => {
      if (!el || prefersReducedMotion()) return
      gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.out' })
      gsap.fromTo(`.${styles.head} > *`, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06, delay: 0.25 })
    }, el ?? undefined)
    return () => {
      ctx.revert()
      html.style.overflow = prevOverflow
      unlock()
    }
  }, [open, lock, unlock])

  // tiles rise in on open and on every filter change
  useLayoutEffect(() => {
    const el = root.current
    if (!open || !el || prefersReducedMotion()) return
    el.scrollTop = 0
    const ctx = gsap.context(() => {
      gsap.fromTo(
        `.${styles.tile}`,
        { y: 60, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', stagger: { each: 0.04, from: 'start' }, delay: 0.15 },
      )
    }, el)
    return () => ctx.revert()
  }, [open, filter])

  const step = (d: number) => setView((v) => (v === null ? v : (v + d + list.length) % list.length))

  /* ---------- keyboard: Esc, arrows, Tab stays inside ---------- */
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (view !== null) setView(null)
        else hide()
      } else if (view !== null && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault()
        step(e.key === 'ArrowRight' ? 1 : -1)
      } else if (e.key === 'Tab' && root.current) {
        const scope = root.current.querySelector<HTMLElement>(`.${styles.viewer}`) ?? root.current
        const f = [...scope.querySelectorAll<HTMLElement>('button, a[href], video[controls]')].filter((n) => n.offsetParent !== null)
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // swipe in the viewer
  const touch = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') touch.current = { x: e.clientX, y: e.clientY } }
  const onPointerUp = (e: React.PointerEvent) => {
    const t = touch.current
    touch.current = null
    if (!t) return
    const dx = e.clientX - t.x, dy = e.clientY - t.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1)
  }

  if (!open) return null
  const current = view !== null ? list[view] : null
  const count = (f: Filter) => TILES.filter((t) => matches(t, f)).length

  return (
    <div
      ref={root}
      id="book"
      className={styles.book}
      role="dialog"
      aria-modal="true"
      aria-label={book.title}
      data-lenis-prevent
    >
      <header className={styles.head}>
        <div className={styles.titleRow}>
          <img className={styles.crown} src="/brand/crown-blood.svg" alt="" width={44} height={31} />
          <h2 className={styles.title}>{book.title}</h2>
          <span className={styles.count}>{pad2(list.length)}</span>
        </div>
        <button ref={closeBtn} type="button" className={styles.close} onClick={() => hide()}>
          {book.close} <i aria-hidden="true">✕</i>
        </button>
        <div className={styles.filters} role="group" aria-label="Filter">
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {book.filters[f]} <sup>{pad2(count(f))}</sup>
            </button>
          ))}
        </div>
      </header>

      <div className={styles.grid}>
        {cols.map((col, c) => (
          <ul key={c} className={styles.col}>
            {col.map(({ t, i }) => (
              <li key={t.kind === 'photo' ? t.photo.src : t.film.src} className={styles.tile}>
                <button type="button" className={styles.open} onClick={() => setView(i)} aria-label={`${t.caption} · ${i + 1} / ${list.length}`}>
                  {t.kind === 'photo' ? (
                    <Photo photo={t.photo} sizes={GRID_SIZES} />
                  ) : (
                    <>
                      <img src={t.film.poster} alt="" width={t.film.width} height={t.film.height} loading="lazy" decoding="async" />
                      <span className={styles.play} aria-hidden="true">▶ {book.filters.film}</span>
                    </>
                  )}
                </button>
                <p className={styles.cap}>
                  <span className={styles.idx}>{pad2(i + 1)}</span> {t.caption}
                </p>
              </li>
            ))}
          </ul>
        ))}
      </div>

      {current && view !== null && (
        <div className={styles.viewer} role="dialog" aria-modal="true" aria-label={current.caption} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
          <div className={styles.vTop}>
            <span>{`${pad2(view + 1)} / ${pad2(list.length)}`}</span>
            <button type="button" className={styles.close} onClick={() => setView(null)} autoFocus>
              {book.close} <i aria-hidden="true">✕</i>
            </button>
          </div>
          <div className={styles.stage}>
            {current.kind === 'photo' ? (
              <Photo key={current.photo.src} photo={current.photo} sizes="100vw" loading="eager" className={styles.media} />
            ) : (
              <video
                key={current.film.src}
                ref={autoplay}
                className={styles.media}
                src={current.film.src}
                poster={current.film.poster}
                width={current.film.width}
                height={current.film.height}
                controls
                autoPlay
                muted
                loop
                playsInline
              />
            )}
          </div>
          <button type="button" className={`${styles.nav} ${styles.prev}`} onClick={() => step(-1)} aria-label={book.prev}>←</button>
          <button type="button" className={`${styles.nav} ${styles.next}`} onClick={() => step(1)} aria-label={book.next}>→</button>
          <p className={styles.vCap}>
            {current.caption}
            {credit(current) && <span> · {credit(current)}</span>}
          </p>
        </div>
      )}
    </div>
  )
}
