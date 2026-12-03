import { useLayoutEffect } from 'react'
import { SmoothScrollProvider } from './providers/SmoothScrollProvider'
import { StageProvider } from './providers/StageProvider'
import { Veil } from './components/Veil/Veil'
import { Cursor } from './components/Cursor/Cursor'
import { DiagonalLine } from './components/DiagonalLine/DiagonalLine'
import { SectionIndex } from './components/SectionIndex/SectionIndex'
import { Legal } from './components/Legal/Legal'
import { gsap } from './lib/motion'
import { useStage } from './hooks/useStage'
import styles from './App.module.css'

/** Placeholder Home: only wires the veil → line.draw() → homeReady chain. Replaced when Home is built. */
function HomePlaceholder() {
  const { line, registerIntro, setHomeReady } = useStage()
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {})
    registerIntro(() =>
      ctx.add(() => {
        const tl = gsap.timeline()
        const draw = line.draw()
        if (draw) tl.add(draw, 0)
        tl.add(() => setHomeReady(true))
      }),
    )
    return () => {
      registerIntro(null)
      ctx.revert()
    }
  }, [line, registerIntro, setHomeReady])
  return <section id="home" className={styles.room} aria-label="Home" />
}

export default function App() {
  return (
    <SmoothScrollProvider>
      <StageProvider>
        <Cursor />
        <Veil />
        <DiagonalLine />
        <Legal />
        <SectionIndex />
        <main className={styles.stage}>
          <HomePlaceholder />
          <section id="highlights" className={styles.room} aria-label="Highlights" />
          <section id="timeline" className={styles.room} aria-label="Timeline" />
          <section id="portal" className={styles.room} aria-hidden="true" />
          <section id="bio" className={styles.room} aria-label="Bio">
            <div id="credits" />
          </section>
        </main>
      </StageProvider>
    </SmoothScrollProvider>
  )
}
