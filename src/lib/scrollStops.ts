/**
 * Scroll stops ("quadros"): where one wheel / key gesture lands (SceneStepper).
 * Each section registers a function that measures its stops from the DOM at call time, so pins,
 * resizes and lazy sections are always current. Page coordinates (window scroll, as Lenis uses).
 *
 * passages: ranges travelled in one gesture (a pinned reel, the Portal). Anywhere else, a gap longer
 * than a screen gets extra stops, so no content is ever skipped.
 */
export interface StopSet {
  stops: number[]
  passages?: [number, number][]
}
type StopsFn = () => StopSet

const registry = new Set<StopsFn>()

export function registerStops(fn: StopsFn) {
  registry.add(fn)
  return () => { registry.delete(fn) }
}

/** Element's top in page coordinates */
export const pageTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY

export function collectStops(limit: number): number[] {
  const vh = window.innerHeight
  const raw: number[] = [0, limit]
  const passages: [number, number][] = []
  registry.forEach((fn) => {
    const s = fn()
    raw.push(...s.stops)
    if (s.passages) passages.push(...s.passages)
  })
  const sorted = raw
    .map((y) => Math.round(Math.min(Math.max(y, 0), limit)))
    .sort((a, b) => a - b)
    .filter((y, i, a) => i === 0 || y - a[i - 1] > vh * 0.2) // near-duplicates collapse
  // fill long free gaps (not inside a passage) so every screen of content gets a stop
  const inPassage = (a: number, b: number) => passages.some(([p, q]) => a >= p - 2 && b <= q + 2)
  const out: number[] = []
  sorted.forEach((y, i) => {
    out.push(y)
    const next = sorted[i + 1]
    if (next === undefined || next - y <= vh * 1.05 || inPassage(y, next)) return
    const n = Math.ceil((next - y) / (vh * 0.85))
    for (let k = 1; k < n; k++) out.push(Math.round(y + ((next - y) * k) / n))
  })
  return out
}
