/**
 * Site-wide constants for FightMedics, carried over verbatim from the previous site
 * (shared bundle app-Dz17qmPs.js, /consent.js and the home page <head>).
 *
 * Copy is stored in the case it was written in. The old design upper-cased most labels
 * with CSS (text-transform), so do not read that styling back into these strings.
 */

/* ------------------------------------------------------------------ */
/* Shared shapes                                                       */
/* ------------------------------------------------------------------ */

/** One run of text. Copy that contains a link, emphasis or a run-time value is an array of these. */
export type TextPart = {
  readonly text: string;
  /** Present when the run is a link. */
  readonly href?: string;
  /** The old site opened this link in a new tab (target="_blank" rel="noopener"). */
  readonly newTab?: boolean;
  /** rel value the old site set on a same-tab link. */
  readonly rel?: string;
  /** Bold run (<b>). */
  readonly strong?: boolean;
  /** Monospace run (class "mono"): references, storage keys. */
  readonly mono?: boolean;
  /** Dimmed run (class "dim"), used once in the closing statement. */
  readonly dim?: boolean;
  /** Accent-coloured run or line. */
  readonly accent?: boolean;
  /** Link carries the data-cookie-settings attribute: a click reopens the consent banner. */
  readonly cookieSettings?: boolean;
  /** A <button> that looks like a link and runs an action instead of navigating. */
  readonly action?: 'emailFallback';
  /** The text is a placeholder filled at run time: "{ref}" is the reference the CRM returns. */
  readonly slot?: 'ref';
};

/** A paragraph or line made of several runs. Join the `text` values to get the plain sentence. */
export type RichText = readonly TextPart[];

/** A plain link. */
export type LinkItem = {
  readonly label: string;
  readonly href: string;
  readonly newTab?: boolean;
  readonly cookieSettings?: boolean;
};

/* ------------------------------------------------------------------ */
/* Organisation                                                        */
/* ------------------------------------------------------------------ */

export const site = {
  name: 'FightMedics',
  /** The wordmark is set as two runs; the second ("Medics") took the accent colour. */
  nameParts: ['Fight', 'Medics'],
  /** Canonical origin and home URL. */
  origin: 'https://fightmedics.com',
  url: 'https://fightmedics.com/',
  /** How the gallery profile linked back to the site (no trailing slash in the href). */
  domainLink: { label: 'fightmedics.com', href: 'https://fightmedics.com' },
  lang: 'en-GB',
  themeColor: '#04060A',

  straplines: {
    /** In the document title and under the logo in the opening animation. */
    primary: 'In Your Corner',
    /** Last item of the footer bar. */
    footer: 'In your corner',
  },

  /** <title> and descriptions of the home page. */
  title: 'FightMedics | In Your Corner',
  metaDescription:
    "Doctor and paramedic led medical cover for combat sports events. FightMedics: in the fighter's corner when it matters most.",
  ogDescription: 'Doctor and paramedic led medical cover for combat sports events.',
  /** Pattern of every other page title: "<page> | FightMedics". */
  titleSuffix: ' | FightMedics',

  email: 'info@fightmedics.com',
  emailHref: 'mailto:info@fightmedics.com',

  phone: {
    display: '07421 354999',
    href: 'tel:+447421354999',
    /** As written in the JSON-LD. */
    international: '+44 7421 354999',
  },

  hours: {
    /** Contact block on the home page. */
    contact: 'Mon–Sun · 0900–2200',
    /** Hero facts strip and gallery profile ("Lines open"). */
    linesOpen: '0900–2200, 7 days',
    /** In running text on the coaches and terms pages. */
    inText: '0900–2200, every day',
    /** Foot of the mobile menu, with the town. */
    menuFoot: 'Nottingham · 0900–2200',
    opens: '09:00',
    closes: '22:00',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  },

  address: {
    /** Two display lines, as in the footer and contact block. */
    lines: ['Ground Floor, Strelley Hall', 'Nottingham NG8 6PE'],
    /** One line, as in the privacy notice and terms. */
    oneLine: 'Ground Floor, Strelley Hall, Nottingham NG8 6PE',
    street: 'Ground Floor, Strelley Hall',
    locality: 'Nottingham',
    postcode: 'NG8 6PE',
    country: 'GB',
    /** "Base" value in the hero facts strip and gallery profile. */
    base: 'Nottingham, UK',
    areaServed: 'United Kingdom',
  },

  instagram: {
    url: 'https://www.instagram.com/fightmedics/',
    handle: '@fightmedics',
    label: 'Instagram',
  },

  /** Sentence reused in both form success messages. */
  replyPromise: 'We reply within one working day.',

  images: {
    logo: '/logo.png',
    ogImage: 'https://fightmedics.com/og-image.png',
    favicon: '/favicon.ico',
    favicon32: '/favicon-32.png',
    favicon16: '/favicon-16.png',
    appleTouchIcon: '/apple-touch-icon.png',
  },
} as const;

