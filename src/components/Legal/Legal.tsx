import { useStage } from '../../hooks/useStage'
import styles from './Legal.module.css'
import btn from '../../styles/buttons.module.css'

/** Credits · Privacy, fixed bottom-left. Both lead to #credits at the foot of Bio. */
export function Legal() {
  const { homeReady, pastHome } = useStage()
  return (
    <nav className={`${styles.legal} ${homeReady || pastHome ? styles.on : ''}`} aria-label="Legal">
      <a className={btn.line} href="#credits" data-to="#credits">Credits</a>
      <a className={btn.line} href="#credits" data-to="#credits">Privacy</a>
    </nav>
  )
}
