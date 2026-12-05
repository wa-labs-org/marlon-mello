/* All site content lives here. Facts only — never invent awards, clients, numbers or brands.
   Anything written by the AI (not given by Marlon) is tagged // REVIEW.
   Open items are tagged // TODO. */

export type PhotoKind = 'runway' | 'editorial' | 'polaroid' | 'backstage'

export interface Photo {
  src: string
  /** English, descriptive */
  alt: string
  /** Photographer / show credit. null = unknown (TODO) */
  credit: string | null
  kind: PhotoKind
  /** Intrinsic size, for width/height attributes (no layout shift) */
  width?: number
  height?: number
}

export interface Measurements {
  /** Metric (cm), as Marlon gave them. Chest, waist and hips are in cm. */
  height: string
  chest: string
  waist: string
  hips: string
  shoes: string
  hair: string
  eyes: string
  /** US/UK equivalents, shown next to the metric values (conversions, rounded to the half inch) */
  imperial: { height: string; chest: string; waist: string; hips: string }
}

export interface Show {
  designer: string
  /** Optional show photo */
  photo?: Photo
}

export interface Season {
  event: string
  year: number
  /** Short month, shown before the year when known */
  month?: string
  kind: 'runway' | 'editorial'
  shows: Show[]
}

export interface Editorial {
  title: string
  year: number
  credit: string
  photos: Photo[]
  /** Placeholder until Marlon sends the real entry (shows the "sample content" note) */
  todo?: boolean
}

/** One row of the Timeline, built from `work` and `editorials`. */
export interface TimelineEntry {
  year: number
  /** Shown in the rail read-out and at the right of the row */
  kind: string
  title: string
  detail: string
  todo: boolean
}

export interface Contact {
  email: string
  instagram: { handle: string; url: string }
  /** E.164 digits for wa.me links. null = not provided yet */
  whatsapp: string | null
  /** The floating WhatsApp button on phones: visible label, and its accessible name */
  whatsappButton: { label: string; aria: string }
}

/** A line of mono text; strong segments render in paper. */
export type MetaLine = { text: string; strong?: boolean }[]

export type FrameSize = 'a' | 'b' | 'c'

export interface HighlightFrame {
  photo: Photo
  /** Mono caption, bottom-left */
  caption: string
  /** a = 44vw, b = 30vw, c = 24vw (78 / 64 / 56vw on phones) */
  size: FrameSize
  /** Render in black and white */
  bw?: boolean
}

/** A short runway clip (H.264, muted, in public/video). */
export interface Film {
  src: string
  poster: string
  /** Mono caption: show · event */
  title: string
  /** null = unknown (TODO) */
  credit: string | null
  width: number
  height: number
}

/** One tile of the full book (gallery overlay). */
export interface BookItem {
  photo: Photo
  /** Mono caption under the tile and in the viewer */
  caption: string
}

export interface Site {
  /** Small caption. The name is never typed: use the SVG wordmark. */
  tagline: string
  base: string
  availability: string
  languages: string[]
  measurements: Measurements
  contact: Contact
  /** Button hides if the file does not exist */
  compositeHref: string
  work: Season[]
  editorials: Editorial[]
  photos: Photo[]
  home: {
    /** Also used, blurred by CSS, for the blur layer that clears as the intro plays */
    hero: Photo
    /** Revealed under the cursor as a liquid blob (desktop with a mouse only) */
    reveal: Photo
    nav: { label: string; to: string }[]
    /** Bottom-right corner, desktop only */
    meta: MetaLine[]
  }
  highlights: {
    kicker: string
    /** Row 1 solid, row 2 outline */
    title: [string, string]
    intro: string
    frames: HighlightFrame[]
    /** Label of the click-to-open on each frame (screen readers) */
    viewFull: string
    /** Last panel: darkened background + photo inside the stacked logo */
    closing: Photo
    /** Ribbon after the line wordmark, crowns in between */
    ribbon: string[]
  }
  timeline: {
    kicker: string
    title: string
    /** Shown only while some entry is a TODO placeholder */
    sampleNote: string
  }
  /** Opening loader (corners, mono). The name is the logo, never typed. */
  loader: {
    topLeft: [string, string]
    topRight: string
    bottomLeft: string
    /** Screen-reader label of the progress bar */
    ariaLabel: string
  }
  /** Full book: gallery overlay, opened by any link to #book */
  book: {
    /** Link label (Home nav, Highlights intro) */
    open: string
    title: string
    close: string
    filters: { all: string; runway: string; editorial: string; backstage: string; film: string }
    /** Viewer buttons (screen readers) */
    prev: string
    next: string
    /** Viewer: share the photo's own link (/#book/<name>); the label once copied (desktop) */
    share: string
    copied: string
    items: BookItem[]
    films: Film[]
  }
  /** Scroll passage Timeline → Bio (decorative, aria-hidden) */
  portal: {
    /** Mono, top-left, over the paper; fades as the O grows */
    eyebrow: string
    /** Appears on the ink, just before Bio */
    line: string
  }
  bio: {
    words: [string, string, string]
    offDuty: string[]
    kicker: string
    /** Black and white, sticky on the left */
    photo: Photo
    /** Small mono line above the paragraph */
    aside: string
    /** Short opening line. Lights up word by word on scroll; *word* turns orange */
    lead: string
    /** Labels of the fact rows under the lead (the runway rows come from `work`) */
    factLabels: { offDuty: string; languages: string }
    contact: {
      title: string
      note: string
    }
    /** Foot of the page (#credits) */
    privacy: string
    /** Footer button back to the Home */
    backToTop: string
    /** Shown when no photo credit is known yet */
    creditsFallback: string
    /** Appended while some photos still have no credit */
    creditsPartial: string
  }
  meta: {
    title: string
    description: string
    /** Not verified */
    domain: string
  }
}

