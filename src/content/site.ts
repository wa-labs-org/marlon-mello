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
  height: string
  chest: string
  waist: string
  hips: string
  shoes: string
  hair: string
  eyes: string
}

export interface Show {
  designer: string
  /** Optional show photo */
  photo?: Photo
}

export interface Season {
  event: string
  year: number
  kind: 'runway' | 'editorial'
  shows: Show[]
}

export interface Editorial {
  title: string
  year: number
  credit: string
  photos: Photo[]
}

export interface Contact {
  email: string
  instagram: { handle: string; url: string }
  /** E.164 digits for wa.me links. null = not provided yet */
  whatsapp: string | null
}

/** A line of mono text; strong segments render in paper. */
export type MetaLine = { text: string; strong?: boolean }[]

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
    /** Also used, blurred by CSS, for the veil-lift blur layer */
    hero: Photo
    nav: { label: string; to: string }[]
    /** Bottom-right corner, desktop only */
    meta: MetaLine[]
  }
  bio: {
    words: [string, string, string]
    offDuty: string[]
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
    // TODO: 10.1 MB PNG — compress (WebP/AVIF + JPG fallback, ~2400px wide) before launch
    src: '/img/hero3.png',
    alt: 'Marlon walking the runway against an orange backdrop, in a black leather jacket and leather trousers', // REVIEW
    credit: null, // TODO: credit
    kind: 'runway',
    width: 4095,
    height: 2305,
  },
  runwayOrange: {
    src: '/img/hero.jpg',
    alt: 'Marlon on the runway against an orange backdrop, wearing a leather jacket',
    credit: null, // TODO: credit
    kind: 'runway',
    width: 812,
    height: 1078,
  },
  work01: {
    src: '/img/work-01.jpg',
    alt: 'Marlon in a grey suit with wine-red gloves',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
  },
  work02: {
    src: '/img/work-02.jpg',
    alt: 'Close portrait in a blue floral shirt',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
  },
  work03: {
    src: '/img/work-03.jpg',
    alt: 'Runway look with a cropped black jacket',
    credit: null, // TODO: credit — Casa de Criadores · Dayony Moura (Marcelo Soubhia / @agfotosite) may be one of these; confirm which file
    kind: 'runway', // REVIEW: kind
  },
  work04: {
    src: '/img/work-04.jpg',
    alt: 'Black and white portrait, hands in the hair',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
  },
  work05: {
    src: '/img/work-05.jpg',
    alt: 'Black blazer, shorts and loafers',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
  },
  work06: {
    src: '/img/work-06.jpg',
    alt: 'Backstage, spiked hair',
    credit: null, // TODO: credit
    kind: 'backstage', // REVIEW: kind
  },
  interlude: {
    src: '/img/interlude.jpg',
    alt: 'Close portrait, bare shoulders',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
  },
  sweater: {
    src: '/img/bed.jpg',
    alt: 'Black and white full-length portrait in a dark V-neck sweater over a white shirt and black trousers',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
  },
} satisfies Record<string, Photo>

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
  },

  contact: {
    email: 'marlonpiresdemelo@gmail.com',
    instagram: {
      handle: '@marlonmellopirez',
      url: 'https://www.instagram.com/marlonmellopirez/',
    },
    whatsapp: null, // TODO: ask Marlon for the number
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
      kind: 'runway',
      shows: [
        { designer: 'Dayony Moura' }, // TODO: confirm spelling
        { designer: 'Leandro Castro' },
      ],
    },
  ],

  editorials: [], // TODO: editorials (title, year, credit, photos)

  photos: Object.values(photos),

  home: {
    hero: photos.hero,
    nav: [
      { label: 'Highlights', to: '#highlights' },
      { label: 'Timeline', to: '#timeline' },
      { label: 'Bio', to: '#bio' },
    ],
    // REVIEW: wording (reference had placeholder text). No "campaign": none confirmed yet.
    meta: [
      [{ text: '1.93 m', strong: true }, { text: ' · season ' }, { text: '2026', strong: true }],
      [{ text: 'runway · editorial' }],
    ],
  },

  bio: {
    words: ['Restless', 'Ambitious', 'Warrior'],
    offDuty: ['Basketball', 'PC games'],
  },

  meta: {
    title: 'Marlon Mello — Model, São Paulo',
    description:
      'Marlon Mello, model based in São Paulo, Brazil. 1.93 m. Runway and editorial. Available worldwide.', // REVIEW
    domain: 'marlonmello.com', // not verified
  },
}

export { photos }
