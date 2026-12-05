/**
 * The four services. Each is one of the four capabilities from the original home page.
 *
 * Grounding rule: every statement here about what FightMedics does is taken from the original
 * site's own copy (the capability items, the fighters' four steps, the promoter FAQ and the
 * request-cover section in ./home.ts). Nothing is added: no kit lists, ratios, response times,
 * prices or accreditations. Medical background belongs in the research articles, which each
 * service links to.
 */
import { capability, faq, fighters, requestCover } from './home';
import { services as serviceList } from './nav';

type Slug = (typeof serviceList)[number]['slug'];

export interface ServiceDetail {
  slug: Slug;
  title: string;
  /** Heading split around its serif accent phrase. */
  heading: { before: string; accent: string; after?: string };
  /** The capability paragraph from the original site, verbatim. */
  summary: string;
  description: string;
  covers: { title: string; text: string }[];
  night: { when: string; title: string; text: string }[];
  /** Questions from the promoter FAQ that bear on this service, by their exact wording. */
  faqQuestions: string[];
  /** Research articles to show, in order. Only those that exist are rendered. */
  research: string[];
  /** Other pages worth pointing to from this service. */
  links?: { label: string; href: string }[];
}

const item = (title: string) => {
  const found = capability.items.find((entry) => entry.title === title);
  if (!found) throw new Error(`No capability called "${title}"`);
  return found.body;
};

