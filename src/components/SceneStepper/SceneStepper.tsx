import { useEffect } from 'react'
import { useSmoothScroll } from '../../hooks/useSmoothScroll'
import { collectStops } from '../../lib/scrollStops'

/** in-out, so the scene is seen travelling (the brand ease-out would jump most of the way at once) */
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const LINE = 16 // px per line when the wheel reports lines (Firefox)
/** a wheel pause this long ends a gesture (trackpad inertia keeps firing events after the fingers lift) */
const QUIET = 140
const THRESHOLD = 24 // px of wheel before a gesture counts

/**
 * One gesture, one scene: wheel, PageUp/PageDown, Space and the arrow keys glide to the next stop
 * (src/lib/scrollStops.ts) instead of scrolling freely; the scroll scenes play during the glide.
 * Desktop wheels and keyboards only (touch scrolls natively). Off whenever Lenis is stopped
 * (preloader, Book, photo viewer) and with reduced motion (no Lenis).
 */
export function SceneStepper() {
  const { lenis } = useSmoothScroll()

  useEffect(() => {
    if (!lenis) return
    let gliding = false
    let lastWheel = 0
    let acc = 0
    let armed = true // false until the previous gesture's wheel events have stopped

    const go = (dir: 1 | -1) => {
      const y = lenis.targetScroll
      const stops = collectStops(lenis.limit)
      const next = dir > 0 ? stops.find((s) => s > y + 4) : [...stops].reverse().find((s) => s < y - 4)
      if (next === undefined) return
      const screens = Math.abs(next - y) / window.innerHeight
      gliding = true
      armed = false
      lenis.scrollTo(next, {
        duration: Math.min(Math.max(0.7 + screens * 0.22, 0.9), 1.9),
        easing: inOut,
        lock: true,
        onComplete: () => { gliding = false },
      })
    }

    const blocked = (t: EventTarget | null) =>
      lenis.isStopped || (t instanceof Element && !!t.closest('[data-lenis-prevent], [data-lenis-prevent-wheel], [role="dialog"]'))

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || blocked(e.target)) return // pinch zoom, overlays: leave alone
      const dy = e.deltaMode === 1 ? e.deltaY * LINE : e.deltaY
      if (Math.abs(e.deltaX) > Math.abs(dy)) return // sideways trackpad swipe
      // ours: Lenis (listening on window, bubble phase) never sees it
      e.preventDefault()
      e.stopPropagation()
      const now = performance.now()
      const gap = now - lastWheel
      lastWheel = now
      if (gap > QUIET) { armed = true; acc = 0 }
      if (gliding || !armed) return
      acc += dy
      if (Math.abs(acc) < THRESHOLD) return
      go(acc > 0 ? 1 : -1)
      acc = 0
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || blocked(e.target)) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      let dir: 1 | -1 | 0 = 0
      if (e.key === 'PageDown' || e.key === 'ArrowDown') dir = 1
      else if (e.key === 'PageUp' || e.key === 'ArrowUp') dir = -1
      else if (e.key === ' ') {
        if (t && /^(BUTTON|A|SUMMARY)$/.test(t.tagName)) return // Space activates the control
        dir = e.shiftKey ? -1 : 1
      }
      if (!dir) return
      e.preventDefault()
      if (!gliding) go(dir)
    }

    window.addEventListener('wheel', onWheel, { capture: true, passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('wheel', onWheel, { capture: true })
      window.removeEventListener('keydown', onKey)
    }
  }, [lenis])

  return null
}
