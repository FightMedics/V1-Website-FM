/**
 * Home page copy, carried over verbatim from the previous site (main-eL4Ut0t6.js), in page order.
 *
 * Copy is stored in the case it was written in; the old design upper-cased headings and labels
 * with CSS. Headings that broke over two or three lines are kept as `titleLines` (join with a
 * space for a single line). `RichText` values are arrays of runs: join their `text` for the
 * plain sentence.
 */
import { crm, footer, learning, site, type RichText } from './site';
import { course, pathway } from './modules';

/* ------------------------------------------------------------------ */
/* Shapes                                                              */
/* ------------------------------------------------------------------ */

export type SelectOption = {
  /** Value sent to the CRM. "" is the "nothing chosen" option. */
  readonly value: string;
  readonly label: string;
  /** The placeholder option cannot be picked again once another is chosen. */
  readonly disabled?: boolean;
};

export type FormField = {
  /** id of the control on the old site (label "for"); error text id was `${id}-err`. */
  readonly id: string;
  /** Form field name. See integrations.md for how names map onto the JSON body. */
  readonly name: string;
  readonly label: string;
  readonly type: 'text' | 'email' | 'tel' | 'date' | 'select' | 'textarea';
  readonly required: boolean;
  readonly placeholder?: string;
  readonly autocomplete?: string;
  readonly inputmode?: 'email' | 'tel';
  /** Shown under the field when it fails validation on submit. */
  readonly error?: string;
  /** Select options in order, including the blank first option where there is one. */
  readonly options?: readonly SelectOption[];
  /** Fields with the same row number sat side by side from 640px up. */
  readonly row: number;
};

export type FaqItem = {
  readonly question: string;
  readonly answer: RichText;
};

/* ------------------------------------------------------------------ */
/* <head>                                                              */
/* ------------------------------------------------------------------ */

export const homeMeta = {
  title: 'FightMedics | In Your Corner',
  description:
    "Doctor and paramedic led medical cover for combat sports events. FightMedics: in the fighter's corner when it matters most.",
  ogTitle: 'FightMedics | In Your Corner',
  ogDescription: 'Doctor and paramedic led medical cover for combat sports events.',
  canonical: 'https://fightmedics.com/',
  path: '/',
} as const;

/* ------------------------------------------------------------------ */
/* Opening animation and side rail (decorative chrome of the old hero)  */
/* ------------------------------------------------------------------ */

/** Full-screen opening animation, played once per tab unless reduced motion is on. */
export const intro = {
  /** Wordmark, animated as two runs. */
  mark: ['Fight', 'Medics'],
  strapline: 'In Your Corner',
  /** Shown instead of the animation on later visits while the 3D scene loads. */
  loading: 'Loading the arena',
  skipButton: 'Skip',
} as const;

/**
 * Vertical rail at the edge of the viewport (aria-hidden). The code shown changes with the
 * hero's scroll progress: the last entry whose `from` is at or below the progress wins.
 */
export const rail = {
  codes: [
    { from: 0, label: 'Sec 01 / Open' },
    { from: 0.16, label: 'Sec 02 / Exchange' },
    { from: 0.27, label: 'Sec 03 / Contact' },
    { from: 0.44, label: 'Sec 04 / Response' },
    { from: 0.63, label: 'Sec 05 / Treatment' },
    { from: 0.94, label: 'Sec 06 / Standing by' },
  ],
  postcode: 'NG8 6PE',
} as const;

/* ------------------------------------------------------------------ */
/* 1. Hero and scroll story                                            */
/* ------------------------------------------------------------------ */

/** Both hero panels carried the same two buttons. */
export const heroButtons = {
  /** The old hero button opened an email, not the form further down the page. */
  primary: { label: 'Request event cover', href: 'mailto:info@fightmedics.com' },
  secondary: { label: 'Call 07421 354999', href: 'tel:+447421354999' },
} as const;

