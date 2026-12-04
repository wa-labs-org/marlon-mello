import { useEffect, useState } from 'react'
import { site } from '../../content/site'
import { useStage } from '../../hooks/useStage'
import styles from './WhatsAppButton.module.css'

const { whatsapp, whatsappButton } = site.contact

/**
 * Phones only (CSS): contact one tap away from anywhere on the page, the way bookers reach models.
 * Shows once past Home, steps aside while the contact rows (Bio) are on screen; the Book covers it.
 */
export function WhatsAppButton() {
  const { pastHome } = useStage()
  const [atContact, setAtContact] = useState(false)

  useEffect(() => {
    const el = document.getElementById('contact')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setAtContact(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  if (!whatsapp) return null
  const on = pastHome && !atContact
  return (
    <a
      className={`${styles.fab} ${on ? styles.on : ''}`}
      href={`https://wa.me/${whatsapp}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={whatsappButton.aria}
      tabIndex={on ? undefined : -1}
      aria-hidden={on ? undefined : true}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {/* speech bubble with a handset: drawn for this button (not the WhatsApp trademark glyph) */}
        <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M9.2 8.3c.3-.4.8-.4 1 0l.8 1.6c.1.3 0 .6-.2.8l-.5.5c.5 1 1.3 1.9 2.4 2.4l.5-.5c.2-.2.5-.3.8-.2l1.6.8c.4.2.4.7 0 1-.6.6-1.5.9-2.3.6-2-.7-3.6-2.3-4.3-4.3-.3-.8 0-1.7.6-2.3Z" fill="currentColor" />
      </svg>
      {whatsappButton.label}
    </a>
  )
}
