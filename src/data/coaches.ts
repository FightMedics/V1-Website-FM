/**
 * /coaches/ ("Your fighter, our doctors"), carried over verbatim from the previous site
 * (coaches-VDn7HebK.js).
 *
 * The suspension table, the return-to-training stages and the head injury advice are not
 * written here: the page fetched them from the CRM (GET /api/public/standard) so that the
 * numbers always match what the doctors apply. See `StandardResponse` in ./site and
 * integrations.md. Everything the page said around that data, including while loading and
 * when the request fails, is below.
 *
 * Note the typography: this page used curly apostrophes and quotation marks (’ “ ”).
 */
import { crm, site, type RichText, type SuspensionMinimum } from './site';

/** <head> of /coaches/. */
export const coachesMeta = {
  title: 'For coaches and gyms | FightMedics',
  description:
    'What happens medically on fight night, how suspensions work and the staged return to training, explained for coaches and gyms.',
  ogTitle: 'For coaches and gyms | FightMedics',
  ogDescription: 'Fight-night medicals, suspensions and the return to training, in plain English.',
  canonical: 'https://fightmedics.com/coaches/',
  path: '/coaches/',
} as const;

export const coachesHeader = {
  eyebrow: 'For coaches & gyms',
  titleLines: ['Your fighter,', 'our doctors'],
  lead: 'What happens medically on fight night, why a fighter might be stood down, and how they get back to sparring safely. Plain English, no jargon.',
} as const;

/** "Before fight night": four bullet points. */
export const beforeFightNight = {
  heading: 'Before fight night',
  items: [
    [
      {
        text: 'Each fighter fills in a pre-fight medical form on their phone, from the link or QR code the promoter shares. It takes a few minutes; if they have fought with us before, most of it is already filled in.',
      },
    ],
    [
      { text: 'Make sure they answer honestly', strong: true },
      {
        text: ', especially about knockouts, head knocks in sparring and how they feel this week. An honest “yes” is rarely a reason to stop someone fighting; a hidden one is how fighters get badly hurt.',
      },
    ],
    [
      {
        text: 'Anything that needs a closer look goes to a doctor before the event, so there are no surprises at the weigh-in.',
      },
    ],
    [{ text: 'Fighters bring photo ID, and any test results a doctor has asked for.' }],
  ],
} as const satisfies { readonly heading: string; readonly items: readonly RichText[] };

/** "On the night": three bullet points. */
export const onTheNight = {
  heading: 'On the night',
  items: [
    'A FightMedics doctor examines every fighter before their bout and decides whether they are fit to compete. That clearance is for this event only.',
    'During the bout the medical team watches from the apron and can advise the referee to stop it on medical grounds. That call is about the fighter’s safety, never the result.',
    'Every fighter is checked again after their bout, win or lose.',
  ],
} as const;

