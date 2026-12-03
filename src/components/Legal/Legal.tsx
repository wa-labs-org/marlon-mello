import { useStage } from '../../hooks/useStage'
import styles from './Legal.module.css'

/** Credits · Privacy, fixed bottom-left. Both lead to #credits at the foot of Bio. */
export function Legal() {
  const { homeReady, pastHome } = useStage()
  return (
    <nav className={`${styles.legal} ${homeReady || pastHome ? styles.on : ''}`} aria-label="Legal">
      <a href="#credits" data-to="#credits">Credits</a>
      <a href="#credits" data-to="#credits">Privacy</a>
    </nav>
  )
}