export const serviceDetails: ServiceDetail[] = [
  {
    slug: 'ringside-and-cage-side-cover',
    title: 'Ringside & cage-side cover',
    heading: { before: 'Ringside and cage-side', accent: 'cover' },
    summary: item('Ringside & cage-side cover'),
    description: 'Doctors and paramedics at the apron for the whole card: pre-fight checks, between-round assessment and the call to stop when it needs making.',
    covers: [
      { title: 'A doctor-led team at the apron', text: 'Doctors and paramedics positioned at the apron for the whole card.' },
      { title: 'A pre-fight medical for every fighter', text: 'An online questionnaire first, then an examination at the venue. A FightMedics doctor decides whether each fighter is fit to compete.' },
      { title: 'Assessment between rounds', text: 'During the bout the team assesses between rounds, advises on stoppages and treats injuries.' },
      { title: 'The call to stop', text: 'Made when it needs making, by clinicians who understand a stoppage decision.' },
      { title: 'A check after every bout', text: 'Every fighter is seen again after their bout. Anyone who needs time out leaves with a written suspension and a return-to-training plan.' },
      { title: 'Six sports, amateur and professional', text: 'MMA, boxing, kickboxing, Muay Thai, grappling and bare knuckle. Our medical standards follow SafeMMA and England Boxing practice.' },
    ],
    night: [
      { when: 'Before the first bell', title: 'Pre-fight checks', text: fighters.steps[1].body },
      { when: 'During the card', title: 'At the apron', text: 'The team is at the apron for the whole card. It assesses between rounds, advises on stoppages and treats injuries.' },
      { when: 'After each bout', title: 'Post-fight check', text: fighters.steps[2].body },
    ],
    faqQuestions: ['What does event medical cover include?', 'Which sports and rules do you cover?', 'Do you provide an ambulance?'],
    research: ['recognising-concussion-at-ringside', 'knockouts-and-stoppages-in-mma', 'facial-cuts-in-combat-sports', 'injury-rates-in-mixed-martial-arts', 'injury-rates-in-boxing', 'eye-injuries-in-combat-sports'],
  },
  {
    slug: 'emergency-readiness',
    title: 'Emergency readiness',
    heading: { before: 'Emergency', accent: 'readiness' },
    summary: item('Emergency readiness'),
    description: 'Airway, C-spine, catastrophic haemorrhage and the unconscious fighter: kit checked, roles assigned and rehearsed, with a defined route to definitive care.',
    covers: [
      { title: 'The emergencies we prepare for', text: 'Airway, C-spine, catastrophic haemorrhage and the unconscious fighter.' },
      { title: 'Kit checked', text: 'Checked before doors open.' },
      { title: 'Roles assigned and rehearsed', text: 'Everyone on the team knows their part before doors open.' },
      { title: 'A defined route to definitive care', text: 'Where a seriously injured fighter goes, and how, is settled in advance.' },
      { title: 'An ambulance on site', text: 'We can bring a paramedic crew and ambulance, or work alongside one you have booked. Bouts do not start without an ambulance on site.' },
    ],
    night: [
      { when: 'Before doors open', title: 'Checked and rehearsed', text: 'Kit is checked, and roles are assigned and rehearsed, with a defined route to definitive care.' },
      { when: 'During the card', title: 'Ambulance on site', text: 'Bouts do not start without an ambulance on site.' },
      { when: 'If the ambulance leaves', title: 'The card pauses', text: 'If it leaves with a patient, the card pauses until it is back or replaced.' },
    ],
    faqQuestions: ['Do you provide an ambulance?', 'What does event medical cover include?'],
    research: ['acute-subdural-haematoma-in-combat-sports', 'cardiac-arrest-at-combat-sports-events', 'cervical-spine-injury-in-combat-sports', 'emergency-action-plans-for-fight-nights', 'chokes-and-strangles-what-happens-in-the-brain', 'recognising-concussion-at-ringside'],
  },
  {
    slug: 'fighter-safety-pathway',
    title: 'Fighter safety pathway',
    heading: { before: 'Fighter safety', accent: 'pathway' },
    summary: item('Fighter safety pathway'),
    description: 'Fit-to-compete screening, concussion recognition, documented suspensions and a graduated return to sparring. Care that follows the fighter past fight night.',
    covers: [
      { title: 'Medical forms before fight night', text: 'Fighters fill in the form on their phone. Forms with anything that needs a closer look reach a doctor before fight night, not at the weigh-in.' },
      { title: 'Fit-to-compete screening', text: 'A FightMedics doctor reads the form, examines the fighter and decides whether they are fit to compete. The clearance is for that event only.' },
      { title: 'Concussion recognition', text: 'Part of the pathway. Our research articles set out what the published evidence supports.' },
      { title: 'Documented suspensions', text: 'If a fighter needs time out, the doctor explains the suspension and the return-to-contact stages before they leave.' },
      { title: 'A graduated return to sparring', text: 'A suspension ends only when a FightMedics doctor signs the fighter off, even after the date has passed.' },
      { title: 'A record the fighter can see', text: 'Any suspension, the return-to-contact stage and the tests we hold, in the fighter’s own record.' },
    ],
    night: fighters.steps.slice(0, 4).map((step) => ({ when: step.when, title: step.title, text: step.body })),
    faqQuestions: ['How do fighters do their medical forms?', "Can I see my fighters' medical answers?"],
    research: ['medical-suspensions-after-knockout', 'graduated-return-to-sparring-after-concussion', 'recognising-concussion-at-ringside', 'brain-imaging-for-fighter-licensing', 'repeated-head-impacts-and-long-term-brain-health', 'bloodborne-infection-screening-for-fighters', 'eye-injuries-in-combat-sports'],
    links: [
      { label: 'For fighters: what to expect', href: '/fighters/' },
      { label: 'For coaches: suspensions explained', href: '/coaches/' },
    ],
  },
  {
    slug: 'event-and-promoter-support',
    title: 'Event & promoter support',
    heading: { before: 'Event and promoter', accent: 'support' },
    summary: item('Event & promoter support'),
    description: 'Medical planning, sanctioning paperwork, risk assessment and incident reporting: the governance a commission, an insurer or a venue will ask you for.',
    covers: [
      { title: 'A named medical lead', text: 'Send a request and you get a written quote from a named medical lead, not a quote generator.' },
      { title: 'A medical plan and risk assessment', text: 'Written before the event, for your venue and your card.' },
      { title: 'Fighter forms, handled', text: 'We give you a link and a QR code to share with your fighters. Anyone who has fought with us before finds their history already filled in.' },
      { title: 'A live clearance list', text: 'On the night, a live list of which fighters are cleared, which you can see in your own promoter login.' },
      { title: 'Incident reports and the suspension list', text: 'Afterwards, the paperwork that a commission, insurer or venue will ask you for.' },
      { title: 'Fighters’ medical details stay private', text: 'You see whether each fighter is cleared to compete, not why. Medical details stay between the fighter and our clinicians.' },
    ],
    night: [
      { when: 'Before the event', title: 'Plan and risk assessment', text: 'A medical plan and risk assessment for your venue and card.' },
      { when: 'On the night', title: 'Who is cleared', text: 'A live list of which fighters are cleared, which you can see in your own promoter login.' },
      { when: 'Afterwards', title: 'Reports', text: 'The incident reports and suspension list that a commission, insurer or venue will ask you for.' },
    ],
    faqQuestions: ['What paperwork do you provide?', 'How much notice do you need?', 'What does it cost?', "Can I see my fighters' medical answers?"],
    research: ['who-regulates-combat-sports-medicine-in-the-uk', 'emergency-action-plans-for-fight-nights', 'weigh-in-rules-and-hydration-testing', 'medical-suspensions-after-knockout', 'bloodborne-infection-screening-for-fighters', 'brain-imaging-for-fighter-licensing'],
  },
];

/** The FAQ entries for a service, in the order the service lists them. */
export const faqFor = (service: ServiceDetail) =>
  service.faqQuestions.map((question) => faq.items.find((entry) => entry.question === question)).filter((entry) => entry !== undefined);

/** How a booking runs, start to finish. Each line restates an answer from the promoter FAQ. */
export const bookingSteps = [
  { n: '01', title: 'Send a request', text: 'Tell us the date, the venue and the card size, as soon as you have a date and venue, even before the card is final.' },
  { n: '02', title: 'Hear from a named medical lead', text: 'You get a written quote and, before the event, a medical plan and risk assessment for your venue and card.' },
  { n: '03', title: 'Fighters do their forms', text: 'We give you a link and a QR code to share. Forms with anything that needs a closer look reach a doctor before fight night.' },
  { n: '04', title: 'Cover on the night', text: 'A doctor-led team at the apron for the whole card, and a live list of which fighters are cleared.' },
  { n: '05', title: 'Paperwork afterwards', text: 'The incident reports and suspension list that a commission, insurer or venue will ask you for.' },
] as const;

export const servicesLead = requestCover.lead;
