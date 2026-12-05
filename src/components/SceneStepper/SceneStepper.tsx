import { useEffect } from 'react'
import { useSmoothScroll } from '../../hooks/useSmoothScroll'
import { collectStops } from '../../lib/scrollStops'

/** in-out, so the scene is seen travelling (the brand ease-out would jump most of the way at once) */
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const LINE = 16 // px per line when the wheel reports lines (Firefox)
/** a wheel pause this long ends a gesture (trackpad inertia keeps firing events after the fingers lift) */
const QUIET = 140
const THRESHOLD = 24 // px of wheel before a gesture counts
/** a mouse-wheel notch: always a new intent, even with no pause (people keep rolling) */
const NOTCH = 50

/**
 * One gesture, one scene: wheel, PageUp/PageDown, Space and the arrow keys glide to the next stop
 * (src/lib/scrollStops.ts) instead of scrolling freely; the scroll scenes play during the glide.
 * Keeping the wheel rolling keeps stepping (each notch after a glide is a new intent); a trackpad
 * flick's inertia tail is one gesture.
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
    let armed = true // false until a new intent is seen after the last glide
    let recent: number[] = [] // last |deltas| of the current stream
    let guard = 0
    const done = () => { gliding = false; clearTimeout(guard) }

    // stops measured at most every 250 ms (wheel events come at 60 Hz)
    let cache = { at: -1e9, stops: [] as number[], free: [] as [number, number][] }
    const read = () => {
      const now = performance.now()
      if (now - cache.at > 250) cache = { at: now, ...collectStops(lenis.limit) }
      return cache
    }
    const nextStop = (dir: 1 | -1, y: number) => {
      const { stops } = read()
      return dir > 0 ? stops.find((s) => s > y + 4) : [...stops].reverse().find((s) => s < y - 4)
    }
    /** normal scroll here: inside a free range, or the next stop lies across one (never glide over it) */
    const isFree = (dir: 1 | -1) => {
      const y = lenis.targetScroll
      const { free } = read()
      if (free.some(([a, b]) => y > a + 2 && y < b - 2)) return true
      const next = nextStop(dir, y) ?? (dir > 0 ? lenis.limit : 0)
      const [lo, hi] = dir > 0 ? [y, next] : [next, y]
      return free.some(([a, b]) => a < hi - 2 && b > lo + 2)
    }

    const go = (dir: 1 | -1) => {
      const y = lenis.targetScroll
      const next = nextStop(dir, y)
      if (next === undefined || lenis.isStopped || lenis.isLocked) return
      const screens = Math.abs(next - y) / window.innerHeight
      const duration = Math.min(Math.max(0.7 + screens * 0.22, 0.9), 1.9)
      gliding = true
      armed = false
      // Lenis drops a glide without onComplete if something resets it (stop/start, middle click): never stay stuck
      clearTimeout(guard)
      guard = window.setTimeout(done, duration * 1000 + 400)
      lenis.scrollTo(next, { duration, easing: inOut, lock: true, onComplete: done })
    }

    const blocked = (t: EventTarget | null) =>
      lenis.isStopped || (t instanceof Element && !!t.closest('[data-lenis-prevent], [data-lenis-prevent-wheel], [role="dialog"]'))

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || blocked(e.target)) return // pinch zoom, overlays: leave alone
      const dy = e.deltaMode === 1 ? e.deltaY * LINE : e.deltaY
      if (Math.abs(e.deltaX) > Math.abs(dy)) return // sideways trackpad swipe
      if (!gliding && dy !== 0 && isFree(dy > 0 ? 1 : -1)) { acc = 0; return } // Lenis scrolls it normally
      // ours: Lenis (listening on window, bubble phase) never sees it
      e.preventDefault()
      e.stopPropagation()
      const now = performance.now()
      const gap = now - lastWheel
      lastWheel = now
      const mag = Math.abs(dy)
      if (gap > QUIET) { recent = []; acc = 0 }
      // a new intent: after a pause, a wheel notch, or a stream that speeds up again
      // (an inertia tail only decays, so it never re-arms)
      const peak = Math.max(0, ...recent.slice(-3))
      const intent = gap > QUIET || mag >= NOTCH || (mag > 12 && mag > peak * 1.5)
      recent.push(mag)
      if (recent.length > 6) recent.shift()
      if (gliding) return
      if (intent) armed = true
      if (!armed) return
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
      if (!dir || (!gliding && isFree(dir))) return // native keys in a free range
      e.preventDefault()
      if (!gliding) go(dir)
    }

    window.addEventListener('wheel', onWheel, { capture: true, passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(guard)
      window.removeEventListener('wheel', onWheel, { capture: true })
      window.removeEventListener('keydown', onKey)
    }
  }, [lenis])

  return null
}
