import { useLayoutEffect, useState } from 'react'
import { gsap, ScrollTrigger } from '../../lib/motion'
import { useStage } from '../../hooks/useStage'
import styles from './SectionIndex.module.css'

/** Same four rooms as the reference; the Portal is the passage into Bio, not a room. */
const ROOMS = [
  ['home', 'home'],
  ['highlights', 'highlights'],
  ['timeline', 'timeline'],
  ['bio', 'bio'],
] as const

const label = (i: number) =>
  `${String(i + 1).padStart(2, '0')} / ${String(ROOMS.length).padStart(2, '0')} · ${ROOMS[i][1]}`

export function SectionIndex() {
  const { pastHome } = useStage()
  const [text, setText] = useState(() => label(0))

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      ROOMS.forEach(([id], i) => {
        if (!document.getElementById(id)) return
        ScrollTrigger.create({
          trigger: `#${id}`,
          start: 'top 50%',
          end: 'bottom 50%',
          refreshPriority: -1, // after the Highlights pin
          onToggle: (s) => { if (s.isActive) setText(label(i)) },
        })
      })
    })
    return () => ctx.revert()
  }, [])

  return (
    <div className={`${styles.index} ${pastHome ? styles.on : ''}`} aria-hidden="true">
      {text}
    </div>
  )
}
