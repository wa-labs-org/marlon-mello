import { lazy, Suspense } from 'react'
import { SmoothScrollProvider } from './providers/SmoothScrollProvider'
import { StageProvider } from './providers/StageProvider'
import { Preloader } from './components/Preloader/Preloader'
import { Cursor } from './components/Cursor/Cursor'
import { DiagonalLine } from './components/DiagonalLine/DiagonalLine'
import { Legal } from './components/Legal/Legal'
import { Book } from './components/Book/Book'
import { SceneStepper } from './components/SceneStepper/SceneStepper'
import { Home } from './sections/Home/Home'
import styles from './App.module.css'

// Highlights → Bio (+ the section index): a separate chunk, mounted after Home (see BelowFold.tsx)
const BelowFold = lazy(() => import('./BelowFold'))

export default function App() {
  return (
    <SmoothScrollProvider>
      <StageProvider>
        <Cursor />
        <Preloader />
        <SceneStepper />
        <DiagonalLine />
        <main className={styles.stage}>
          <Home />
          <Suspense fallback={null}>
            <BelowFold />
          </Suspense>
        </main>
        {/* fixed chrome: after <main> so screen readers and Tab reach the content first */}
        <Legal />
        <Book />
      </StageProvider>
    </SmoothScrollProvider>
  )
}
