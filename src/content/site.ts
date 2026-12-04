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
    /** Shown when no photo credit is known yet */
    creditsFallback: string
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
    width: 933,
    height: 1400,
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
    credit: null, // TODO: credit — Casa de Criadores · Dayony Moura (Marcelo Soubhia / @agfotosite) may be one of these; confirm which file
    kind: 'runway', // REVIEW: kind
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
    src: '/img/work-05.jpg',
    alt: 'Black blazer, shorts and loafers',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
    width: 933,
    height: 1400,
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
    src: '/img/interlude.jpg',
    alt: 'Close portrait, bare shoulders',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
    width: 933,
    height: 1400,
  },
  sweater: {
    src: '/img/bed.jpg',
    alt: 'Black and white full-length portrait in a dark V-neck sweater over a white shirt and black trousers',
    credit: null, // TODO: credit
    kind: 'editorial', // REVIEW: kind
    width: 933,
    height: 1400,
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
    // 193 cm = 75.98 in · 92 cm = 36.2 in · 70 cm = 27.6 in. Shoes: BR sizes don't map exactly to EU/US (TODO: ask Marlon)
    imperial: { height: '6\'4"', chest: '36"', waist: '27.5"', hips: '36"' },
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
    closing: photos.interlude,
    ribbon: ['Model', 'São Paulo', 'Runway', 'Editorial'],
  },

  timeline: {
    kicker: '03 · timeline',
    title: 'Timeline',
    sampleNote: 'sample content · entries to be confirmed with Marlon', // REVIEW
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
    creditsFallback: 'Photography credits to be confirmed', // TODO: replace once photo credits are known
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

/** Timeline rows, newest first: every runway show of every season, then the editorials. */
export const timelineEntries: TimelineEntry[] = [
  ...site.work.flatMap((season) =>
    season.shows.map((show) => ({
      year: season.year,
      kind: KIND_LABEL[season.kind],
      title: show.designer,
      detail: `${season.event} · ${season.year}`,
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
].sort((a, b) => b.year - a.year)