const photos = {
  hero: {
    src: '/img/hero3.png',
    alt: 'Marlon walking the runway against an orange backdrop, in a black leather jacket and leather trousers', // REVIEW
    credit: null, // TODO: credit
    kind: 'runway',
    width: 4095,
    height: 2305,
  },
  asphalt: {
    src: '/img/hero2.png',
    alt: 'Marlon lying on cracked asphalt with tyre marks, in a black leather jacket, leather trousers and tan boots', // REVIEW
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
    width: 1672,
    height: 941,
  },
  runwayOrange: {
    src: '/img/book/runway-forca.jpg', // higher-res source from the book
    alt: 'Marlon on the runway against an orange backdrop, wearing a leather jacket',
    credit: null, // TODO: credit
    kind: 'runway',
    width: 1320,
    height: 2346,
  },
  work01: {
    src: '/img/book/editorial-wine-gloves.jpg', // higher-res source from the book
    alt: 'Marlon in a grey suit with wine-red gloves',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
    width: 1024,
    height: 1536,
  },
  work02: {
    src: '/img/work-02.jpg',
    alt: 'Close portrait in a blue floral shirt',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
    width: 640,
    height: 853,
  },
  work03: {
    src: '/img/work-03.jpg',
    alt: 'Runway look with a cropped black jacket',
    credit: null, // TODO: credit (À La Garçonne, SPFW: the show's name is on the screen behind)
    kind: 'runway',
    width: 770,
    height: 1024,
  },
  work04: {
    src: '/img/work-04.jpg',
    alt: 'Black and white portrait, hands in the hair',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
    width: 720,
    height: 891,
  },
  work05: {
    src: '/img/book/studio-blazer-bag.jpg', // higher-res source from the book
    alt: 'Black blazer, shorts and loafers',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
    width: 1600,
    height: 2400,
  },
  work06: {
    src: '/img/work-06.jpg',
    alt: 'Backstage, spiked hair',
    credit: null, // TODO: credit
    kind: 'backstage', // REVIEW: kind
    width: 828,
    height: 1031,
  },
  interlude: {
    src: '/img/book/portrait-shoulders.jpg', // higher-res source from the book
    alt: 'Close portrait, bare shoulders',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
    width: 1066,
    height: 1600,
  },
  sweater: {
    src: '/img/book/editorial-sweater.jpg', // higher-res source from the book
    alt: 'Black and white full-length portrait in a dark V-neck sweater over a white shirt and black trousers',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
    width: 1066,
    height: 1600,
  },
} satisfies Record<string, Photo>

/* ---------- full book (photos/book → npm run images; keys /img/book/<file>) ---------- */
const SOUBHIA = 'Marcelo Soubhia / @agfotosite' // from the file descriptions in Marlon's Drive
const bp = (file: string, kind: PhotoKind, alt: string, width: number, height: number, credit: string | null = null): Photo => ({
  src: `/img/book/${file}.jpg`,
  alt,
  credit,
  kind,
  width,
  height,
})