/* ------------------------------------------------------------------ */
/* CRM (records system) and learning platform                          */
/* ------------------------------------------------------------------ */

/** The CRM at crm.fightmedics.com: public JSON API plus the fighter record sign-in. */
export const crm = {
  baseUrl: 'https://crm.fightmedics.com',
  /** Host as shown in running text (the old code stripped the scheme from baseUrl). */
  host: 'crm.fightmedics.com',
  /** "View my record" for fighters: date of birth plus a code sent to their phone. */
  fighterRecordUrl: 'https://crm.fightmedics.com/me',
  fighterRecordLabel: 'crm.fightmedics.com/me',
  endpoints: {
    /** POST, JSON. Both forms on the home page. */
    enquiries: 'https://crm.fightmedics.com/api/public/enquiries',
    /** GET. "Recent cards we covered" on the home page and the photo grid on /gallery/. */
    eventsCovered: 'https://crm.fightmedics.com/api/public/events-covered',
    /** GET. Suspension minimums, return stages and head injury advice on /coaches/. */
    standard: 'https://crm.fightmedics.com/api/public/standard',
  },
} as const;

/** The learning platform for enrolled course members. */
export const learning = {
  url: 'https://learning.fightmedics.com',
  label: 'Course login',
} as const;

/** Body of POST /api/public/enquiries. Form values are sent as strings; blank optional fields are "". */
export type EnquiryPayload = {
  name: string;
  email: string;
  /** Request-cover form: the "What you need" option text. Course form: "Course & certification enquiry". */
  type: string;
  message: string;
  /** Honeypot. Always "" from a person. */
  website: string;
  /** Request-cover form only. */
  org?: string;
  phone?: string;
  /** YYYY-MM-DD from the date input, or "". */
  date?: string;
  /** One of the sport values, or "". */
  sport?: string;
  venue?: string;
  size?: string;
  /** "How did you hear about us?" value, or null when left blank. Request-cover form only. */
  channel_hint?: string | null;
  /** ?utm_source= of the page the form was sent from, or null. */
  utm_source: string | null;
  /** ?utm_medium= of the page the form was sent from, or null. */
  utm_medium: string | null;
  /** The page that sent the visitor here (another page of this site is given without its query string), or null. */
  referrer: string | null;
};

/** Response of POST /api/public/enquiries, as the old code read it. */
export type EnquiryResponse = { ok: true; ref: string } | { ok?: false; error?: string };

/** One photo of a covered event (GET /api/public/events-covered). */
export type CoveredEventPhoto = {
  url: string;
  caption?: string | null;
  /** Names of the fighters pictured. */
  fighters?: readonly string[] | null;
};

/** One covered event (GET /api/public/events-covered → { events: CoveredEvent[] }). */
export type CoveredEvent = {
  id: string | number;
  /** YYYY-MM-DD. */
  date: string;
  name: string;
  /** mma | boxing | kickboxing | muay_thai | grappling | bare_knuckle | other */
  sport?: string | null;
  promoter?: string | null;
  venue_city?: string | null;
  venue?: string | null;
  photos?: readonly CoveredEventPhoto[] | null;
};

export type EventsCoveredResponse = { events?: readonly CoveredEvent[] };

/** One row of the suspension table (GET /api/public/standard). */
export type SuspensionMinimum = {
  label: string;
  min_days?: number | null;
  indefinite?: boolean;
  doctor_sets?: boolean;
  before_return?: string | null;
  staged_return?: boolean;
};

