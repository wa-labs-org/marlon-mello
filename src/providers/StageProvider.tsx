import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion, refreshAfterLoad } from '../lib/motion'
import { StageContext, type LineApi, type Stage } from '../hooks/useStage'

/** Shared state for the pieces that sit over every section (preloader, line, index, legal). */
export function StageProvider({ children }: { children: ReactNode }) {
  const [homeReady, setHomeReady] = useState(() => prefersReducedMotion())
  const [pastHome, setPastHome] = useState(false)
  const lineRef = useRef<LineApi | null>(null)
  const introRef = useRef<(() => void) | null>(null)

  const registerLine = useCallback((api: LineApi | null) => { lineRef.current = api }, [])
  const registerIntro = useCallback((play: (() => void) | null) => { introRef.current = play }, [])
  const playIntro = useCallback(() => introRef.current?.(), [])
  const line = useMemo<LineApi>(() => ({ draw: () => lineRef.current?.draw() ?? null }), [])

  // refreshPriority -1: re-measured after the section pins (set up later, see deferredContext).
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      if (document.getElementById('home')) {
        ScrollTrigger.create({
          trigger: '#home',
          start: 'bottom 70%',
          refreshPriority: -1,
          onEnter: () => setPastHome(true),
          onLeaveBack: () => setPastHome(false),
        })
      }
    })
    // ScrollTrigger refreshes on load by itself; fonts that settle after it need one more
    document.fonts?.ready.then(refreshAfterLoad)
    return () => ctx.revert()
  }, [])

  const value = useMemo<Stage>(
    () => ({ homeReady, setHomeReady, pastHome, line, registerLine, registerIntro, playIntro }),
    [homeReady, pastHome, line, registerLine, registerIntro, playIntro],
  )
  return <StageContext.Provider value={value}>{children}</StageContext.Provider>
}