export const hero = {
  sectionId: 'hero',
  /** aria-label of the hero section. */
  ariaLabel: 'FightMedics: a medical response, seconds after a knockdown',
  /** aria-label of the 3D canvas. */
  canvasAriaLabel: 'Two fighters in a three-dimensional octagon; a doctor treats the fallen fighter',

  /** Opening panel: what the page shows before any scrolling. */
  opening: {
    badge: 'Medical team ready',
    /** Three stacked lines; the middle one took the accent colour. Reads "Safety Meets Valor". */
    headlineLines: [{ text: 'Safety' }, { text: 'Meets', accent: true }, { text: 'Valor' }],
    body: 'Doctor and paramedic led medical cover for combat sports events. No complex jargon. Fighter-centred care, ringside, from weigh-in to the final bell.',
    buttons: heroButtons,
    /** Facts strip under the opening panel. */
    facts: [
      { label: 'Led by', value: 'Doctor & Paramedic' },
      { label: 'Aligned to', value: 'SafeMMA / England Boxing' },
      { label: 'Base', value: 'Nottingham, UK' },
      { label: 'Lines open', value: '0900–2200, 7 days' },
    ],
  },

  /** Closing panel: replaces the captions once the story has played out. */
  closing: {
    badge: "In the fighter's corner",
    /** Reads "When it Matters Most". */
    headlineLines: [{ text: 'When it' }, { text: 'Matters', accent: true }, { text: 'Most' }],
    body: "Doctor and paramedic led medical cover for combat sports events, at the fighter's side from weigh-in to the final bell.",
    buttons: heroButtons,
  },

  /** Decorative "broadcast" read-out beside the scene (aria-hidden). */
  hud: [
    [{ text: '● Live feed' }],
    [{ text: 'Cam ' }, { text: '01', strong: true }, { text: ' · Cage side' }],
    [{ text: 'Red corner ' }, { text: '/', strong: true }, { text: ' Blue corner' }],
    [{ text: 'Medical ' }, { text: 'standing by', strong: true }],
  ],

  /** Cue at the foot of the hero, visible until progress reaches 0.03. */
  scrollHint: 'Scroll',
} as const satisfies { readonly hud: readonly RichText[]; readonly [key: string]: unknown };

/**
 * The scroll story. Progress p runs 0 to 1 over the pinned hero
 * (p = scrollY / (hero height - viewport height); the hero was 520vh tall, 420vh below 768px).
 * Each caption has an eyebrow and two lines; the second line took the accent colour.
 * Captions carry no body text: the only body copy in the story is in the two hero panels.
 */
export const story = {
  /** Opening panel: fully visible up to p = 0.05, gone by p = 0.13. */
  openingWindow: { from: 0, fadeOutFrom: 0.05, to: 0.13 },
  captions: [
    {
      from: 0.1,
      to: 0.22,
      eyebrow: 'Fight night · Round one',
      lines: ['Two athletes. One cage.', 'Every eventuality planned for.'],
    },
    {
      from: 0.3,
      to: 0.48,
      eyebrow: 'T+0 seconds',
      lines: ['A heavy shot lands.', 'This is the moment that matters.'],
    },
    {
      from: 0.54,
      to: 0.76,
      eyebrow: 'T+4 seconds · Doctor cage-side',
      lines: ['Assessed. Protected. Cared for,', 'before the crowd draws breath.'],
    },
  ],
  /** Each caption fades in and out over this much progress at either end of its window. */
  captionFade: 0.05,
  /** Closing panel: starts to appear at p = 0.78, fully visible from p = 0.86 to the end. */
  closingWindow: { from: 0.78, fullFrom: 0.86, to: 1 },
  /** The scroll cue is shown only while p is below this. */
  scrollHintUntil: 0.03,
} as const;

/* ------------------------------------------------------------------ */
/* 2. What we put at ringside                                          */
/* ------------------------------------------------------------------ */