/** GET /api/public/standard, as the old coaches page read it. */
export type StandardResponse = {
  suspensions: readonly SuspensionMinimum[];
  stages: readonly string[];
  head_injury_advice?: { title?: string | null; paragraphs?: readonly string[] | null } | null;
};

/* ------------------------------------------------------------------ */
/* Analytics, consent and browser storage                              */
/* ------------------------------------------------------------------ */

export const analytics = {
  /** Google Tag Manager container. Loaded only after the visitor presses Accept. */
  gtmId: 'GTM-NG8SVTD2',
  gtmScriptUrl: 'https://www.googletagmanager.com/gtm.js?id=GTM-NG8SVTD2',
} as const;

/** Keys the old site wrote in the browser. The privacy notice describes all three. */
export const storage = {
  /** localStorage: "granted" or "denied". */
  consentKey: 'fm:consent',
  /** sessionStorage: how the visit arrived (campaign tags, referring site); kept only once analytics is accepted. */
  arrivalKey: 'fm:arrival',
  /** Cache Storage name prefix used by the service worker (/sw.js), e.g. "fm-1796303758564". */
  serviceWorkerCachePrefix: 'fm-',
  serviceWorkerUrl: '/sw.js',
} as const;

/** The cookie banner built by /consent.js. */
export const cookieConsent = {
  ariaLabel: 'Cookie consent',
  heading: 'Can we measure visits?',
  body: [
    {
      text: 'We would like to use Google Tag Manager to count visits and see which pages help. It sets cookies and sends data to Google. Nothing loads unless you accept. See our ',
    },
    { text: 'privacy and cookies page', href: '/privacy/#cookies' },
    { text: '.' },
  ],
  /** Order as shown: Reject first, then Accept. `value` is what is stored under fm:consent. */
  buttons: [
    { label: 'Reject', value: 'denied' },
    { label: 'Accept', value: 'granted' },
  ],
  /** Any element with this attribute reopens the banner when clicked. */
  reopenAttribute: 'data-cookie-settings',
  /** Attribute on the two banner buttons that carries the choice. */
  choiceAttribute: 'data-fm',
} as const satisfies {
  readonly body: RichText;
  readonly [key: string]: unknown;
};

/* ------------------------------------------------------------------ */
/* Structured data                                                     */
/* ------------------------------------------------------------------ */

/** JSON-LD from the home page <head>, unchanged. */
export const organisationJsonLd = {
  '@context': 'https://schema.org',
  '@type': ['MedicalBusiness', 'LocalBusiness'],
  '@id': 'https://fightmedics.com/#business',
  name: 'FightMedics',
  description:
    'Doctor and paramedic led medical cover for combat sports events: MMA, boxing, kickboxing, Muay Thai and grappling.',
  url: 'https://fightmedics.com/',
  logo: 'https://fightmedics.com/logo.png',
  image: 'https://fightmedics.com/og-image.png',
  email: 'info@fightmedics.com',
  telephone: '+44 7421 354999',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Ground Floor, Strelley Hall',
    addressLocality: 'Nottingham',
    postalCode: 'NG8 6PE',
    addressCountry: 'GB',
  },
  areaServed: { '@type': 'Country', name: 'United Kingdom' },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '09:00',
      closes: '22:00',
    },
  ],
  sameAs: ['https://www.instagram.com/fightmedics/'],
} as const;

/* ------------------------------------------------------------------ */
/* Navigation and footer (every page)                                  */
/* ------------------------------------------------------------------ */

/**
 * Primary navigation, in order. `anchor` items are sections of the home page: the old site
 * linked them as "#id" on the home page and "/#id" everywhere else. `href` here is the
 * form that works from any page.
 */