/** "Suspensions": an introduction, the table from the CRM, then the sign-off rule. */
export const suspensions = {
  heading: 'Suspensions',
  intro: [
    {
      text: 'After the post-fight check the doctor may stand a fighter down from competing, and sometimes from contact training, for a period. They get it in writing before they leave. These are the ',
    },
    { text: 'minimum', strong: true },
    {
      text: ' periods under the EMMAA protocol our doctors apply; the doctor can set a longer one when the injury or the fighter’s history calls for it, but never a shorter one. During a suspension there is no sparring or contact training, and the earliest return is the day after it ends. Knockouts are counted over the last 6 and 12 months, including any at other promotions, so tell us about them.',
    },
  ],
  /** Table built from `suspensions` in the CRM response. Shown only when there is at least one row. */
  table: {
    columns: ['What happened', 'Minimum time out', 'Before they return'],
    /**
     * Wording of the "Minimum time out" cell. "{days}" is the row's `min_days`.
     * Checked in this order: indefinite; doctor_sets with a minimum; doctor_sets without one;
     * no minimum given; a minimum of 0; otherwise the number of days.
     */
    timeOut: {
      indefinite: 'Until a specialist clears them',
      doctorSetsWithMinimum: 'At least {days} days; the doctor sets the period',
      doctorSetsWithOneDay: 'At least 1 day; the doctor sets the period',
      doctorSets: 'Set by the doctor',
      notGiven: 'Set by the doctor',
      zero: 'No minimum',
      days: '{days} days',
      oneDay: '1 day',
    },
    /** Added to the "Before they return" cell when the row has `staged_return`, after ". ". */
    stagedReturn: 'Staged return, see below',
    stagedReturnJoin: '. ',
  },
  /** Shown in place of the table. */
  states: {
    loading: 'Loading the current minimums…',
    error: 'We couldn’t load the current minimums just now. The fighter’s written suspension always shows theirs.',
    /** An empty list shows nothing. */
    empty: null,
  },
  /** Closing paragraph of the section, always shown. */
  signOff: [
    { text: 'A suspension ends only when a FightMedics doctor signs the fighter off', strong: true },
    { text: ', even after the date has passed. Fighters can check theirs any time at ' },
    { text: crm.fighterRecordLabel, href: crm.fighterRecordUrl },
    { text: ', with their date of birth and a code sent to their phone.' },
  ],
} as const satisfies { readonly intro: RichText; readonly signOff: RichText; readonly [key: string]: unknown };

/** "Back to training, step by step": an introduction, the stages from the CRM, then a closing line. */
export const backToTraining = {
  heading: 'Back to training, step by step',
  intro: 'After a head injury the return to training is staged. A fighter moves up one stage at a time, only once they have no symptoms at the current one. Any symptoms coming back means dropping back a stage and telling the doctor.',
  /** The stages are a numbered list (1, 2, 3 …) of the strings in `stages` from the CRM. */
  states: {
    loading: 'Loading the stages…',
    /** Nothing is shown for the stages when the request fails or the list is empty. */
    error: null,
    empty: null,
  },
  closing: 'The doctor signs off contact training and, separately, a return to competition.',
} as const;

/**
 * Head injury advice: a highlighted block shown only when the CRM response has
 * `head_injury_advice.paragraphs`. Its heading and paragraphs come from the CRM.
 */
export const headInjuryAdvice = {
  /** Heading used when the CRM sends no title. */
  fallbackHeading: 'After a head injury',
} as const;

/** "Questions". */
export const coachesQuestions = {
  heading: 'Questions',
  body: [
    { text: 'Coaches are welcome to talk to us about a fighter’s return, with the fighter’s permission. Call ' },
    { text: site.phone.display, href: site.phone.href },
    { text: ' (0900–2200, every day) or ask the doctor on the night.' },
  ],
} as const satisfies { readonly heading: string; readonly body: RichText };

/** Wording of the "Minimum time out" cell for one row, exactly as the old page worked it out. */
export function minimumTimeOut(row: SuspensionMinimum): string {
  const t = suspensions.table.timeOut;
  if (row.indefinite) return t.indefinite;
  if (row.doctor_sets) {
    if (row.min_days === 1) return t.doctorSetsWithOneDay;
    return row.min_days ? t.doctorSetsWithMinimum.replace('{days}', String(row.min_days)) : t.doctorSets;
  }
  if (row.min_days == null) return t.notGiven;
  if (row.min_days === 0) return t.zero;
  if (row.min_days === 1) return t.oneDay;
  return t.days.replace('{days}', String(row.min_days));
}

/** Wording of the "Before they return" cell for one row. */
export function beforeTheyReturn(row: SuspensionMinimum): string {
  return [row.before_return, row.staged_return && suspensions.table.stagedReturn]
    .filter(Boolean)
    .join(suspensions.table.stagedReturnJoin);
}

/** The whole page, in the order the old site showed it. */
export const coachesPage = {
  meta: coachesMeta,
  header: coachesHeader,
  beforeFightNight,
  onTheNight,
  suspensions,
  backToTraining,
  headInjuryAdvice,
  questions: coachesQuestions,
} as const;
