/**
 * Scroll stops ("quadros"): where one wheel / key gesture lands (SceneStepper).
 * Each section registers a function that measures its stops from the DOM at call time, so pins,
 * resizes and lazy sections are always current. Page coordinates (window scroll, as Lenis uses).
 *
 * passages: ranges travelled in one gesture (a pinned reel). Anywhere else, a gap longer
 * than a screen gets extra stops, so no content is ever skipped.
 * free: ranges where the stepper steps aside and the page scrolls normally (the Portal).
 */
export interface StopSet {
  stops: number[]
  passages?: [number, number][]
  free?: [number, number][]
}
type StopsFn = () => StopSet

const registry = new Set<StopsFn>()

export function registerStops(fn: StopsFn) {
  registry.add(fn)
  return () => { registry.delete(fn) }
}

/** Element's top in page coordinates */
export const pageTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY

/** Element's top in page coordinates from layout (offsetTop chain): ignores transforms, for animated rows */
export function layoutTop(el: HTMLElement) {
  let y = 0
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop
  return y
}

export function collectStops(limit: number): { stops: number[]; free: [number, number][] } {
  const vh = window.innerHeight
  const raw: number[] = [0, limit]
  const passages: [number, number][] = []
  const free: [number, number][] = []
  registry.forEach((fn) => {
    const s = fn()
    raw.push(...s.stops)
    if (s.passages) passages.push(...s.passages)
    // a free range is never filled with stops either
    if (s.free) { free.push(...s.free); passages.push(...s.free) }
  })
  const sorted = raw
    .map((y) => Math.round(Math.min(Math.max(y, 0), limit)))
    .sort((a, b) => a - b)
    .filter((y, i, a) => i === 0 || y - a[i - 1] > 40) // near-duplicates collapse (stops can be close: Timeline rows)
  // passages that touch merge, so two scenes back to back read as one stretch
  const merged: [number, number][] = []
  passages
    .slice()
    .sort((a, b) => a[0] - b[0])
    .forEach(([p, q]) => {
      const last = merged[merged.length - 1]
      if (last && p <= last[1] + 4) last[1] = Math.max(last[1], q)
      else merged.push([p, q])
    })
  // fill long free gaps (not inside a passage) so every screen of content gets a stop
  const inPassage = (a: number, b: number) => merged.some(([p, q]) => a >= p - 4 && b <= q + 4)
  const out: number[] = []
  sorted.forEach((y, i) => {
    out.push(y)
    const next = sorted[i + 1]
    if (next === undefined || next - y <= vh * 1.05 || inPassage(y, next)) return
    const n = Math.ceil((next - y) / (vh * 0.85))
    for (let k = 1; k < n; k++) out.push(Math.round(y + ((next - y) * k) / n))
  })
  return { stops: out.filter((y) => !free.some(([a, b]) => y > a + 4 && y < b - 4)), free }
}