export const capability = {
  sectionId: 'capability',
  eyebrow: 'Operational Capability',
  titleLines: ['What we put', 'at ringside'],
  lead: 'A medical team briefed on the sport, not just the protocol. We plan the event with you, staff it with clinicians who understand a stoppage decision, and stay until the last fighter is cleared.',
  /** Four capabilities. `status` is the small state word under each; `accent` its colour on the old site. */
  items: [
    {
      title: 'Ringside & cage-side cover',
      body: 'Doctors and paramedics positioned at the apron for the whole card: pre-fight checks, between-round assessment, and the call to stop when it needs making.',
      status: 'Active',
      accent: 'red',
    },
    {
      title: 'Emergency readiness',
      body: 'Airway, C-spine, catastrophic haemorrhage and the unconscious fighter: kit checked, roles assigned and rehearsed before doors open, with a defined route to definitive care.',
      status: 'Ready',
      accent: 'cyan',
    },
    {
      title: 'Fighter safety pathway',
      body: 'Fit-to-compete screening, concussion recognition, documented suspensions and a graduated return-to-spar pathway. Care that follows the fighter past fight night.',
      status: 'Standby',
      accent: 'green',
    },
    {
      title: 'Event & promoter support',
      body: 'Medical planning, sanctioning paperwork, risk assessment and incident reporting: the governance a commission, an insurer or a venue will actually ask you for.',
      status: 'Secure',
      accent: 'amber',
    },
  ],
} as const;

/* ------------------------------------------------------------------ */
/* 3. The gold standard in fighter safety                              */
/* ------------------------------------------------------------------ */

export const standard = {
  sectionId: 'standard',
  eyebrow: 'Credibility / The Standard',
  titleLines: ['The gold standard', 'in fighter safety'],
  lead: 'British MMA has never had one shared medical standard. Clinician discretion has varied event to event. FightMedics exists to close that gap, and to be judged against it.',
  /** Three stats. `count` and `suffix` drove a count-up animation; `value` is the finished text. */
  stats: [
    { value: '3', count: 3, suffix: '', label: 'Certification tiers on one pathway' },
    { value: '9', count: 9, suffix: '', label: 'Core curriculum modules' },
    { value: '13h', count: 13, suffix: 'h', label: 'Lines open daily, all week' },
  ],
  curriculum: {
    label: 'Curriculum / taught syllabus',
    mappedTo: 'Mapped to SafeMMA & England Boxing',
    /** The nine-item list, numbered 01 to 09. */
    items: [
      { n: '01', text: 'Regulation & governance: scope, consent, medicolegal duty' },
      { n: '02', text: 'Pre-fight assessment & the fit-to-compete decision' },
      { n: '03', text: 'Concussion & head injury: SCAT, the eye-movement exam' },
      { n: '04', text: 'Ringside emergencies: airway, C-spine, haemorrhage' },
      { n: '05', text: 'Facial & soft-tissue trauma: the cutman interface' },
      { n: '06', text: 'The stoppage decision: making a defensible call' },
      { n: '07', text: 'Documentation & the digital fighter passport' },
      { n: '08', text: 'Return to train & spar: graduated clearance' },
      { n: '09', text: 'Major incident, crisis comms & family liaison' },
    ],
  },
  /**
   * A team block existed in the code but was never shown: its list of approved team members was
   * empty. Only the heading was written. Each member would have had a name, role, optional
   * registration, optional photo and optional bullet points.
   */
  team: {
    heading: 'Who you’ll find at the cage',
    members: [],
  },
} as const;

/* ------------------------------------------------------------------ */
/* 3b. Recent cards we covered (only shown when the CRM returns events) */
/* ------------------------------------------------------------------ */

