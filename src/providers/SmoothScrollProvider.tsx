import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/motion'
import { SmoothScrollContext, type ScrollTarget, type SmoothScroll } from '../hooks/useSmoothScroll'

/** Lenis driven by the GSAP ticker (reference: page.js "substrate"). No Lenis with reduced motion. */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const locks = useRef(0)

  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    if (prefersReducedMotion()) return

    const l = new Lenis({ duration: 1.1, smoothWheel: true })
    const offScroll = l.on('scroll', ScrollTrigger.update)
    const raf = (time: number) => l.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    // a lock taken before Lenis existed (children's effects run first) still applies
    if (locks.current > 0) l.stop()
    lenisRef.current = l
    // exposing the external instance to consumers is the point of this effect
    // oxlint-disable-next-line react/set-state-in-effect
    setLenis(l)

    return () => {
      gsap.ticker.remove(raf)
      gsap.ticker.lagSmoothing(500, 33)
      offScroll()
      l.destroy()
      lenisRef.current = null
      setLenis(null)
    }
  }, [])

  const scrollTo = useCallback<SmoothScroll['scrollTo']>((target: ScrollTarget, opts) => {
    const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
    if (el == null) return
    const l = lenisRef.current
    if (l) l.scrollTo(el, { duration: 1.6, ...opts })
    else if (typeof el === 'number') window.scrollTo(0, el)
    else el.scrollIntoView()
    // move focus with the scroll, for keyboard and screen-reader users
    if (typeof el !== 'number') {
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
      el.focus({ preventScroll: true })
    }
  }, [])

  const lock = useCallback(() => {
    locks.current += 1
    lenisRef.current?.stop()
  }, [])

  const unlock = useCallback(() => {
    locks.current = Math.max(0, locks.current - 1)
    if (locks.current === 0) lenisRef.current?.start()
  }, [])

  // internal links: <a href="#bio" data-to="#bio">
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = (e.target as Element | null)?.closest<HTMLElement>('[data-to]')
      const sel = link?.dataset.to
      if (!sel || !document.querySelector(sel)) return
      e.preventDefault()
      scrollTo(sel)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [scrollTo])

  const value = useMemo(() => ({ lenis, scrollTo, lock, unlock }), [lenis, scrollTo, lock, unlock])
  return <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>
}
