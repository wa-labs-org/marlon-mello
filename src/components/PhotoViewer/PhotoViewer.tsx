import { useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { site, type Photo as PhotoData } from '../../content/site'
import { useSmoothScroll } from '../../hooks/useSmoothScroll'
import { Photo } from '../Photo/Photo'
import book from '../Book/Book.module.css'
import btn from '../../styles/buttons.module.css'
import styles from './PhotoViewer.module.css'

export interface ViewerItem {
  photo: PhotoData
  caption: string
}

interface Props {
  items: ViewerItem[]
  /** null = closed */
  index: number | null
  onIndex: (i: number | null) => void
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/**
 * A photo at full size, over the page: the Book's viewer look (same classes), without the Book.
 * ←/→, swipe and Esc; locks the page scroll; focus stays inside and returns to the frame on close.
 */
export function PhotoViewer({ items, index, onIndex }: Props) {
  const { lock, unlock } = useSmoothScroll()
  const root = useRef<HTMLDivElement>(null)
  const open = index !== null
  const { close, prev, next } = site.book

  // scroll lock, focus in and back out
  useLayoutEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    lock()
    const html = document.documentElement
    const prevOverflow = html.style.overflow
    html.style.overflow = 'hidden' // native scroll (reduced motion) has no Lenis to stop
    root.current?.querySelector<HTMLElement>(`.${book.close}`)?.focus({ preventScroll: true })
    return () => {
      html.style.overflow = prevOverflow
      unlock()
      opener?.focus({ preventScroll: true })
    }
  }, [open, lock, unlock])

  const step = (d: number) => index !== null && onIndex((index + d + items.length) % items.length)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onIndex(null) }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1) }
      else if (e.key === 'Tab' && root.current) {
        const f = [...root.current.querySelectorAll<HTMLElement>('button')]
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // swipe on touch
  const touch = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') touch.current = { x: e.clientX, y: e.clientY } }
  const onPointerUp = (e: React.PointerEvent) => {
    const t = touch.current
    touch.current = null
    if (!t) return
    const dx = e.clientX - t.x, dy = e.clientY - t.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1)
  }

  if (index === null) return null
  const cur = items[index]
  return createPortal(
    <div
      ref={root}
      className={`${book.viewer} ${styles.layer}`}
      role="dialog"
      aria-modal="true"
      aria-label={cur.caption}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      data-lenis-prevent
    >
      <div className={book.vTop}>
        <span>{`${pad2(index + 1)} / ${pad2(items.length)}`}</span>
        <button type="button" className={`${book.close} ${btn.wipe}`} onClick={() => onIndex(null)}>
          {close} <i aria-hidden="true">✕</i>
        </button>
      </div>
      <div className={book.stage} onClick={(e) => { if (e.target === e.currentTarget) onIndex(null) }}>
        {/* the largest file of the set: the browser picks it at 100vw */}
        <Photo key={cur.photo.src} photo={cur.photo} sizes="100vw" loading="eager" className={book.media} />
      </div>
      {items.length > 1 && (
        <>
          <button type="button" className={`${book.nav} ${book.prev} ${btn.wipe}`} onClick={() => step(-1)} aria-label={prev}>←</button>
          <button type="button" className={`${book.nav} ${book.next} ${btn.wipe}`} onClick={() => step(1)} aria-label={next}>→</button>
        </>
      )}
      <p className={book.vCap}>
        {cur.caption}
        {cur.photo.credit && <span> · {cur.photo.credit}</span>}
      </p>
    </div>,
    document.body,
  )
}