export const eventsCovered = {
  sectionId: 'events',
  eyebrow: 'Events Covered',
  titleLines: ['Recent cards', 'we covered'],
  /** Shown under the list when at least one event has photos. */
  galleryLink: { label: 'See photos from these events', href: '/gallery/' },
  /** At most this many events, in the order the CRM returns them. */
  limit: 8,
  /** Label for each `sport` value. An unknown value shows no sport. */
  sportLabels: {
    mma: 'MMA',
    boxing: 'Boxing',
    kickboxing: 'Kickboxing',
    muay_thai: 'Muay Thai',
    grappling: 'Grappling',
    bare_knuckle: 'Bare knuckle',
    other: 'Combat sports',
  },
  /** Sport, promoter and town were joined with this. */
  metaSeparator: ' · ',
  /** Nothing is shown while loading, when the list is empty, or when the request fails. */
  states: { loading: null, empty: null, error: null },
} as const;

/* ------------------------------------------------------------------ */
/* 4. Fighting on a card we cover?                                     */
/* ------------------------------------------------------------------ */

export const fighters = {
  sectionId: 'fighters',
  eyebrow: 'For Fighters',
  titleLines: ['Fighting on a', 'card we cover?'],
  lead: "Here's what happens medically from the day you're booked to the day you're back sparring. No surprises on fight night.",
  /** Four steps, numbered 01 to 04. */
  steps: [
    {
      n: '01',
      when: 'Before the event',
      title: 'Fill in your medical form',
      body: "Your promoter sends a link, or you scan the QR code at the venue. You'll need your date of birth, your mobile (for a one-time code) and an emergency contact. If you've fought with us before, your history is already filled in.",
    },
    {
      n: '02',
      when: 'At the venue',
      title: 'Pre-fight check with a doctor',
      body: "A FightMedics doctor reads your form, examines you and decides whether you're fit to compete. The clearance is for that event only. Bring photo ID and anything a doctor has asked you to bring, such as test results.",
    },
    {
      n: '03',
      when: 'After your bout',
      title: 'Post-fight check',
      body: 'Every fighter is seen again after their bout. If you need time out, the doctor explains your suspension and the return-to-contact stages before you leave.',
    },
    {
      n: '04',
      when: 'The weeks after',
      title: 'Back to training, safely',
      body: 'A suspension ends only when a FightMedics doctor signs you off, even after the date has passed. Your record shows where you are and what comes next.',
    },
  ],
  /** "View my record": a button to the CRM, with a line of explanation. */
  record: {
    button: { label: 'View my record', href: crm.fighterRecordUrl },
    body: 'See any suspension, your return-to-contact stage and the tests we hold for you. Sign in with your date of birth and a code sent to your phone.',
  },
  /** Line under the record block, pointing coaches at their own page. */
  coachesLine: [
    { text: 'Coach or gym? ' },
    { text: 'Suspensions and the return to training, explained', href: '/coaches/' },
  ],
} as const satisfies { readonly coachesLine: RichText; readonly [key: string]: unknown };

/* ------------------------------------------------------------------ */
/* 5. Combat sports medical course                                     */
/* ------------------------------------------------------------------ */

export const courseSection = {
  sectionId: 'course',
  eyebrow: 'Certification Pathway',
  titleLines: ['Combat sports', 'medical course'],
  lead: 'Blended, assessed and certified. Online pre-learning, hands-on simulation, and scenario-based sign-off. Not a participation certificate. Three levels, one ladder.',
  /** Three tiers (shared with /modules/). The second was styled as the flagship. */
  tiers: pathway.tiers,
  flagshipTier: 'Tier 02',
  /** Development notice, followed on the same line by the link to the modules page. */
  notice: course.status,
  modulesLink: { label: 'See the nine modules', href: '/modules/' },
  /** Notice and link as one line, as shown. */
  noticeLine: [{ text: course.status }, { text: ' ' }, { text: 'See the nine modules', href: '/modules/' }],
} as const satisfies { readonly noticeLine: RichText; readonly [key: string]: unknown };

/** Options of "You are a". The option text is also the value. */
export const interestRoles = [
  'Doctor',
  'Paramedic',
  'Nurse',
  'Other clinician',
  'Cutman or corner staff',
  'Coach or gym',
  'Something else',
] as const;

