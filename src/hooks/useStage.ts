import { createContext, useContext } from 'react'

export interface LineApi {
  /** Draws the diagonal (2s expo.inOut). Returns the tween so Home can place it on its timeline. */
  draw: () => gsap.core.Tween | null
}

export interface Stage {
  /** Home intro finished (or reduced motion). Legal links fade in. */
  homeReady: boolean
  setHomeReady: (ready: boolean) => void
  /** Scrolled past Home (#home bottom at 70% of the viewport). Line fades to .16, index shows. */
  pastHome: boolean
  line: LineApi
  registerLine: (api: LineApi | null) => void
  /** Home registers its intro; the Preloader plays it as the screen splits. */
  registerIntro: (play: (() => void) | null) => void
  playIntro: () => void
}

export const StageContext = createContext<Stage | null>(null)

export function useStage(): Stage {
  const ctx = useContext(StageContext)
  if (!ctx) throw new Error('useStage must be used inside <StageProvider>')
  return ctx
}
