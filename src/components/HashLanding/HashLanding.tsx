import { useEffect } from 'react'
import { useSmoothScroll } from '../../hooks/useSmoothScroll'
import { whenScenesReady } from '../../lib/motion'

/**
 * Landing on /#highlights, /#timeline, /#bio, /#contact, /#credits (links Marlon sends): once every scene is
 * built and measured (the Highlights pin changes the page height), go there. While the preloader still covers
 * the page the jump is instant, so the split reveals the section; later it scrolls. #book is the Book's own.
 */
export function HashLanding() {
  const { scrollTo, lenis } = useSmoothScroll()
  useEffect(() => {
    const hash = location.hash
    if (!/^#[\w-]+$/.test(hash) || hash === '#book' || hash === '#home') return
    let cancelled = false
    whenScenesReady().then(() => {
      const el = document.getElementById(hash.slice(1))
      if (cancelled || !el) return
      const loader = document.getElementById('preloader')
      const covered = !!loader && getComputedStyle(loader).display !== 'none'
      // Lenis may still hold the page height from before the sections mounted (it would clamp the target to 0)
      lenis?.resize()
      scrollTo(el, covered ? { immediate: true, force: true } : { force: true })
    })
    return () => {
      cancelled = true
    }
  }, [scrollTo, lenis])
  return null
}