/** Register-interest form inside the course section. */
export const interestForm = {
  heading: 'Register interest',
  /** Appended to the label of every required field. */
  requiredMark: '*',
  fields: [
    {
      id: 'c-name',
      name: 'name',
      label: 'Name',
      type: 'text',
      required: true,
      autocomplete: 'name',
      error: 'Enter your name',
      row: 1,
    },
    {
      id: 'c-email',
      name: 'email',
      label: 'Email',
      type: 'email',
      required: true,
      autocomplete: 'email',
      inputmode: 'email',
      error: 'Enter a valid email address',
      row: 1,
    },
    {
      id: 'c-role',
      name: 'role',
      label: 'You are a',
      type: 'select',
      required: true,
      error: 'Choose one',
      options: [
        { value: '', label: 'Choose one', disabled: true },
        { value: 'Doctor', label: 'Doctor' },
        { value: 'Paramedic', label: 'Paramedic' },
        { value: 'Nurse', label: 'Nurse' },
        { value: 'Other clinician', label: 'Other clinician' },
        { value: 'Cutman or corner staff', label: 'Cutman or corner staff' },
        { value: 'Coach or gym', label: 'Coach or gym' },
        { value: 'Something else', label: 'Something else' },
      ],
      row: 1,
    },
    {
      id: 'c-note',
      name: 'note',
      label: 'Anything we should know',
      type: 'text',
      required: false,
      placeholder: 'e.g. level, region, team booking',
      row: 1,
    },
  ],
  /** Hidden text input bots fill in. Sent to the CRM as `website`. */
  honeypot: { name: 'website' },
  submit: { label: 'Register interest', sendingLabel: 'Sending…' },
  /** Consent line beside the button. */
  consent: [
    { text: "We'll only use this to tell you about course dates. " },
    { text: 'Privacy', href: '/privacy/' },
  ],
  /** Second line beside the button. */
  enrolled: [{ text: 'Already enrolled? ' }, { text: learning.label, href: learning.url }],
  /** Replaces the form once the CRM has accepted it. "{ref}" is the reference it returns. */
  success: [
    { text: "You're on the list.", strong: true },
    { text: ' Reference ' },
    { text: '{ref}', mono: true, slot: 'ref' },
    { text: '. ' },
    { text: site.replyPromise },
  ],
  /** Shown under the form when sending fails. The second run is a button that opens a pre-filled email. */
  error: [
    { text: "We couldn't send that just now." },
    { text: ' ' },
    { text: 'Send it by email instead', action: 'emailFallback' },
  ],
  /** What is sent to the CRM. The role and note are folded into `message`. */
  enquiry: {
    type: 'Course & certification enquiry',
    /** "{role}" is the chosen option in lower case. The note, if any, follows after a blank line. */
    messageTemplate: 'Course interest from a {role}.',
  },
  /** Pre-filled email used when sending fails. */
  emailFallback: {
    to: site.email,
    subject: 'Course interest',
    /**
     * Body lines, in order: "Name: …", "Email: …", then the message. (The old code also listed
     * a blank line before the message, but dropped empty lines when it joined them.)
     */
    lineLabels: { name: 'Name: ', email: 'Email: ' },
  },
} as const satisfies {
  readonly fields: readonly FormField[];
  readonly consent: RichText;
  readonly enrolled: RichText;
  readonly success: RichText;
  readonly error: RichText;
  readonly [key: string]: unknown;
};

/* ------------------------------------------------------------------ */
/* 6. Closing statement                                                */
/* ------------------------------------------------------------------ */

