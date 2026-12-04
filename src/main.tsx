import { StrictMode, startTransition } from 'react'
import { createRoot } from 'react-dom/client'

import '@fontsource/anton/latin-400.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
// Roboto Flex (Text Pressure only) is loaded lazily by src/lib/pressureFont.ts

import 'lenis/dist/lenis.css'
import './styles/tokens.css'
import './styles/global.css'
import App from './App.tsx'

// a transition lets React render in 5ms slices instead of one long task (only the commit is whole)
const mount = () =>
  startTransition(() =>
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )

// the build loads the entry CSS without blocking paint (vite.config.ts → asyncEntryCss): wait for it
const css = document.querySelector<HTMLLinkElement>('link[data-app-css]')
if (!css || css.media === 'all') mount()
else {
  const go = () => { css.media = 'all'; mount() }
  css.addEventListener('load', go, { once: true })
  css.addEventListener('error', go, { once: true })
}