export const nav = {
  ariaLabel: 'Primary',
  brand: {
    parts: ['Fight', 'Medics'],
    logo: '/logo.png',
    /** "#top" on the home page, "/" elsewhere. */
    href: '/',
    homeAnchor: '#top',
  },
  links: [
    { label: 'About', href: '/#capability', anchor: 'capability' },
    { label: 'Our standard', href: '/#standard', anchor: 'standard' },
    { label: 'Fighters', href: '/#fighters', anchor: 'fighters' },
    { label: 'Coaches', href: '/coaches/' },
    { label: 'Course', href: '/#course', anchor: 'course' },
    { label: 'Films', href: '/films/' },
    { label: 'Gallery', href: '/gallery/' },
    { label: 'FAQ', href: '/#faq', anchor: 'faq' },
    { label: 'Contact', href: '/#contact', anchor: 'contact' },
  ],
  /** Button at the right of the bar and at the foot of the mobile menu. */
  cta: { label: 'Request Cover', href: '/#contact', anchor: 'contact' },
  /** Mobile menu (a dialog below 1024px). */
  menu: {
    id: 'navDrawer',
    ariaLabel: 'Menu',
    navAriaLabel: 'Mobile',
    openLabel: 'Open menu',
    closeLabel: 'Close menu',
    /** Foot of the menu: the phone number as a link, then this line. */
    foot: { phone: { label: '07421 354999', href: 'tel:+447421354999' }, text: 'Nottingham · 0900–2200' },
  },
} as const;

/** Footer, identical on every page. */
export const footer = {
  columns: {
    cover: {
      label: 'Medical cover',
      body: 'Doctor and paramedic led cover for combat sports events across the UK.',
    },
    direct: {
      label: 'Direct',
      links: [
        { label: 'info@fightmedics.com', href: 'mailto:info@fightmedics.com' },
        { label: '07421 354999', href: 'tel:+447421354999' },
      ],
    },
    base: {
      label: 'Base',
      lines: ['Ground Floor, Strelley Hall', 'Nottingham NG8 6PE'],
    },
  },
  /** Oversized decorative wordmark between the columns and the bar (aria-hidden). */
  wordmark: 'FightMedics',
  /** "© 2026 FightMedics": the year was the current year at render time. */
  copyright: { prefix: '© ', suffix: ' FightMedics' },
  /** Links of the bottom bar, in order, between the copyright and the strapline. */
  links: [
    { label: 'Request cover', href: '/#contact' },
    { label: 'Fighters: view my record', href: 'https://crm.fightmedics.com/me' },
    { label: 'Course login', href: 'https://learning.fightmedics.com' },
    { label: 'Privacy & cookies', href: '/privacy/' },
    { label: 'Cookie settings', href: '/privacy/#cookies', cookieSettings: true },
    { label: 'Terms', href: '/terms/' },
    { label: 'Instagram', href: 'https://www.instagram.com/fightmedics/', newTab: true },
  ],
  strapline: 'In your corner',
} as const satisfies {
  readonly links: readonly LinkItem[];
  readonly [key: string]: unknown;
};

/** Shared wording of the two legal pages (/privacy/ and /terms/). */
export const legalPages = {
  /** Written before the date under the heading: "Last updated 2 December 2026". */
  updatedPrefix: 'Last updated ',
} as const;

/* ------------------------------------------------------------------ */
/* Existing URLs                                                       */
/* ------------------------------------------------------------------ */

/** Every page URL of the previous site. All of these must keep working. */
export const existingRoutes = [
  '/',
  '/films/',
  '/films/this-is-fightmedics/',
  '/films/when-to-stop-a-fight/',
  '/films/working-the-cuts-from-the-corner/',
  '/films/a-fighters-night-start-to-finish/',
  '/films/both-corners-one-medical-team/',
  '/films/what-the-cageside-team-watches/',
  '/films/how-we-run-fight-night/',
  '/films/inside-the-medical-room/',
  '/films/between-rounds/',
  '/films/after-the-final-bell/',
  '/modules/',
  '/coaches/',
  '/gallery/',
  '/privacy/',
  '/terms/',
] as const;

/** Server redirects observed on the previous site (the query string was kept). */
export const existingRedirects = [
  { from: '/contact', to: '/#contact', status: 308 },
  { from: '/contact/', to: '/#contact', status: 308 },
] as const;

/** Anchors other pages and outside links point at. */
export const anchors = {
  home: {
    top: 'top',
    hero: 'hero',
    capability: 'capability',
    standard: 'standard',
    /** Only present when the CRM returns covered events. */
    events: 'events',
    fighters: 'fighters',
    course: 'course',
    corner: 'corner',
    faq: 'faq',
    contact: 'contact',
  },
  privacy: {
    /** Target of the cookie banner's link and the footer's "Cookie settings". */
    cookies: 'cookies',
  },
} as const;
