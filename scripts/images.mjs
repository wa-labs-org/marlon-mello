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
const PHOTOS = ['hero3.png', 'hero2.png', 'work-02.jpg', 'work-03.jpg', 'work-04.jpg', 'work-06.jpg']
// hero.jpg, work-01, work-05, interlude and bed now come from the book's higher-res sources
/* the full book (gallery overlay): sources in photos/book (not deployed), keyed /img/book/<file> */
const BOOK = path.join(ROOT, 'photos/book')
/* candidate widths; the original width is the cap */
const WIDTHS = [480, 800, 1200, 1600, 2400]

async function photos() {
  // incremental: files already generated are kept (delete public/img/opt to rebuild everything)
  await fs.mkdir(OPT, { recursive: true })
  const have = new Set(await fs.readdir(OPT))
  const manifest = {}
  const bookFiles = (await fs.readdir(BOOK)).filter((f) => /\.jpe?g$/i.test(f)).sort()
  const sources = [
    ...PHOTOS.map((file) => ({ file, src: path.join(PUB, 'img', file), key: `/img/${file}`, name: path.parse(file).name })),
    ...bookFiles.map((file) => ({ file, src: path.join(BOOK, file), key: `/img/book/${file}`, name: `book-${path.parse(file).name}` })),
  ]
  for (const { file, src, key, name } of sources) {
    const { width, height } = await sharp(src).metadata()
    const widths = [...new Set([...WIDTHS.filter((w) => w < width), Math.min(width, WIDTHS.at(-1))])]
    for (const w of widths) {
      if (['avif', 'webp', 'jpg'].every((x) => have.has(`${name}-${w}.${x}`))) continue
      const base = sharp(src).resize({ width: w, withoutEnlargement: true })
      await base.clone().avif({ quality: 50, effort: 6 }).toFile(path.join(OPT, `${name}-${w}.avif`))
      await base.clone().webp({ quality: 72, effort: 6 }).toFile(path.join(OPT, `${name}-${w}.webp`))
      await base.clone().jpeg({ quality: 78, mozjpeg: true, progressive: true }).toFile(path.join(OPT, `${name}-${w}.jpg`))
    }
    manifest[key] = { name, widths, width, height }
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
  // the Home photo (FORCA runway, orange screen) with the crown and stacked logo in ink on the orange at the left:
  // shared links show him, not only the logo; a square crop (some apps) keeps him in the middle
  const crown = await brand('crown-ink.svg')
  const logo = await brand('wordmark-ink.svg')
  const W = 1200, H = 630
  const photo = await sharp(path.join(PUB, 'img/hero3.png')).resize(W, H, { fit: 'cover', position: 'top' }).toBuffer()
  const logoW = 290, crownW = 78, gap = 22, x = 64
  const crownH = crownW / crown.ratio
  const top = 78
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${nest(crown, x, top, crownW)}
    ${nest(logo, x, top + crownH + gap, logoW)}
    <rect y="${H - 10}" width="${W}" height="10" fill="${BLOOD}"/>
  </svg>`
  await sharp(photo).composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(PUB, 'og.jpg'))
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
