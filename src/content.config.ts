import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/** One entry in an article's reference list. Every reference must be checkable. */
const reference = z.object({
  id: z.number().int().positive(),
  authors: z.string(),
  title: z.string(),
  source: z.string(),
  year: z.number().int(),
  details: z.string().optional(),
  pmid: z.string().optional(),
  doi: z.string().optional(),
  url: z.string().url(),
  type: z.enum([
    'systematic-review',
    'meta-analysis',
    'randomised-trial',
    'cohort-study',
    'case-control-study',
    'cross-sectional-study',
    'case-series',
    'case-report',
    'consensus-statement',
    'position-statement',
    'guideline',
    'narrative-review',
    'regulation',
    'report',
    'other',
  ]),
});

export const categories = {
  'head-injury': 'Head injury & concussion',
  emergencies: 'Ringside emergencies',
  'injury-patterns': 'Injury patterns',
  'weight-cutting': 'Weight cutting',
  'pre-fight-medicals': 'Pre-fight medicals',
  'return-to-fight': 'Return to fight',
  'governance': 'Governance & regulation',
  'soft-tissue': 'Cuts, faces & hands',
  'infection': 'Skin & infection',
} as const;

const research = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/research' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(200),
    category: z.enum(Object.keys(categories) as [keyof typeof categories, ...(keyof typeof categories)[]]),
    tags: z.array(z.string()).default([]),
    audience: z.array(z.enum(['clinicians', 'promoters', 'fighters', 'coaches'])).default(['clinicians']),
    publishDate: z.coerce.date(),
    evidenceChecked: z.coerce.date(),
    keyPoints: z.array(z.string()).min(3).max(6),
    limitations: z.string().optional(),
    reviewedBy: z.string().optional(),
    featured: z.boolean().default(false),
    references: z.array(reference).min(5),
  }),
});

/** The ten "films" pieces carried over from the previous site: a short film plus a companion article. */
const films = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/films' }),
  schema: z.object({
    number: z.number().int().positive(),
    section: z.string(),
    title: z.string(),
    seoTitle: z.string(),
    description: z.string(),
    standfirst: z.string(),
    publishDate: z.coerce.date(),
    readingMinutes: z.number().int().positive(),
    tags: z.array(z.string()).default([]),
    filmTitle: z.string(),
    filmStatus: z.enum(['coming-soon', 'available']),
    filmEmbedUrl: z.string().url().optional(),
    inShort: z.array(z.string()).default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    furtherReading: z
      .array(z.object({ title: z.string(), source: z.string(), note: z.string().optional(), url: z.string().url().optional() }))
      .default([]),
    related: z.array(z.string()).default([]),
    disclaimer: z.string().optional(),
  }),
});

/** Privacy notice and terms, carried over verbatim. */
const legal = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/legal' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    updated: z.string().optional(),
    /** Carried over from the previous pages: the full <title>, the sharing description and the page heading. */
    seoTitle: z.string().optional(),
    ogDescription: z.string().optional(),
    eyebrow: z.string().optional(),
    heading: z.string().optional(),
    headingLines: z.array(z.string()).optional(),
  }),
});

export const collections = { research, films, legal };