export const closingStatement = {
  sectionId: 'corner',
  /** Set as a large quotation. The middle run was dimmed. Reads "If they fall, we are there to catch them". */
  quote: [{ text: 'If they fall, ' }, { text: 'we are there', dim: true }, { text: ' to catch them' }],
  body: "Fighters compete freely knowing someone is watching who understands the sport. We are FightMedics: doctors and paramedics in the fighter's corner, from weigh-in to the final clearance.",
} as const satisfies { readonly quote: RichText; readonly [key: string]: unknown };

/* ------------------------------------------------------------------ */
/* 7. Promoter FAQ                                                     */
/* ------------------------------------------------------------------ */

export const faq = {
  sectionId: 'faq',
  eyebrow: 'Promoter FAQ',
  titleLines: ['Booking us,', 'answered'],
  lead: 'The questions promoters ask before they book. Anything else, ask us in your request.',
  /** Eight questions, numbered 01 to 08. The first was open by default; the rest were collapsed. */
  items: [
    {
      question: 'What does event medical cover include?',
      answer: [
        {
          text: 'A doctor-led team at the apron for the whole card. Every fighter gets a pre-fight medical (an online questionnaire, then an examination at the venue) and a check after their bout. During the bout the team assesses between rounds, advises on stoppages and treats injuries. Anyone who needs time out leaves with a written suspension and a return-to-training plan, and every incident is documented.',
        },
      ],
    },
    {
      question: 'Do you provide an ambulance?',
      answer: [
        {
          text: 'We can bring a paramedic crew and ambulance, or work alongside one you have booked. Tell us which in your request. Either way, bouts do not start without an ambulance on site: if it leaves with a patient, the card pauses until it is back or replaced.',
        },
      ],
    },
    {
      question: 'Which sports and rules do you cover?',
      answer: [
        {
          text: 'MMA, boxing, kickboxing, Muay Thai, grappling and bare knuckle, at amateur and professional level. Our medical standards follow SafeMMA and England Boxing practice.',
        },
      ],
    },
    {
      question: 'How do fighters do their medical forms?',
      answer: [
        {
          text: 'Before the event we give you a link and a QR code to share with your fighters. They fill in the form on their phone, and anyone who has fought with us before finds their history already filled in. Forms with anything that needs a closer look reach a doctor before fight night, not at the weigh-in. Fighters without a phone can fill it in with us at the venue.',
        },
      ],
    },
    {
      question: 'What paperwork do you provide?',
      answer: [
        {
          text: 'Before the event: a medical plan and risk assessment for your venue and card. On the night: a live list of which fighters are cleared, which you can see in your own promoter login. Afterwards: the incident reports and suspension list that a commission, insurer or venue will ask you for.',
        },
      ],
    },
    {
      question: 'How much notice do you need?',
      answer: [
        {
          text: 'As much as you can give: send the request as soon as you have a date and venue, even before the card is final. For something sooner, call us on ',
        },
        { text: site.phone.display, href: site.phone.href },
        { text: '.' },
      ],
    },
    {
      question: 'What does it cost?',
      answer: [
        {
          text: 'It depends on the card: the number of bouts, how long the night runs, the staff needed and who provides the ambulance. Send a request and you get a written quote from a named medical lead.',
        },
      ],
    },
    {
      question: "Can I see my fighters' medical answers?",
      answer: [
        {
          text: 'No. You see whether each fighter is cleared to compete, not why. Medical details stay between the fighter and our clinicians. Fighters can see their own record at',
        },
        { text: ' ' },
        { text: crm.fighterRecordLabel, href: crm.fighterRecordUrl },
        { text: '.' },
      ],
    },
  ],
} as const satisfies { readonly items: readonly FaqItem[]; readonly [key: string]: unknown };

/* ------------------------------------------------------------------ */
/* 8. Request cover                                                    */
/* ------------------------------------------------------------------ */

