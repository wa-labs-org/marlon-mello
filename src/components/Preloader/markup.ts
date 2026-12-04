/* Static markup of the opening loader. Injected into index.html at build/dev time by the plugin in
   vite.config.ts, so the loader paints before any JS runs (and stays the first paint on slow phones).
   Preloader.tsx then drives this DOM. Explicit .ts extensions: also compiled by tsconfig.node. */
import { site } from '../../content/site.ts'
import { WORDMARK_WORDS, type Letter } from './wordmarkLetters.ts'

export const LETTERS: Letter[] = WORDMARK_WORDS.flatMap((w) => w.letters)
export const STROKE = 40 // wordmark-light.svg outline
export const SLANT = 0.22 // blade rise, as a share of the letter height
export const DROP = 0.35 // the letter starts this share of its height lower

/** Blade mask of one letter at reveal e (0 → 1), in the word's coordinates.
 *  The cut starts below the lowered letter and climbs past its top, higher on the right (like the M's blade). */
export function bladePoints(l: Letter, e: number) {
  const x0 = l.x0 - STROKE, x1 = l.x1 + STROKE
  const yTop = l.y0 - STROKE, yBot = l.y1 + STROKE
  const h = yBot - yTop
  const slant = h * SLANT
  const floor = yBot + h // the mask's bottom, under the lowered letter
  const right = yBot + (DROP + 0.05) * h - e * ((1 + DROP + 0.05) * h + slant)
  const left = right + slant
  return `${x0},${floor} ${x1},${floor} ${x1},${right} ${x0},${left}`
}

/** translate of a letter at reveal e (it rises inside its mask) */
export const glyphShift = (l: Letter, e: number) =>
  `translate(0 ${((1 - e) * DROP * (l.y1 - l.y0 + 2 * STROKE)).toFixed(1)})`

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const DIGITS = '0123456789'.split('')

function sheet(k: number) {
  let i = 0
  const words = WORDMARK_WORDS.map((w) => {
    const letters = w.letters.map((l) => {
      const n = i++
      return `<g clip-path="url(#mm-blade-${k}-${n})"><path data-pl-glyph="${n}" transform="${glyphShift(l, 0)}" d="${l.d}"/></g>`
    })
    return `<g transform="${w.transform}">${letters.join('')}</g>`
  }).join('')
  const clips = LETTERS.map(
    (l, n) => `<clipPath id="mm-blade-${k}-${n}"><polygon data-pl-clip="${n}" points="${bladePoints(l, 0)}"/></clipPath>`,
  ).join('')
  const digit = `<span class="pl-digit"><span class="pl-strip" data-pl-strip>${DIGITS.map((d) => `<span>${d}</span>`).join('')}</span></span>`
  const { topLeft, topRight, bottomLeft } = site.loader
  return `<div class="pl-sheet${k ? ' pl-second' : ''}" data-pl-sheet aria-hidden="true">
  <div class="pl-corner pl-tl"><span>${esc(topLeft[0])}</span><span class="pl-dim">${esc(topLeft[1])}</span></div>
  <div class="pl-corner pl-tr pl-dim">${esc(topRight)}</div>
  <div class="pl-logo">
    <img class="pl-crown" data-pl-crown src="/brand/crown-light.svg" alt="" width="1040" height="740">
    <svg class="pl-wordmark" viewBox="-200 -1060 7028 6120"><defs>${clips}</defs>${words}</svg>
  </div>
  <div class="pl-corner pl-bl">${esc(bottomLeft)}</div>
  <div class="pl-counter">${digit}${digit}${digit}</div>
  <span class="pl-track"><span class="pl-bar" data-pl-bar></span></span>
</div>`
}

/** The whole loader: two identical sheets (split along the cut at the end) + the cut line. */
export function preloaderMarkup() {
  return `<div id="preloader" role="progressbar" aria-label="${esc(site.loader.ariaLabel)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
${sheet(0)}
${sheet(1)}
<svg class="pl-cut" aria-hidden="true"><path data-pl-cut d=""/></svg>
</div>`
}
