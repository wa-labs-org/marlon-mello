// Generates static image assets with sharp. Run: npm run images (output is committed).
//  - photos → public/img/opt/<name>-<w>.{avif,webp,jpg} + src/content/images.json (srcset manifest)
//  - og.jpg 1200×630: crown + stacked logo (ink) over --blood
//  - favicon.svg / favicon-32.png / apple-touch-icon.png: orange crown over black
import sharp from 'sharp'
import fs from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const PUB = path.join(ROOT, 'public')
const OPT = path.join(PUB, 'img/opt')
const INK = '#0E0E0E'
const BLOOD = '#FF4D1A'

/* photos used by src/content/site.ts */
const PHOTOS = [
  'hero3.png', 'hero2.png', 'hero.jpg', 'work-01.jpg', 'work-02.jpg', 'work-03.jpg', 'work-04.jpg',
  'work-05.jpg', 'work-06.jpg', 'interlude.jpg', 'bed.jpg',
]
/* candidate widths; the original width is the cap */
const WIDTHS = [480, 800, 1200, 1600, 2400]

async function photos() {
  await fs.rm(OPT, { recursive: true, force: true })
  await fs.mkdir(OPT, { recursive: true })
  const manifest = {}
  for (const file of PHOTOS) {
    const src = path.join(PUB, 'img', file)
    const name = path.parse(file).name
    const { width, height } = await sharp(src).metadata()
    const widths = [...new Set([...WIDTHS.filter((w) => w < width), Math.min(width, WIDTHS.at(-1))])]
    for (const w of widths) {
      const base = sharp(src).resize({ width: w, withoutEnlargement: true })
      await base.clone().avif({ quality: 50, effort: 6 }).toFile(path.join(OPT, `${name}-${w}.avif`))
      await base.clone().webp({ quality: 72, effort: 6 }).toFile(path.join(OPT, `${name}-${w}.webp`))
      await base.clone().jpeg({ quality: 78, mozjpeg: true, progressive: true }).toFile(path.join(OPT, `${name}-${w}.jpg`))
    }
    manifest[`/img/${file}`] = { name, widths, width, height }
    console.log(`${file} ${width}×${height} → ${widths.join(', ')}`)
  }
  await fs.writeFile(path.join(ROOT, 'src/content/images.json'), JSON.stringify(manifest, null, 2) + '\n')
}

/** Inner markup + viewBox of a brand SVG, so it can be nested in a new canvas. */
async function brand(file) {
  const svg = await fs.readFile(path.join(PUB, 'brand', file), 'utf8')
  const viewBox = svg.match(/viewBox="([^"]+)"/)[1]
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
  const [, , w, h] = viewBox.split(/\s+/).map(Number)
  return { viewBox, inner, ratio: w / h }
}
const nest = (b, x, y, w) => `<svg x="${x}" y="${y}" width="${w}" height="${w / b.ratio}" viewBox="${b.viewBox}">${b.inner}</svg>`

async function og() {
  const crown = await brand('crown-ink.svg')
  const logo = await brand('wordmark-ink.svg')
  const W = 1200, H = 630
  const logoW = 400, crownW = 120, gap = 34
  const logoH = logoW / logo.ratio, crownH = crownW / crown.ratio
  const top = (H - (crownH + gap + logoH)) / 2
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <rect width="${W}" height="${H}" fill="${BLOOD}"/>
    ${nest(crown, (W - crownW) / 2, top, crownW)}
    ${nest(logo, (W - logoW) / 2, top + crownH + gap, logoW)}
  </svg>`
  await sharp(Buffer.from(svg)).jpeg({ quality: 88, mozjpeg: true }).toFile(path.join(PUB, 'og.jpg'))
  console.log('og.jpg 1200×630')
}

async function icons() {
  const crown = await brand('crown-blood.svg')
  const S = 64, cw = 50
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">
  <rect width="${S}" height="${S}" fill="${INK}"/>
  ${nest(crown, (S - cw) / 2, (S - cw / crown.ratio) / 2, cw)}
</svg>
`
  await fs.writeFile(path.join(PUB, 'favicon.svg'), svg)
  const buf = Buffer.from(svg)
  await sharp(buf, { density: 400 }).resize(32, 32).png().toFile(path.join(PUB, 'favicon-32.png'))
  await sharp(buf, { density: 1200 }).resize(180, 180).png().toFile(path.join(PUB, 'apple-touch-icon.png'))
  console.log('favicon.svg, favicon-32.png, apple-touch-icon.png')
}

await photos()
await og()
await icons()