/** Sport options. `value` is what the CRM receives. */
export const sportOptions = [
  { value: '', label: 'Choose a sport' },
  { value: 'mma', label: 'MMA' },
  { value: 'boxing', label: 'Boxing' },
  { value: 'kickboxing', label: 'Kickboxing' },
  { value: 'muay_thai', label: 'Muay Thai' },
  { value: 'grappling', label: 'Grappling / BJJ' },
  { value: 'bare_knuckle', label: 'Bare knuckle' },
  { value: 'other', label: 'Other / mixed card' },
] as const satisfies readonly SelectOption[];

/** "What you need" options. The option text is also the value; the first is selected by default. */
export const requirementOptions = [
  { value: 'Event medical cover', label: 'Event medical cover' },
  { value: 'Ringside doctor only', label: 'Ringside doctor only' },
  { value: 'Paramedic crew & ambulance', label: 'Paramedic crew & ambulance' },
  { value: 'Medical planning / governance', label: 'Medical planning / governance' },
] as const satisfies readonly SelectOption[];

/** "How did you hear about us?" options. `value` is sent to the CRM as `channel_hint`. */
export const heardOptions = [
  { value: '', label: 'Choose one' },
  { value: 'search', label: 'Google or another search engine' },
  { value: 'social', label: 'Instagram or other social media' },
  { value: 'referral', label: 'Recommended by someone' },
  { value: 'event', label: 'Saw FightMedics at an event' },
  { value: 'repeat', label: 'We have worked together before' },
  { value: 'ai', label: 'An AI assistant (ChatGPT and similar)' },
  { value: 'other', label: 'Somewhere else' },
] as const satisfies readonly SelectOption[];

