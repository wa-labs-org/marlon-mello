import { SmoothScrollProvider } from './providers/SmoothScrollProvider'
import { StageProvider } from './providers/StageProvider'
import { Veil } from './components/Veil/Veil'
import { Cursor } from './components/Cursor/Cursor'
import { DiagonalLine } from './components/DiagonalLine/DiagonalLine'
import { SectionIndex } from './components/SectionIndex/SectionIndex'
import { Legal } from './components/Legal/Legal'
import { Home } from './sections/Home/Home'
import { Highlights } from './sections/Highlights/Highlights'
import { Timeline } from './sections/Timeline/Timeline'
import { Portal } from './sections/Portal/Portal'
import { Bio } from './sections/Bio/Bio'
import styles from './App.module.css'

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
          <Home />
          <Highlights />
          <Timeline />
          <Portal />
          <Bio />
        </main>
      </StageProvider>
    </SmoothScrollProvider>
  )
}
