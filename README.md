# FightMedics website

The public site for FightMedics: doctor and paramedic led medical cover for combat sports events in the UK.

It is a static site built with [Astro](https://astro.build) and deployed on Vercel. The 3D arena on the home page is a three.js scene carried over from the previous site.

## Running it

Node 22 or later.

```sh
npm install
npm run dev        # local server with live reload
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

## Checks

```sh
npm run check:articles      # research articles: format, citations, house style
npm run check:references    # the same, plus every PMID confirmed against PubMed
npm run check:site          # after a build: links, anchors, security policy, old URLs
```

## Where things live

| Path | What it holds |
| --- | --- |
| `src/pages/` | One file per page or page template |
| `src/content/research/` | Research articles, one Markdown file each |
| `src/content/films/` | The ten film articles |
| `src/content/legal/` | Privacy and terms |
| `src/data/` | Site copy and settings: contact details, navigation, home page, course modules |
| `src/components/`, `src/layouts/` | Shared building blocks |
| `src/styles/` | Design tokens (`tokens.css`), base rules and components |
| `src/hero/` | The 3D arena scene and its scroll story |
| `src/scripts/` | Browser scripts: navigation, forms, filters, gallery |
| `public/` | Files served as they are, including the 3D models under `public/assets/` |

Colours, type sizes, spacing and radii are set once in `src/styles/tokens.css`. Contact details, opening hours and links are set once in `src/data/site.ts`.

## Adding a research article

1. Copy an existing file in `src/content/research/` and give it a new name. The file name becomes the address: `my-topic.md` is served at `/research/my-topic/`.
2. Fill in the details at the top of the file. Every reference needs its authors, title, source and year, and a PubMed ID where one exists.
3. Cite in the text with bracketed numbers that match the reference list: `[1]`, `[2,3]`, `[4-6]`. They become links to the references automatically.
4. Run `npm run check:references`. It confirms each PubMed ID is real and matches the title, year and first author given.

Articles are general education, not advice for an individual. Add a `reviewedBy` name to an article only once a clinician has read and approved it.

## Outside services

- **Enquiries, covered events and the suspension standard** come from the records system at `crm.fightmedics.com`. The addresses are in `src/data/site.ts`.
- **Analytics** load through Google Tag Manager, and only after a visitor accepts cookies (`public/consent.js`).
- **Security headers**, including the Content-Security-Policy, are in `vercel.json`. The policy allows no inline scripts, so keep scripts in `src/scripts/` or `public/`.