export const requestCover = {
  sectionId: 'contact',
  eyebrow: 'Request Cover',
  titleLines: ['Need event', 'medical cover?'],
  lead: "Tell us the date, the venue and the card size. You'll get a named medical lead and a written plan back, not a quote generator.",

  form: {
    id: 'coverForm',
    /** Appended to the label of every required field. */
    requiredMark: '*',
    /** Eleven fields in order. Rows 1 to 5 are pairs; the message has a row to itself. */
    fields: [
      {
        id: 'f-name',
        name: 'name',
        label: 'Name',
        type: 'text',
        required: true,
        placeholder: 'Full name',
        autocomplete: 'name',
        error: 'Enter your name',
        row: 1,
      },
      {
        id: 'f-org',
        name: 'org',
        label: 'Promotion / organisation',
        type: 'text',
        required: false,
        placeholder: 'e.g. Cage Warriors',
        autocomplete: 'organization',
        row: 1,
      },
      {
        id: 'f-email',
        name: 'email',
        label: 'Email',
        type: 'email',
        required: true,
        placeholder: 'you@promotion.com',
        autocomplete: 'email',
        inputmode: 'email',
        error: 'Enter a valid email address',
        row: 2,
      },
      {
        id: 'f-phone',
        name: 'phone',
        label: 'Phone',
        type: 'tel',
        required: false,
        placeholder: 'Best number to reach you',
        autocomplete: 'tel',
        inputmode: 'tel',
        row: 2,
      },
      { id: 'f-date', name: 'date', label: 'Event date', type: 'date', required: false, row: 3 },
      { id: 'f-sport', name: 'sport', label: 'Sport', type: 'select', required: false, options: sportOptions, row: 3 },
      {
        id: 'f-venue',
        name: 'venue',
        label: 'Venue and town',
        type: 'text',
        required: false,
        placeholder: 'e.g. Motorpoint Arena, Nottingham',
        row: 4,
      },
      {
        id: 'f-size',
        name: 'size',
        label: 'Card size / attendance',
        type: 'text',
        required: false,
        placeholder: 'e.g. 14 bouts, 600 spectators',
        row: 4,
      },
      {
        id: 'f-type',
        name: 'type',
        label: 'What you need',
        type: 'select',
        required: false,
        options: requirementOptions,
        row: 5,
      },
      {
        id: 'f-heard',
        name: 'heard',
        label: 'How did you hear about us?',
        type: 'select',
        required: false,
        options: heardOptions,
        row: 5,
      },
      {
        id: 'f-msg',
        name: 'message',
        label: 'Message',
        type: 'textarea',
        required: true,
        placeholder: 'Ruleset, sanctioning body, and anything unusual about the card.',
        error: 'Tell us a little about the event',
        row: 6,
      },
    ],
    /** Hidden text input bots fill in. Sent to the CRM as `website`. */
    honeypot: { name: 'website' },
    /** Consent line above the button. */
    consent: [
      { text: 'We use these details only to reply and plan your event. See our ' },
      { text: 'privacy notice', href: '/privacy/' },
      { text: '.' },
    ],
    submit: { label: 'Send request', sendingLabel: 'Sending…' },
    /** Small status line beside the button: idle text, then the sending text; empty after an error. */
    status: { idle: 'Goes straight to our bookings team', sending: 'Sending…', error: '' },

    /** Replaces the form once the CRM has accepted it. "{ref}" is the reference it returns. */
    success: {
      heading: 'Request sent',
      paragraphs: [
        [{ text: 'Thank you. Your reference is ' }, { text: '{ref}', strong: true, mono: true, slot: 'ref' }, { text: '.' }],
        [
          { text: site.replyPromise },
          { text: ' If the event is in the next few days, call us on ' },
          { text: site.phone.display, href: site.phone.href },
          { text: '.' },
        ],
      ],
      /** Brings the empty form back. */
      againButton: 'Send another request',
    },

    /** Shown under the form when sending fails. What was typed stays in the form. */
    error: {
      paragraphs: [
        [{ text: "We couldn't send that just now. Nothing you typed is lost." }],
        [
          { text: 'Send it by email instead', action: 'emailFallback' },
          { text: ' ' },
          { text: 'or call ' },
          { text: site.phone.display, href: site.phone.href },
          { text: '.' },
        ],
      ],
    },

    /** Pre-filled email used when sending fails. */
    emailFallback: {
      to: site.email,
      subject: 'Event medical cover request',
      /**
       * Body lines, in order, one per line. A line is left out when its field is blank, except
       * Name, Email and Requirement, which are always written. The message comes last. (The old
       * code also listed a blank line before the message, but dropped empty lines when it joined
       * them.) Sport is written as its label, not its value.
       */
      lines: [
        { field: 'name', prefix: 'Name: ', always: true },
        { field: 'org', prefix: 'Promotion: ', always: false },
        { field: 'email', prefix: 'Email: ', always: true },
        { field: 'phone', prefix: 'Phone: ', always: false },
        { field: 'date', prefix: 'Event date: ', always: false },
        { field: 'sport', prefix: 'Sport: ', always: false },
        { field: 'venue', prefix: 'Venue: ', always: false },
        { field: 'type', prefix: 'Requirement: ', always: true },
        { field: 'size', prefix: 'Card size: ', always: false },
      ],
    },
  },

  /** Contact details beside the form. */
  contactDetails: [
    { label: 'Email', value: site.email, href: site.emailHref },
    { label: 'Phone', value: site.phone.display, href: site.phone.href },
    { label: 'Hours', value: site.hours.contact },
    { label: 'Base', lines: site.address.lines },
    { label: 'Social', value: site.instagram.handle, href: site.instagram.url, newTab: true },
  ],
} as const satisfies {
  readonly form: {
    readonly fields: readonly FormField[];
    readonly consent: RichText;
    readonly success: { readonly paragraphs: readonly RichText[]; readonly [key: string]: unknown };
    readonly error: { readonly paragraphs: readonly RichText[] };
    readonly [key: string]: unknown;
  };
  readonly [key: string]: unknown;
};

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */

/** Every section of the home page in the order the old site showed it. */
export const home = {
  meta: homeMeta,
  intro,
  rail,
  hero,
  story,
  capability,
  standard,
  eventsCovered,
  fighters,
  course: courseSection,
  interestForm,
  closingStatement,
  faq,
  requestCover,
  footer,
} as const;
