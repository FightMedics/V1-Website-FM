/**
 * /modules/ ("What the course covers"), carried over verbatim from the previous site
 * (curriculum-C8lW4wHC.js and modules-DkM-CF6A.js).
 *
 * The tiers and the development notice are shared with the course section of the home page,
 * which imports them from here.
 */

/** <head> of /modules/. */
export const modulesMeta = {
  title: 'Modules | FightMedics',
  description:
    'The FightMedics combat sports medical course syllabus: nine taught modules, mapped to SafeMMA and England Boxing.',
  ogTitle: 'Modules | FightMedics',
  ogDescription: 'The FightMedics combat sports medical course syllabus: nine taught modules.',
  canonical: 'https://fightmedics.com/modules/',
  path: '/modules/',
} as const;

/** Page header, and the notice shown on both this page and the home page. */
export const course = {
  eyebrow: 'Combat sports medical course',
  /** Heading, broken over two lines on the old site. */
  titleLines: ['What the', 'course covers'],
  lead: 'A blended course for clinicians working combat sports: self-paced learning before you attend, hands-on simulation on the day, and a scenario-based assessment at the end. Built on SafeMMA and England Boxing practice.',
  /** Development notice. Shown under the tiers on the home page and near the foot of this page. */
  status: 'In development, not yet open for booking. Register interest and we will come back to you with dates.',
} as const;

/** "How it runs": four steps. */
export const delivery = {
  heading: 'How it runs',
  steps: [
    {
      n: '01',
      title: 'Online pre-learning',
      body: 'Self-paced modules (regulation, anatomy of injury, concussion science) completed before you attend, so the in-person day stays practical.',
    },
    {
      n: '02',
      title: 'In-person practical',
      body: 'Hands-on simulation: ringside emergencies, airway and C-spine, bleeding control, and the medical stoppage call.',
    },
    {
      n: '03',
      title: 'Assessed sign-off',
      body: 'Scenario and OSCE-style assessment. A participation certificate is not the goal. The assessment is what makes it defensible.',
    },
    {
      n: '04',
      title: 'Certification',
      body: 'FightMedics certification on completion, valid for a fixed period, with CPD accreditation being sought.',
    },
  ],
} as const;

/** "The syllabus": nine modules. */
export const syllabus = {
  heading: 'The syllabus',
  /** Shown beside the heading as "<count> modules", i.e. "9 modules". */
  countLabel: '9 modules',
  countSuffix: ' modules',
  mappedTo: 'Mapped to SafeMMA & England Boxing',
  modules: [
    {
      n: '01',
      title: 'Regulation & governance',
      covers: 'SafeMMA and England Boxing standards, scope of practice, consent, medicolegal duty.',
    },
    { n: '02', title: 'Pre-fight assessment', covers: 'Screening, clearance, bloods, and the fit-to-compete decision.' },
    { n: '03', title: 'Concussion & head injury', covers: 'Recognition, sideline tools, SCAT, and the eye-movement exam.' },
    { n: '04', title: 'Ringside emergencies', covers: 'Airway, C-spine, catastrophic haemorrhage, the unconscious fighter.' },
    { n: '05', title: 'Facial & soft-tissue trauma', covers: 'Lacerations, eye injury, the cutman interface, and when to stop.' },
    { n: '06', title: 'The stoppage decision', covers: 'Making, communicating and documenting a defensible call.' },
    { n: '07', title: 'Documentation & passport', covers: 'Contemporaneous notes, suspensions, the digital fighter passport.' },
    { n: '08', title: 'Return to train & spar', covers: 'Graduated, evidence-based recovery and clearance pathways.' },
    { n: '09', title: 'Major incident & communications', covers: 'Crisis communications and family liaison.' },
  ],
} as const;

/** "Who it is for". */
export const audience = {
  heading: 'Who it is for',
  items: [
    'Doctors moving into ringside and cage-side work',
    'Paramedics and advanced practitioners',
    'Nurses and pre-hospital clinicians',
    'Event medical leads and aspiring CMOs',
    'Cutmen and corner medical staff',
    "Coaches' designated medical contacts",
  ],
} as const;

/** "The pathway": three tiers. The second (Practitioner) was styled as the flagship on the home page. */
export const pathway = {
  heading: 'The pathway',
  sub: 'Three levels on one ladder. Each stands alone, and each is a step up the same route.',
  tiers: [
    {
      tier: 'Tier 01',
      name: 'Foundation',
      who: 'Paramedics, nurses, first responders and corner staff. Core ringside safety, recognition and escalation.',
    },
    {
      tier: 'Tier 02',
      name: 'Practitioner',
      who: 'Doctors and advanced paramedics. Full emergency management, concussion, stoppage decision-making and governance.',
    },
    {
      tier: 'Tier 03',
      name: 'Medical Lead',
      who: 'Experienced clinicians. Governance, crisis communications and leading a medical team, with mentorship and sign-off.',
    },
  ],
} as const;

/** Button at the foot of the page. It goes to the register-interest form on the home page. */
export const modulesCta = {
  label: 'Register interest',
  href: '/#course',
} as const;

/** The whole page, in the order the old site showed it. */
export const modulesPage = {
  meta: modulesMeta,
  header: course,
  delivery,
  syllabus,
  audience,
  pathway,
  status: course.status,
  cta: modulesCta,
} as const;
