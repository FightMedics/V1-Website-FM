#!/usr/bin/env node
/**
 * Checks research articles in src/content/research.
 *
 *   node scripts/check-articles.mjs                 check every article (offline rules)
 *   node scripts/check-articles.mjs <file> ...      check specific files
 *   node scripts/check-articles.mjs --online        also confirm each PMID against PubMed
 *
 * Offline rules: frontmatter shape, citation markers match the reference list,
 * every reference is cited, house style (British English site, no dashes used as
 * punctuation), sensible length. Online: each PMID must exist and its PubMed title,
 * year and first author must match what the article claims.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parse as parseYaml } from 'yaml';

// Behind an HTTPS proxy, Node's fetch only uses it when NODE_USE_ENV_PROXY is set.
// Re-run once with it switched on so the --online check works there too.
if (process.argv.includes('--online') && (process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const child = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(child.status ?? 1);
}

const args = process.argv.slice(2);
const online = args.includes('--online');
const files = args.filter((a) => !a.startsWith('--'));
const dir = 'src/content/research';
const targets = files.length
  ? files
  : fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => path.join(dir, f));

const CATEGORIES = ['head-injury', 'emergencies', 'injury-patterns', 'weight-cutting', 'pre-fight-medicals', 'return-to-fight', 'governance', 'soft-tissue', 'infection'];
const TYPES = ['systematic-review', 'meta-analysis', 'randomised-trial', 'cohort-study', 'case-control-study', 'cross-sectional-study', 'case-series', 'case-report', 'consensus-statement', 'position-statement', 'guideline', 'narrative-review', 'regulation', 'report', 'other'];
const AUDIENCES = ['clinicians', 'promoters', 'fighters', 'coaches'];

const norm = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function esummary(pmids) {
  const url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&tool=fm-article-check&id=${pmids.join(',')}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url);
    if (res.status === 429 || res.status >= 500) { await sleep(2000 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`PubMed returned ${res.status}`);
    return (await res.json()).result || {};
  }
  throw new Error('PubMed kept rate-limiting; try again shortly');
}

let failed = 0;
for (const file of targets) {
  const errors = [];
  const warnings = [];
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) { console.log(`FAIL ${file}\n  - no frontmatter block`); failed++; continue; }
  let fm;
  try { fm = parseYaml(m[1]); } catch (e) { console.log(`FAIL ${file}\n  - frontmatter is not valid YAML: ${e.message}`); failed++; continue; }
  const body = m[2];

  const need = (cond, msg) => { if (!cond) errors.push(msg); };
  need(typeof fm.title === 'string' && fm.title.length >= 20 && fm.title.length <= 110, 'title: 20 to 110 characters');
  need(typeof fm.description === 'string' && fm.description.length >= 60 && fm.description.length <= 200, 'description: 60 to 200 characters');
  need(CATEGORIES.includes(fm.category), `category must be one of ${CATEGORIES.join(', ')}`);
  need(Array.isArray(fm.tags) && fm.tags.length >= 2 && fm.tags.length <= 8, 'tags: 2 to 8');
  need(Array.isArray(fm.audience) && fm.audience.length >= 1 && fm.audience.every((a) => AUDIENCES.includes(a)), `audience: one or more of ${AUDIENCES.join(', ')}`);
  need(/^\d{4}-\d{2}-\d{2}$/.test(String(fm.publishDate)), 'publishDate: YYYY-MM-DD');
  need(/^\d{4}-\d{2}-\d{2}$/.test(String(fm.evidenceChecked)), 'evidenceChecked: YYYY-MM-DD');
  need(Array.isArray(fm.keyPoints) && fm.keyPoints.length >= 3 && fm.keyPoints.length <= 6, 'keyPoints: 3 to 6 items');
  need(fm.reviewedBy === undefined, 'reviewedBy must be left out until a named clinician has actually reviewed the article');
  const refs = Array.isArray(fm.references) ? fm.references : [];
  need(refs.length >= 5, 'references: at least 5');
  refs.forEach((r, i) => {
    const tag = `references[${i}]`;
    need(r && r.id === i + 1, `${tag}: id must be ${i + 1} (numbered in order)`);
    for (const k of ['authors', 'title', 'source', 'url']) need(r && typeof r[k] === 'string' && r[k].trim(), `${tag}: ${k} is required`);
    need(r && Number.isInteger(r.year) && r.year >= 1900 && r.year <= 2026, `${tag}: year`);
    need(r && TYPES.includes(r.type), `${tag}: type must be one of ${TYPES.join(', ')}`);
    need(r && /^https:\/\//.test(r.url || ''), `${tag}: url must be https`);
    if (r && r.pmid !== undefined) need(/^\d{5,9}$/.test(String(r.pmid)), `${tag}: pmid must be digits, quoted`);
    if (r && r.pmid && !String(r.url).includes(String(r.pmid)) && !r.doi) warnings.push(`${tag}: has a PMID but the url does not point at PubMed and there is no DOI`);
  });

  // citations: [1], [2,3], [4-6]
  const text = [body, ...(fm.keyPoints || [])].join('\n');
  const cited = new Set();
  for (const mm of body.matchAll(/\[(\d+(?:\s*[,-]\s*\d+)*)\](?!\()/g)) {
    for (const part of mm[1].split(',')) {
      const range = part.trim().split('-').map((n) => Number(n.trim()));
      if (range.length === 2) for (let n = range[0]; n <= range[1]; n++) cited.add(n);
      else cited.add(range[0]);
    }
  }
  for (const n of cited) need(n >= 1 && n <= refs.length, `body cites [${n}] but there is no such reference`);
  refs.forEach((r) => need(cited.has(r.id), `reference ${r.id} is never cited in the body`));
  const firstSeen = [...body.matchAll(/\[(\d+)/g)].map((x) => Number(x[1]));
  const order = [...new Set(firstSeen)].filter((n) => n <= refs.length);
  if (order.some((n, i) => i > 0 && n < order[i - 1] && !order.slice(0, i).includes(n))) warnings.push('references are not numbered in order of first citation');

  const words = body.replace(/[#>*_`|\[\]()-]/g, ' ').split(/\s+/).filter(Boolean).length;
  need(words >= 1200, `body is ${words} words; minimum is 1200`);
  if (words > 2600) warnings.push(`body is ${words} words; consider trimming towards 2200`);
  need(!/—|–(?!\d)/.test(text.replace(/\d–\d/g, '')), 'house style: no em or en dashes as punctuation (number ranges like 30–60 are fine)');
  need(!/(^|[^-!<])--([^->]|$)/m.test(body), 'house style: no double hyphens');
  need(!/^#\s/m.test(body), 'body must not contain an H1; the title comes from frontmatter');
  need((body.match(/^##\s/gm) || []).length >= 4, 'body needs at least four H2 sections');
  need(!/^##\s+references/im.test(body), 'do not add a References section to the body; the list is rendered from frontmatter');
  for (const [us, uk] of [['color', 'colour'], ['center', 'centre'], ['hospitalization', 'hospitalisation'], ['recognize', 'recognise'], ['organization', 'organisation'], ['pediatric', 'paediatric'], ['hematoma', 'haematoma'], ['hemorrhage', 'haemorrhage'], ['fiber', 'fibre'], ['anesthe', 'anaesthe'], ['edema', 'oedema'], ['program ', 'programme ']]) {
    const re = new RegExp(`(^|[^a-z])${us}`, 'i');
    const bodyNoQuotes = body.replace(/"[^"\n]{0,200}"/g, '');
    if (re.test(bodyNoQuotes)) warnings.push(`possible American spelling "${us.trim()}" (British: "${uk.trim()}")`);
  }

  if (online) {
    const withPmid = refs.filter((r) => r.pmid);
    if (withPmid.length) {
      try {
        const res = await esummary(withPmid.map((r) => r.pmid));
        for (const r of withPmid) {
          const rec = res[String(r.pmid)];
          if (!rec || rec.error) { errors.push(`reference ${r.id}: PMID ${r.pmid} not found on PubMed`); continue; }
          const a = norm(rec.title), b = norm(r.title);
          const aw = new Set(a.split(' ')), bw = b.split(' ');
          const overlap = bw.filter((w) => aw.has(w)).length / Math.max(bw.length, 1);
          if (overlap < 0.8) errors.push(`reference ${r.id}: title does not match PMID ${r.pmid} ("${rec.title}")`);
          const year = Number(String(rec.pubdate || '').slice(0, 4));
          const eyear = Number(String(rec.epubdate || '').slice(0, 4));
          if (year && r.year !== year && r.year !== eyear) errors.push(`reference ${r.id}: year ${r.year} but PubMed says ${year}${eyear && eyear !== year ? ` (epub ${eyear})` : ''}`);
          const first = norm((rec.authors && rec.authors[0] && rec.authors[0].name) || '').split(' ')[0];
          if (first && !norm(r.authors).startsWith(first)) errors.push(`reference ${r.id}: first author should be "${rec.authors[0].name}"`);
        }
        await sleep(400);
      } catch (e) { errors.push(`online check failed: ${e.message}`); }
    }
    const noId = refs.filter((r) => !r.pmid && !r.doi);
    if (noId.length) warnings.push(`${noId.length} reference(s) have neither PMID nor DOI and need checking by hand: ${noId.map((r) => r.id).join(', ')}`);
  }

  if (errors.length) { failed++; console.log(`FAIL ${file} (${words} words, ${refs.length} refs)`); errors.forEach((e) => console.log(`  - ${e}`)); }
  else console.log(`ok   ${file} (${words} words, ${refs.length} refs)`);
  warnings.forEach((w) => console.log(`  ~ ${w}`));
}
if (failed) { console.log(`\n${failed} article(s) failed.`); process.exit(1); }
