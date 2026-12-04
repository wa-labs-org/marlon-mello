import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import { preloaderMarkup } from './src/components/Preloader/markup.ts'

/** Puts the opening loader (markup + its CSS) straight into index.html, so it paints before the JS.
 *  Source: src/components/Preloader/markup.ts + preloader.css; driven by Preloader.tsx. */
function staticPreloader(): Plugin {
  const cssFile = new URL('./src/components/Preloader/preloader.css', import.meta.url)
  return {
    name: 'marlon-static-preloader',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const css = readFileSync(cssFile, 'utf8')
        return html
          .replace('</head>', `<style>${css}</style>\n<noscript><style>#preloader{display:none}</style></noscript>\n</head>`)
          .replace('<div id="root"></div>', `${preloaderMarkup()}\n<div id="root"></div>`)
      },
    },
    handleHotUpdate({ file, server }) {
      if (/Preloader[\\/](markup\.ts|preloader\.css|wordmarkLetters\.ts)$/.test(file) || file.endsWith('content/site.ts'))
        server.ws.send({ type: 'full-reload' })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), staticPreloader()],
})