// Captions and alts written by the AI from the photos: REVIEW all. Show names and events are facts.
const bookItems: BookItem[] = [
  { photo: bp('runway-forca', 'runway', 'Marlon on the FORCA runway against an orange screen, in a black leather jacket and leather trousers', 1320, 2346), caption: 'FORCA · SPFW 2026' },
  { photo: bp('studio-trench-chains', 'editorial', 'Studio, black leather trench over a white tank top, chains and a studded belt', 1600, 2400), caption: 'Studio · leather trench' }, // REVIEW
  { photo: bp('portrait-knees', 'editorial', 'Bare-shouldered portrait, arms folded over the knees', 1600, 2400), caption: 'Portrait' }, // REVIEW
  { photo: bp('runway-leandro-castro', 'runway', 'Runway, an oversized grey coat with pink print over a plaid look', 1800, 2400, SOUBHIA), caption: 'Leandro Castro · Casa de Criadores 58' },
  { photo: bp('backstage-bw-closeup', 'backstage', 'Black and white backstage close-up, spiked hair and smudged eyeliner', 1600, 2400), caption: 'Backstage' }, // REVIEW
  { photo: bp('editorial-wine-gloves', 'editorial', 'Grey suit and wine-red gloves, seated', 1024, 1536), caption: 'Tailoring · wine gloves' }, // REVIEW
  { photo: bp('studio-leather-front', 'editorial', 'Studio, brown leather jacket, white tank top and jeans', 1600, 2400), caption: 'Studio · brown leather' }, // REVIEW
  { photo: bp('runway-dayony-moura', 'runway', 'Runway, cropped black jacket with laced cuffs over a white shirt, black trousers and a cap', 1800, 2400, SOUBHIA), caption: 'Dayony Moura · Casa de Criadores 58' },
  { photo: bp('editorial-forca-asphalt', 'editorial', 'Lying on cracked asphalt in black leather and tan boots', 1920, 2400), caption: 'FORCA · asphalt' }, // REVIEW
  { photo: bp('backstage-bw-leather', 'backstage', 'Black and white backstage portrait, spiked hair, leather jacket', 1600, 2400), caption: 'Backstage' }, // REVIEW
  { photo: bp('studio-trench-motion', 'editorial', 'Studio, black leather trench swinging open, sunglasses', 1600, 2400), caption: 'Studio · leather trench' }, // REVIEW
  { photo: bp('portrait-knit', 'editorial', 'Portrait in an olive knit over a light blue shirt', 1600, 2400), caption: 'Portrait' }, // REVIEW
  { photo: bp('runway-a-la-garconne', 'runway', 'Runway, plaid jacket with a black collar and matching trousers', 770, 1024), caption: 'À La Garçonne · SPFW 2026' },
  { photo: bp('editorial-sweater', 'editorial', 'Black and white full-length portrait, dark V-neck sweater over a white shirt', 1066, 1600), caption: 'Classic · V-neck' }, // REVIEW
  { photo: bp('backstage-trio-blue', 'backstage', 'Backstage with two other models against a blue wall, leather and fur', 2400, 1601), caption: 'Backstage' }, // REVIEW
  { photo: bp('studio-blazer-bag', 'editorial', 'Studio, black blazer, shorts, white socks and loafers, a leather bag', 1600, 2400), caption: 'Studio · black blazer' }, // REVIEW
  { photo: bp('editorial-blue-shirt', 'editorial', 'Close portrait in an open blue floral shirt and a tooth pendant', 640, 853), caption: 'Portrait · floral shirt' }, // REVIEW
  { photo: bp('studio-leather-profile', 'editorial', 'Studio, brown leather jacket, three-quarter profile', 1600, 2400), caption: 'Studio · brown leather' }, // REVIEW
  { photo: bp('runway-leandro-castro-finale', 'runway', 'Runway line-up of models, Marlon in the grey printed coat on the right', 2400, 1600, SOUBHIA), caption: 'Leandro Castro · Casa de Criadores 58' },
  { photo: bp('backstage-bw-profile', 'backstage', 'Black and white profile, spiked hair', 1601, 2400), caption: 'Backstage' }, // REVIEW
  { photo: bp('studio-trench-kick', 'editorial', 'Studio, black leather trench mid-kick', 1889, 2400), caption: 'Studio · leather trench' }, // REVIEW
  { photo: bp('editorial-bw-hands', 'editorial', 'Black and white, hands in the hair, open printed shirt', 720, 891), caption: 'Black and white' }, // REVIEW
  { photo: bp('portrait-shoulders', 'editorial', 'Close portrait, bare shoulders', 1066, 1600), caption: 'Portrait' }, // REVIEW
  { photo: bp('studio-leather-pockets', 'editorial', 'Studio, brown leather jacket, hands in the pockets of wide jeans', 1660, 2400), caption: 'Studio · brown leather' }, // REVIEW
  { photo: bp('backstage-a-la-garconne', 'backstage', 'Backstage in the plaid look, next to another model in a painted vest', 683, 1024), caption: 'À La Garçonne · backstage' },
  { photo: bp('studio-trench-open', 'editorial', 'Studio, open leather trench over a tank top, printed trousers', 1600, 2400), caption: 'Studio · leather trench' }, // REVIEW
  { photo: bp('editorial-bw-attitude', 'editorial', 'Black and white, open printed shirt, middle finger up', 640, 853), caption: 'Black and white' }, // REVIEW
  { photo: bp('portrait-seated', 'editorial', 'Bare-shouldered portrait, seated, hand on the shoulder', 1600, 2400), caption: 'Portrait' }, // REVIEW
  { photo: bp('backstage-trio-bw', 'backstage', 'Black and white backstage with two other models, leather and fur', 1601, 2400), caption: 'Backstage' }, // REVIEW
  { photo: bp('studio-blazer-shorts', 'editorial', 'Studio, black blazer and shorts, glasses', 1600, 2400), caption: 'Studio · black blazer' }, // REVIEW
]

