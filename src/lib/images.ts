import manifest from '../content/images.json'

/** One photo's generated files (`npm run images` → public/img/opt + content/images.json). */
export type ImageEntry = { name: string; widths: number[]; width: number; height: number }
const IMAGES = manifest as Record<string, ImageEntry>

export const imageEntry = (src: string): ImageEntry | undefined => IMAGES[src]

export const srcSet = (e: ImageEntry, ext: 'avif' | 'webp' | 'jpg') =>
  e.widths.map((w) => `/img/opt/${e.name}-${w}.${ext} ${w}w`).join(', ')

/** Optimised URL of a photo at about `width` px (for places that can't take a srcset, like an SVG <image>). */
export function photoUrl(src: string, width: number, ext: 'avif' | 'webp' | 'jpg' = 'webp') {
  const e = IMAGES[src]
  if (!e) return src
  const w = e.widths.find((x) => x >= width) ?? e.widths.at(-1)
  return `/img/opt/${e.name}-${w}.${ext}`
}
