/**
 * Copy for the films pages, carried over word for word from the previous site.
 *
 * `filmsIndex` is the films index page (/films/). `filmPage` holds the fixed labels that
 * every individual film page repeated around its own content (the content itself lives in
 * src/content/films/*.md). Change wording here only if the owner asks for it.
 */

export interface FilmsIndexCopy {
  /** Small label above the heading. */
  eyebrow: string;
  /** Second small label, shown beside the eyebrow. */
  kicker: string;
  /** The page heading as one line. */
  heading: string;
  /** The same heading as the previous site broke it over two lines. */
  headingLines: readonly [string, string];
  /** Intro paragraph under the heading. */
  intro: string;
  /** Closing line under the list of films. */
  disclaimer: string;
  /** The page's <title>. */
  seoTitle: string;
  /** The page's meta description. */
  description: string;
  /** Name of the collection in the page's structured data. */
  collectionName: string;
}

export const filmsIndex: FilmsIndexCopy = {
  eyebrow: 'Films',
  kicker: 'Fight night medicine, explained',
  heading: 'From our side of the cage',
  headingLines: ['From our side', 'of the cage'],
  intro:
    'Ten short films from fight night, each with an article that goes deeper: when a fight should be stopped, how cuts are worked between rounds, what the medical team is watching for and what happens after the final bell. Written for fighters, coaches, promoters and clinicians.',
  disclaimer:
    'General information, not medical advice for an individual. If you are worried about a head injury, call NHS 111.',
  seoTitle: 'Films | Fight Night Medicine, Explained | FightMedics',
  description:
    'Short films and in-depth articles from the FightMedics team: when to stop a fight, working cuts, concussion signs, post-fight suspensions and how a fight night runs medically.',
  collectionName: 'FightMedics films',
};

export interface FilmPageCopy {
  /** Byline shown with the date and reading time. */
  byline: string;
  /** Author name used in the article's structured data. */
  structuredDataAuthor: string;
  /** Shown in place of the player while a film has not been released. */
  comingSoon: { before: string; linkText: string; linkHref: string; after: string };
  /** Accessible label for the placeholder player: the film's own title, then this. */
  comingSoonLabelSuffix: string;
  /** Section headings. */
  inShortHeading: string;
  faqHeading: string;
  furtherReadingHeading: string;
  relatedHeading: string;
  /** Call-to-action strip near the foot of every film page. */
  cta: { lead: string; text: string; buttonLabel: string; buttonHref: string };
}

export const filmPage: FilmPageCopy = {
  byline: 'By the FightMedics team',
  structuredDataAuthor: 'FightMedics medical team',
  comingSoon: {
    before: 'Film coming soon. Follow ',
    linkText: '@fightmedics',
    linkHref: 'https://www.instagram.com/fightmedics/',
    after: ' for the release.',
  },
  comingSoonLabelSuffix: ': film coming soon',
  inShortHeading: 'In short',
  faqHeading: 'Questions we get asked',
  furtherReadingHeading: 'Further reading',
  relatedHeading: 'More films',
  cta: {
    lead: 'Running an event?',
    text: 'Doctor-led medical cover for combat sports across the UK.',
    buttonLabel: 'Request cover',
    buttonHref: '/#contact',
  },
};

/** "Film 06 · Concussion": the label on film cards. A film page's own header shows "Film 06". */
export const filmLabel = (number: number, section?: string): string =>
  `Film ${String(number).padStart(2, '0')}${section ? ` · ${section}` : ''}`;

/** "3 min read" */
export const readingTime = (minutes: number): string => `${minutes} min read`;
