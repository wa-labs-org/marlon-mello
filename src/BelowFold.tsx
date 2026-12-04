import { Highlights } from './sections/Highlights/Highlights'
import { Timeline } from './sections/Timeline/Timeline'
import { Portal } from './sections/Portal/Portal'
import { Bio } from './sections/Bio/Bio'
import { SectionIndex } from './components/SectionIndex/SectionIndex'
import { HashLanding } from './components/HashLanding/HashLanding'
import { WhatsAppButton } from './components/WhatsAppButton/WhatsAppButton'

/**
 * Everything under Home, in its own chunk (React.lazy in App.tsx): it downloads in parallel with the
 * preloader and is evaluated and rendered in later tasks, so the first one only builds Home.
 * SectionIndex comes last: its triggers need the sections in the DOM (it is fixed and aria-hidden).
 * WhatsAppButton (phones) needs #contact to step aside there.
 * HashLanding takes /#bio-style links to their section once the scenes are measured.
 */
export default function BelowFold() {
  return (
    <>
      <Highlights />
      <Timeline />
      <Portal />
      <Bio />
      <SectionIndex />
      <WhatsAppButton />
      <HashLanding />
    </>
  )
}
