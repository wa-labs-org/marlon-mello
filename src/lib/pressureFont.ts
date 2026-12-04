/* Roboto Flex is heavy (~245 kB) and only the Text Pressure titles use it, all below the fold.
   It loads once the page is idle after `load` (well before anyone reaches Highlights); until then
   the titles fall back to Anton (var(--flex)). No ScrollTrigger.refresh on swap: the Highlights intro
   panel has a fixed width (the reel length doesn't change) and the titles' line boxes depend on
   font-size, not on the face — a global refresh here cost ~380ms of main thread on mobile. */
let pending: Promise<void> | null = null

export function loadPressureFont(): Promise<void> {
  pending ??= new Promise<void>((resolve) => {
    const start = () => {
      const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200))
      idle(() => {
        import('@fontsource-variable/roboto-flex/standard.css')
          .then(() => document.fonts.load("900 100px 'Roboto Flex Variable'"))
          .catch(() => {})
          .finally(resolve)
      }, { timeout: 2500 })
    }
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })
  })
  return pending
}
