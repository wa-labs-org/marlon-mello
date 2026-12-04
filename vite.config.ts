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

/** The entry stylesheet stops blocking the first paint: the preloader (inline CSS above) covers the
 *  page meanwhile, and main.tsx mounts React only once this sheet has loaded (data-app-css). */
function asyncEntryCss(): Plugin {
  return {
    name: 'marlon-async-entry-css',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html.replace(/<link rel="stylesheet" crossorigin href="([^"]+\.css)">/, (_, href) =>
          `<link rel="stylesheet" crossorigin href="${href}" media="print" onload="this.media='all'" data-app-css>` +
          `<noscript><link rel="stylesheet" href="${href}"></noscript>`)
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), staticPreloader(), asyncEntryCss()],
})
