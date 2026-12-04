import { ScrollTrigger } from './motion'

/* Roboto Flex is heavy (~245 kB) and only the Text Pressure titles use it, all below the fold.
   It loads once the page is idle after `load` (well before anyone reaches Highlights); until then
   the titles fall back to Anton (var(--flex)). Widths change on swap, so the pins re-measure. */
let pending: Promise<void> | null = null

export function loadPressureFont(): Promise<void> {
  pending ??= new Promise<void>((resolve) => {
    const start = () => {
      const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200))
      idle(() => {
        import('@fontsource-variable/roboto-flex/standard.css')
          .then(() => document.fonts.load("900 100px 'Roboto Flex Variable'"))
          .catch(() => {})
          .finally(() => {
            ScrollTrigger.refresh()
            resolve()
          })
      }, { timeout: 2500 })
    }
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })
  })
  return pending
}
