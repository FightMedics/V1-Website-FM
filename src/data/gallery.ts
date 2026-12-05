/**
 * /gallery/ ("From the apron"), carried over verbatim from the previous site (gallery-CTb207cU.js).
 *
 * The photos are not stored here: the page fetched them from the CRM
 * (GET /api/public/events-covered, every photo of every covered event). See `CoveredEvent`
 * in ./site and integrations.md. Only photos of fighters who agreed to it are published.
 *
 * Note the typography: the error line used a curly apostrophe (’).
 */
import { site, type CoveredEvent, type CoveredEventPhoto, type RichText } from './site';

/** <head> of /gallery/. */
export const galleryMeta = {
  title: 'Gallery | FightMedics',
  description: 'Photographs from ringside and cage-side: FightMedics event medical cover across UK combat sports.',
  ogTitle: 'Gallery | FightMedics',
  ogDescription: 'Photographs from ringside and cage-side: FightMedics event medical cover.',
  canonical: 'https://fightmedics.com/gallery/',
  path: '/gallery/',
} as const;

export const galleryHeader = {
  eyebrow: 'Gallery',
  titleLines: ['From the', 'apron'],
} as const;

/** Profile block above the grid, laid out like a social media profile. */
export const galleryProfile = {
  ariaLabel: 'Profile',
  avatar: '/logo.png',
  /** Alt text of the avatar. */
  avatarAlt: 'FightMedics profile picture',
  name: 'FightMedics',
  nameParts: ['Fight', 'Medics'],
  role: 'Combat sports medical cover',
  bio: 'Doctor and paramedic led medical cover for combat sports events. Ringside and cage-side, from weigh-in to the final bell.',
  /** Opened in a new tab. */
  link: { label: 'fightmedics.com', href: 'https://fightmedics.com', newTab: true },
  /**
   * Three figures. "Photos" is the number of photos once they have loaded;
   * before that, and when loading fails, it shows `photosPlaceholder`.
   */
  stats: {
    photosLabel: 'Photos',
    photosPlaceholder: '…',
    fixed: [
      { label: 'Base', value: 'Nottingham, UK' },
      { label: 'Lines open', value: '0900–2200, 7 days' },
    ],
  },
} as const;

/** Two tabs under the profile: the current view, and a link out to Instagram. */
export const galleryTabs = {
  /** Label of the current view when the photo grid is shown. */
  grid: 'Grid',
  /** Label of the current view when the Instagram embed is shown instead (see `galleryEmbed`). */
  feed: 'Feed',
  instagram: { label: 'On Instagram ↗', href: site.instagram.url, newTab: true },
} as const;

/**
 * Optional Instagram feed embed. It was switched off: `src` is empty, so the photo grid shows.
 * With a `src`, an iframe of this height and title replaced the grid.
 */
export const galleryEmbed = {
  src: '',
  height: 720,
  label: 'Latest from @fightmedics',
} as const;

/** What the page says in place of the grid. */
export const galleryStates = {
  loading: 'Loading photos…',
  /** The CRM answered, with no photos. Two paragraphs. */
  empty: [
    [
      { text: 'Photos from our events are on their way.', strong: true },
      { text: ' We only publish photos of fighters who have agreed to it.' },
    ],
    [
      { text: 'Until then, see the latest on ' },
      { text: 'Instagram', href: site.instagram.url, newTab: true },
      { text: '.' },
    ],
  ],
  /** The request failed. */
  error: [
    { text: 'We couldn’t load the photos just now. See the latest on ' },
    { text: 'Instagram', href: site.instagram.url, newTab: true },
    { text: '.' },
  ],
} as const satisfies { readonly loading: string; readonly empty: readonly RichText[]; readonly error: RichText };

/** Wording built around each photo. "{…}" parts are filled in from the CRM data. */
export const galleryPhotoText = {
  /** Alt text when the photo has no caption. "{place}" is the event name, then ", " and its town or venue. */
  altFallback: 'FightMedics at {place}',
  /** Added to the caption when the photo names fighters; several names are joined with " and ". */
  withFighters: 'With {fighters}.',
  fightersJoin: ' and ',
  /** End of every caption. "{date}" is the month and year of the event, e.g. "Oct 2026". */
  placeAndDate: '{place}, {date}.',
  /** Accessible name of each grid cell. */
  openLabel: 'Open photo {n} of {total}: {alt}',
  /** Counter under the enlarged photo. */
  counter: '{n} / {total}',
} as const;

/** Photo viewer (a dialog over the page). */
export const galleryViewer = {
  ariaLabel: 'Photo viewer',
  close: 'Close',
  previous: 'Previous photo',
  next: 'Next photo',
} as const;

/** One cell of the grid, as the old page derived it from the CRM data. */
export type GalleryPhoto = {
  src: string;
  alt: string;
  caption: string;
  /** The event name, shown over the photo on hover and above the caption in the viewer. */
  tag: string;
};

/** Month and year of an event date (YYYY-MM-DD), e.g. "Oct 2026". Empty when the date is not valid. */
export function eventMonthYear(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

/** Turns one photo of one event into a grid cell, exactly as the old page did. */
export function toGalleryPhoto(event: CoveredEvent, photo: CoveredEventPhoto): GalleryPhoto {
  const t = galleryPhotoText;
  const fighters = (photo.fighters ?? []).join(t.fightersJoin);
  const place = [event.name, event.venue_city || event.venue].filter(Boolean).join(', ');
  return {
    src: photo.url,
    alt: photo.caption || t.altFallback.replace('{place}', () => place),
    caption: [
      photo.caption,
      fighters && t.withFighters.replace('{fighters}', () => fighters),
      t.placeAndDate.replace('{place}', () => place).replace('{date}', () => eventMonthYear(event.date)),
    ]
      .filter(Boolean)
      .join(' '),
    tag: event.name,
  };
}

/** Every photo of every event, in the order the CRM returns them. */
export function toGalleryPhotos(events: readonly CoveredEvent[]): GalleryPhoto[] {
  return events.flatMap((event) => (event.photos ?? []).map((photo) => toGalleryPhoto(event, photo)));
}

/** The whole page, in the order the old site showed it. */
export const galleryPage = {
  meta: galleryMeta,
  header: galleryHeader,
  profile: galleryProfile,
  tabs: galleryTabs,
  embed: galleryEmbed,
  states: galleryStates,
  photoText: galleryPhotoText,
  viewer: galleryViewer,
} as const;
