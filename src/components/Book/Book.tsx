import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { site, type Film, type Photo as PhotoData } from '../../content/site'
import { useSmoothScroll } from '../../hooks/useSmoothScroll'
import { gsap, prefersReducedMotion } from '../../lib/motion'
import { Photo } from '../Photo/Photo'
import type { MasonryItem } from '../Masonry/Masonry'
import { imageEntry, photoUrl, srcSet } from '../../lib/images'
import styles from './Book.module.css'
import btn from '../../styles/buttons.module.css'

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
const tileId = (t: Tile) => (t.kind === 'photo' ? t.photo.src : t.film.src)
/** A tile's link name: the file name (/img/book/runway-forca.jpg → runway-forca, /video/film-forca.mp4 → film-forca) */
const slugOf = (t: Tile) => tileId(t).split('/').pop()!.replace(/\.[a-z0-9]+$/i, '')
/** #book → null, #book/<name> → that tile's index in "All" (null if unknown) */
const viewFromHash = () => {
  const m = /^#book\/([\w-]+)$/.exec(location.hash)
  if (!m) return null
  const i = TILES.findIndex((t) => slugOf(t) === m[1])
  return i >= 0 ? i : null
}
const isBookHash = () => /^#book(\/[\w-]+)?$/.test(location.hash)
/** A tile as a React Bits Masonry item: WebP srcset at the grid sizes, numbered caption, a badge on films. */
function toItem(t: Tile, i: number): MasonryItem {
  const title = `${pad2(i + 1)} · ${t.caption}`
  if (t.kind === 'film') {
    const f = t.film
    return { id: f.src, img: f.poster, width: f.width, height: f.height, title, badge: `▶ ${book.filters.film}` }
  }
  const p = t.photo
  const e = imageEntry(p.src)
  return {
    id: p.src,
    img: photoUrl(p.src, 800, 'jpg'),
    srcSet: e ? srcSet(e, 'webp') : undefined,
    sizes: GRID_SIZES,
    width: p.width ?? e?.width,
    height: p.height ?? e?.height,
    title,
    alt: p.alt,
  }
}
const colCount = () => (window.innerWidth <= 640 ? 2 : window.innerWidth <= 1100 ? 3 : 4)
const gapSize = () => (window.innerWidth <= 640 ? 10 : 16)
// only downloaded when the book opens (it is not part of the page's first load)
const Masonry = lazy(() => import('../Masonry/Masonry'))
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
 * or by landing on /#book (a link bookers can be sent), or /#book/<name> straight on one photo or film (the
 * viewer keeps the address on the item it shows; Share sends it). Filters by kind, a viewer with ←/→, swipe and Esc.
 * The page behind stays put (scroll lock); the overlay scrolls natively (data-lenis-prevent).
 */
export function Book() {
  const { lock, unlock } = useSmoothScroll()
  const [open, setOpen] = useState(isBookHash) // landed on /#book or /#book/<name>
  const [filter, setFilter] = useState<Filter>('all')
  const [view, setView] = useState<number | null>(viewFromHash)
  const [copiedFor, setCopiedFor] = useState<string | null>(null) // the link last copied (desktop Share)
  const root = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const pushed = useRef(false)
  const closing = useRef(false)

  const list = useMemo(() => TILES.filter((t) => matches(t, filter)), [filter])
  const [grid, setGrid] = useState(() => ({ cols: colCount(), gap: gapSize() }))
  useEffect(() => {
    const onResize = () => setGrid((g) => (g.cols === colCount() && g.gap === gapSize() ? g : { cols: colCount(), gap: gapSize() }))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  const items = useMemo(() => list.map(toItem), [list])
  const indexOf = useMemo(() => new Map(list.map((t, i) => [tileId(t), i])), [list])

  /* ---------- open / close, kept in sync with the #book hash ---------- */
  const show = useCallback((push: boolean, hash = HASH) => {
    opener.current = document.activeElement as HTMLElement | null
    if (push) {
      history.pushState({ book: true }, '', hash)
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
      const a = (e.target as Element | null)?.closest?.('a[href="#book"], a[href^="#book/"]')
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return
      e.preventDefault()
      e.stopPropagation()
      const href = a.getAttribute('href')!
      show(true, href)
      if (href !== HASH) { setFilter('all'); setView(viewFromHash()) }
    }
    const onPop = () => {
      if (isBookHash()) { show(false); setFilter('all'); setView(viewFromHash()) }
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

  // back to the top on every filter change (the Masonry animates the tiles itself)
  useLayoutEffect(() => {
    if (root.current) root.current.scrollTop = 0
  }, [filter])

  const step = (d: number) => setView((v) => (v === null ? v : (v + d + list.length) % list.length))

  // the address follows the viewer: #book/<name> on an item, #book on the grid (replace: Back still closes the book)
  const current = view !== null ? list[view] ?? null : null
  const hashNow = current ? `${HASH}/${slugOf(current)}` : HASH
  useEffect(() => {
    if (!open || closing.current || location.hash === hashNow) return
    history.replaceState(history.state, '', hashNow)
  }, [open, hashNow])

  // Share: the phone's share sheet (WhatsApp…), else copy the link
  const share = async () => {
    if (!current) return
    const url = location.origin + location.pathname + hashNow
    try {
      if (navigator.share) await navigator.share({ title: document.title, text: current.caption, url })
      else { await navigator.clipboard.writeText(url); setCopiedFor(hashNow) }
    } catch { /* share sheet dismissed, or no clipboard */ }
  }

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
        <button ref={closeBtn} type="button" className={`${styles.close} ${btn.wipe}`} onClick={() => hide()}>
          {book.close} <i aria-hidden="true">✕</i>
        </button>
        <div className={styles.filters} role="group" aria-label="Filter">
          {FILTERS.map((f) => (
            <button key={f} type="button" className={btn.wipe} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {book.filters[f]} <sup>{pad2(count(f))}</sup>
            </button>
          ))}
        </div>
      </header>

      <div className={styles.grid}>
        <Suspense fallback={null}>
          <Masonry
            items={items}
            columns={grid.cols}
            gap={grid.gap}
            radius={0}
            animateFrom="bottom"
            stagger={0.04}
            blurToFocus
            hoverEffect="zoom"
            captions="always"
            lightbox={false}
            draggable={false}
            onItemClick={(item) => setView(indexOf.get(String(item.id)) ?? 0)}
          />
        </Suspense>
      </div>

      {current && view !== null && (
        <div className={styles.viewer} role="dialog" aria-modal="true" aria-label={current.caption} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
          <div className={styles.vTop}>
            <span>{`${pad2(view + 1)} / ${pad2(list.length)}`}</span>
            <div className={styles.vActions}>
              <button type="button" className={`${styles.close} ${styles.share} ${btn.wipe}`} onClick={share} aria-live="polite">
                {copiedFor === hashNow ? book.copied : book.share} <i aria-hidden="true">↗</i>
              </button>
              <button type="button" className={`${styles.close} ${btn.wipe}`} onClick={() => setView(null)} autoFocus>
                {book.close} <i aria-hidden="true">✕</i>
              </button>
            </div>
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
          <button type="button" className={`${styles.nav} ${styles.prev} ${btn.wipe}`} onClick={() => step(-1)} aria-label={book.prev}>←</button>
          <button type="button" className={`${styles.nav} ${styles.next} ${btn.wipe}`} onClick={() => step(1)} aria-label={book.next}>→</button>
          <p className={styles.vCap}>
            {current.caption}
            {credit(current) && <span> · {credit(current)}</span>}
          </p>
        </div>
      )}
    </div>
  )
}
