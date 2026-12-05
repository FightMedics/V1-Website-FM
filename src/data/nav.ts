/** Site navigation. One source of truth for the header, the mobile menu and the footer. */
import { categories } from '../content.config';

export const services = [
  {
    slug: 'ringside-and-cage-side-cover',
    title: 'Ringside & cage-side cover',
    accent: 'cover',
    short: 'Doctors and paramedics at the apron for the whole card.',
  },
  {
    slug: 'emergency-readiness',
    title: 'Emergency readiness',
    accent: 'readiness',
    short: 'Kit checked, roles assigned and a route to definitive care.',
  },
  {
    slug: 'fighter-safety-pathway',
    title: 'Fighter safety pathway',
    accent: 'pathway',
    short: 'Screening, suspensions and a graduated return to sparring.',
  },
  {
    slug: 'event-and-promoter-support',
    title: 'Event & promoter support',
    accent: 'support',
    short: 'Medical planning, paperwork, risk assessment and reporting.',
  },
] as const;

export const researchCategories = Object.entries(categories).map(([slug, label]) => ({ slug, label }));

export type NavLink = { label: string; href: string; note?: string; external?: boolean };
export type NavItem = { label: string; href: string; children?: NavLink[]; feature?: { title: string; text: string; href: string; cta: string } };

export const mainNav: NavItem[] = [
  {
    label: 'Services',
    href: '/services/',
    children: services.map((s) => ({ label: s.title, href: `/services/${s.slug}/`, note: s.short })),
    feature: {
      title: 'Planning a show?',
      text: 'Tell us the date, the venue and the card size. You get a named medical lead and a written plan back.',
      href: '/contact/',
      cta: 'Request cover',
    },
  },
  {
    label: 'Research',
    href: '/research/',
    children: researchCategories.map((c) => ({ label: c.label, href: `/research/?topic=${c.slug}` })),
    feature: {
      title: 'Evidence, with the sources shown',
      text: 'Plain-English reviews of the combat sports medicine literature, every claim referenced.',
      href: '/research/',
      cta: 'All research',
    },
  },
  {
    label: 'Fighters & coaches',
    href: '/fighters/',
    children: [
      { label: 'For fighters', href: '/fighters/', note: 'What happens medically, from booking to back sparring.' },
      { label: 'For coaches', href: '/coaches/', note: 'Suspensions and the return to training, explained.' },
      { label: 'View my record', href: 'https://crm.fightmedics.com/me', note: 'Your suspension and return-to-contact stage.', external: true },
    ],
  },
  {
    label: 'Course',
    href: '/course/',
    children: [
      { label: 'Combat sports medical course', href: '/course/', note: 'Three levels on one ladder.' },
      { label: 'The nine modules', href: '/modules/', note: 'What the syllabus covers.' },
      { label: 'Course login', href: 'https://learning.fightmedics.com', note: 'Already enrolled.', external: true },
    ],
  },
  { label: 'Films', href: '/films/' },
  { label: 'Story', href: '/about/' },
];

export const footerNav = {
  services: services.map((s) => ({ label: s.title, href: `/services/${s.slug}/` })),
  explore: [
    { label: 'Research', href: '/research/' },
    { label: 'Films', href: '/films/' },
    { label: 'For fighters', href: '/fighters/' },
    { label: 'For coaches', href: '/coaches/' },
    { label: 'Medical course', href: '/course/' },
    { label: 'Gallery', href: '/gallery/' },
    { label: 'Our story', href: '/about/' },
  ],
  legal: [
    { label: 'Terms', href: '/terms/' },
    { label: 'Privacy & cookies', href: '/privacy/' },
  ],
};