// Runway clips (encoded from the videos in Marlon's Drive; muted). SPFW clips carry the SPFW broadcast mark.
const films: Film[] = [
  { src: '/video/film-forca.mp4', poster: '/video/film-forca.jpg', title: 'FORCA · SPFW 2026', credit: null, width: 1280, height: 720 }, // TODO: credit (SPFW broadcast)
  { src: '/video/film-a-la-garconne.mp4', poster: '/video/film-a-la-garconne.jpg', title: 'À La Garçonne · SPFW 2026', credit: null, width: 1080, height: 810 }, // TODO: credit (SPFW broadcast)
  { src: '/video/film-leandro-castro.mp4', poster: '/video/film-leandro-castro.jpg', title: 'Leandro Castro · Casa de Criadores 58', credit: null, width: 1232, height: 828 }, // TODO: credit
  { src: '/video/film-dayony-moura.mp4', poster: '/video/film-dayony-moura.jpg', title: 'Dayony Moura · Casa de Criadores 58', credit: null, width: 1156, height: 646 }, // TODO: credit
]

export const site: Site = {
  tagline: 'Model · São Paulo',
  base: 'São Paulo, Brazil',
  availability: 'Available worldwide',
  languages: ['Portuguese', 'Some English'],

  measurements: {
    height: '1.93 m',
    chest: '92',
    waist: '70',
    hips: '92',
    shoes: '43 BR',
    hair: 'Blond',
    eyes: 'Brown',
    // 193 cm = 75.98 in · 92 cm = 36.2 in · 70 cm = 27.6 in. Shoes: BR sizes don't map exactly to EU/US (TODO: ask Marlon)
    imperial: { height: '6\'4"', chest: '36"', waist: '27.5"', hips: '36"' },
  },

  contact: {
    email: 'marlonpiresdemelo@gmail.com',
    instagram: {
      handle: '@marlonmellopirez',
      url: 'https://www.instagram.com/marlonmellopirez/',
    },
    whatsapp: '5544999779490', // +55 (44) 99977-9490, from Marlon
    whatsappButton: { label: 'WhatsApp', aria: 'Message on WhatsApp' }, // REVIEW
  },

  compositeHref: '/composite.pdf',

  work: [
    {
      event: 'São Paulo Fashion Week',
      year: 2026,
      kind: 'runway',
      shows: [{ designer: 'FORCA' }, { designer: 'À La Garçonne' }],
    },
    {
      event: 'Casa de Criadores 58',
      year: 2026,
      month: 'Nov',
      kind: 'runway',
      shows: [
        { designer: 'Dayony Moura' }, // spelling as in Marlon's Drive
        { designer: 'Leandro Castro' },
      ],
    },
  ],

  editorials: [
    // TODO: real editorials (title, year, credit, photos). Placeholder, not a fact.
    { title: 'Editorial · to be confirmed', year: 2026, credit: 'Credit to be confirmed', photos: [], todo: true },
  ],

  photos: Object.values(photos),

  home: {
    hero: photos.hero,
    reveal: photos.asphalt,
    nav: [
      { label: 'Highlights', to: '#highlights' },
      { label: 'Timeline', to: '#timeline' },
      { label: 'Bio', to: '#bio' },
      { label: 'Book', to: '#book' },
    ],
    // REVIEW: wording (reference had placeholder text). No "campaign": none confirmed yet.
    meta: [
      [{ text: '1.93 m', strong: true }, { text: ' · season ' }, { text: '2026', strong: true }],
      [{ text: 'runway · editorial' }],
    ],
  },

  highlights: {
    kicker: '02 · highlights',
    title: ['Highlights', 'Selected'],
    intro: 'From punk to tailoring. Runway and editorial, São Paulo, 2026.', // REVIEW
    // punk and classic side by side (the classic looks are the counterpoint)
    frames: [
      { photo: photos.work01, caption: 'Tailoring · wine gloves', size: 'a' }, // REVIEW: caption
      { photo: photos.runwayOrange, caption: 'Runway · leather', size: 'b' }, // REVIEW: caption
      { photo: photos.work03, caption: 'Runway · cropped jacket', size: 'c' }, // REVIEW: caption
      { photo: photos.work04, caption: 'Portrait · black and white', size: 'b', bw: true }, // REVIEW: caption
      { photo: photos.sweater, caption: 'Classic · V-neck and shirt', size: 'a' }, // REVIEW: caption
      { photo: photos.work06, caption: 'Backstage · spiked hair', size: 'c' }, // REVIEW: caption
    ],
    viewFull: 'View full size', // REVIEW
    closing: photos.interlude,
    ribbon: ['Model', 'São Paulo', 'Runway', 'Editorial'],
  },

  timeline: {
    kicker: '03 · timeline',
    title: 'Timeline',
    sampleNote: 'sample content · entries to be confirmed with Marlon', // REVIEW
  },

  book: {
    open: 'View full book', // REVIEW
    title: 'Book',
    close: 'Close',
    filters: { all: 'All', runway: 'Runway', editorial: 'Editorial', backstage: 'Backstage', film: 'Film' },
    prev: 'Previous',
    next: 'Next',
    share: 'Share', // REVIEW
    copied: 'Link copied', // REVIEW
    items: bookItems,
    films,
  },

  loader: {
    topLeft: ['Model · São Paulo', 'Runway · Editorial'], // REVIEW
    topRight: 'São Paulo — Brazil', // REVIEW
    bottomLeft: 'Season 2026', // REVIEW
    ariaLabel: 'Loading',
  },

  portal: {
    eyebrow: '04 · bio · restless, ambitious, warrior', // REVIEW
    line: 'bio · restless · ambitious · warrior', // REVIEW
  },

  bio: {
    words: ['Restless', 'Ambitious', 'Warrior'],
    offDuty: ['Basketball', 'PC games'],
    kicker: '04 · bio',
    photo: photos.sweater,
    aside: '/ São Paulo · available worldwide', // REVIEW
    // REVIEW: written by the AI from the brief only (no facts added). Replace with Marlon's own words.
    lead: 'Model based in São Paulo, Brazil. *Restless,* *ambitious,* a *warrior.* From *punk* to tailoring, runway and editorial.',
    factLabels: { offDuty: 'Off duty', languages: 'Languages' },
    contact: {
      title: 'Measures · contact',
      note: 'São Paulo, Brazil · available worldwide · Portuguese, some English', // REVIEW
    },
    privacy: 'Privacy · No cookies. No tracking.',
    backToTop: 'Back to top', // REVIEW
    creditsFallback: 'Photography credits to be confirmed', // TODO: replace once photo credits are known
    creditsPartial: 'other photography credits to be confirmed', // REVIEW
  },

  meta: {
    title: 'Marlon Mello · Model · São Paulo',
    description:
      'Marlon Mello, model based in São Paulo, Brazil. 1.93 m. Runway and editorial. Available worldwide.', // REVIEW
    domain: 'marlonmello.com', // not verified
  },
}

export { photos }

const KIND_LABEL = { runway: 'Runway', editorial: 'Editorial' } as const

/** Timeline rows, newest first: every runway show of every season, then the editorials.
 *  Placeholders (todo: true) stay out of the public page until the real entry arrives. */
export const timelineEntries: TimelineEntry[] = [
  ...site.work.flatMap((season) =>
    season.shows.map((show) => ({
      year: season.year,
      kind: KIND_LABEL[season.kind],
      title: show.designer,
      detail: `${season.event} · ${season.month ? `${season.month} ` : ''}${season.year}`,
      todo: false,
    })),
  ),
  ...site.editorials.map((e) => ({
    year: e.year,
    kind: KIND_LABEL.editorial,
    title: e.title,
    detail: e.credit,
    todo: !!e.todo,
  })),
]
  .filter((e) => !e.todo)
  .sort((a, b) => b.year - a.year)
