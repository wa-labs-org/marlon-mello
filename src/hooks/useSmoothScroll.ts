import { createContext, useContext } from 'react'
import type Lenis from 'lenis'

export type ScrollTarget = string | HTMLElement | number

export interface SmoothScroll {
  /** null with prefers-reduced-motion (native scroll) or before mount */
  lenis: Lenis | null
  /** Smooth scroll (1.6s, like data-to links). Falls back to native jump without Lenis. */
  scrollTo: (target: ScrollTarget, opts?: { duration?: number; immediate?: boolean; force?: boolean }) => void
  /** Ref-counted scroll lock (preloader, overlays). Every lock() needs one unlock(). */
  lock: () => void
  unlock: () => void
}

export const SmoothScrollContext = createContext<SmoothScroll | null>(null)

export function useSmoothScroll(): SmoothScroll {
  const ctx = useContext(SmoothScrollContext)
  if (!ctx) throw new Error('useSmoothScroll must be used inside <SmoothScrollProvider>')
  return ctx
}
