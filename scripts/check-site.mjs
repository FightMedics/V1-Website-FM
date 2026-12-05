#!/usr/bin/env node
/**
 * Checks the built site in dist/ (run `npm run build` first).
 *
 *   node scripts/check-site.mjs
 *
 * - Every internal link, image, script and stylesheet points at something that exists,
 *   and every #fragment has a matching id on the target page.
 * - Nothing would be blocked by the Content-Security-Policy in vercel.json:
 *   no inline scripts, no inline event handlers, no javascript: links.
 * - Every page has a title, a description, a canonical URL, a lang attribute and one h1.
 * - Every URL the previous site served still exists.
 * - Site copy holds to the house rule: no dashes used as punctuation.
 */
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
if (!fs.existsSync(dist)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(2);
}

/** URLs the previous site served: they must all still resolve. */
const mustExist = [
  '/',
  '/films/',
  '/films/this-is-fightmedics/',
  '/films/when-to-stop-a-fight/',
  '/films/working-the-cuts-from-the-corner/',
  '/films/a-fighters-night-start-to-finish/',
  '/films/both-corners-one-medical-team/',
  '/films/what-the-cageside-team-watches/',
  '/films/how-we-run-fight-night/',
  '/films/inside-the-medical-room/',
  '/films/between-rounds/',
  '/films/after-the-final-bell/',
  '/modules/',
  '/coaches/',
  '/gallery/',
  '/privacy/',
  '/terms/',
];
/** Anchors other pages and the previous site link to. */
const mustHaveIds = {
  '/': ['capability', 'standard', 'fighters', 'course', 'corner', 'faq', 'contact'],
  '/privacy/': ['cookies'],
  '/course/': ['register'],
};

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

const files = walk(dist);
const pages = files.filter((f) => f.endsWith('.html'));
const toUrl = (file) => {
  const rel = '/' + path.relative(dist, file).split(path.sep).join('/');
  return rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel === '/index.html' ? '/' : rel;
};
const resolveFile = (url) => {
  const clean = decodeURIComponent(url.split('#')[0].split('?')[0]);
  const direct = path.join(dist, clean);
  if (clean.endsWith('/')) return fs.existsSync(path.join(direct, 'index.html')) ? path.join(direct, 'index.html') : null;
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct;
  return null;
};

const html = new Map(pages.map((f) => [f, fs.readFileSync(f, 'utf8')]));
const ids = new Map();
const idsOf = (file) => {
  if (!ids.has(file)) {
    const text = html.get(file) ?? fs.readFileSync(file, 'utf8');
    ids.set(file, new Set([...text.matchAll(/\sid=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/g)].map((m) => m[1] ?? m[2] ?? m[3])));
  }
  return ids.get(file);
};

const problems = [];
const warn = [];
const add = (page, message) => problems.push(`${page}  ${message}`);

for (const [file, text] of html) {
  const page = toUrl(file);
  const isRedirect = /http-equiv=["']?refresh/i.test(text);

  // Links and resources
  for (const m of text.matchAll(/\s(href|src|poster|action)=(?:"([^"]*)"|'([^']*)')/g)) {
    const attr = m[1];
    const raw = (m[2] ?? m[3] ?? '').replace(/&amp;/g, '&');
    if (!raw || raw.startsWith('data:') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('sms:')) continue;
    if (/^javascript:/i.test(raw)) {
      add(page, `javascript: URL in ${attr}`);
      continue;
    }
    if (/^(https?:)?\/\//.test(raw)) {
      if (raw.startsWith('http://')) warn.push(`${page}  insecure link ${raw}`);
      continue;
    }
    const [target, fragment] = raw.split('#');
    let targetFile = file;
    if (target) {
      const abs = target.startsWith('/') ? target : path.posix.join(page.endsWith('/') ? page : path.posix.dirname(page) + '/', target);
      const noQuery = abs.split('?')[0];
      targetFile = resolveFile(noQuery);
      if (!targetFile) {
        // A page link without its trailing slash would redirect on the host: flag it as a problem to fix at source.
        const withSlash = resolveFile(noQuery + '/');
        add(page, withSlash ? `link needs a trailing slash: ${raw}` : `broken ${attr}: ${raw}`);
        continue;
      }
    }
    if (fragment && attr === 'href' && targetFile.endsWith('.html') && !idsOf(targetFile).has(decodeURIComponent(fragment))) {
      add(page, `no element with id "${fragment}" for link ${raw}`);
    }
  }

  // Content-Security-Policy: script-src 'self' (plus the tag manager host), so nothing inline.
  for (const m of text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1];
    if (/type=["']?application\/(ld\+)?json/i.test(attrs)) continue;
    if (!/\ssrc=/.test(attrs) && m[2].trim()) add(page, `inline script would be blocked by the CSP: ${m[2].trim().slice(0, 60)}`);
  }
  const handler = text.match(/<[a-z][^>]*\s(on[a-z]+)=["'][^>]*>/i);
  if (handler) add(page, `inline event handler (${handler[1]}) would be blocked by the CSP`);

  if (isRedirect) continue;

  // Basics every page needs
  if (!/<html[^>]*\slang=/.test(text)) add(page, 'missing lang attribute');
  const title = text.match(/<title>([^<]*)<\/title>/)?.[1]?.trim();
  if (!title) add(page, 'missing <title>');
  else if (title.length > 75) warn.push(`${page}  long title (${title.length} characters)`);
  const description = text.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1];
  if (!description) add(page, 'missing meta description');
  else if (description.length > 200) warn.push(`${page}  long description (${description.length} characters)`);
  if (!/<link\s+rel="canonical"/.test(text) && page !== '/404.html') add(page, 'missing canonical link');
  const h1 = (text.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) add(page, `expected one h1, found ${h1}`);
  for (const m of text.matchAll(/<img\b[^>]*>/g)) if (!/\salt=/.test(m[0])) add(page, `image without alt: ${m[0].slice(0, 80)}`);

  // House style: no dashes as punctuation in visible copy. Number ranges inside reference details are data, not prose.
  const visible = text
    .replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<ol class="refs[\s\S]*?<\/ol>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, (e) => (e === '&mdash;' || e === '&#8212;' || e === '&#x2014;' ? '—' : e === '&ndash;' || e === '&#8211;' || e === '&#x2013;' ? '–' : ' '));
  const dash = visible.match(/.{0,40}(—|\s–\s|\s--\s).{0,40}/);
  if (dash) add(page, `dash used as punctuation: "${dash[0].replace(/\s+/g, ' ').trim()}"`);
}

for (const url of mustExist) if (!resolveFile(url)) problems.push(`${url}  a URL from the previous site is missing`);
for (const [url, wanted] of Object.entries(mustHaveIds)) {
  const file = resolveFile(url);
  if (!file) {
    problems.push(`${url}  page missing (needed for its anchors)`);
    continue;
  }
  for (const id of wanted) if (!idsOf(file).has(id)) problems.push(`${url}  missing anchor #${id}`);
}
if (!fs.existsSync(path.join(dist, 'sitemap-index.xml'))) problems.push('sitemap-index.xml was not generated');
if (!fs.existsSync(path.join(dist, 'sw.js'))) problems.push('sw.js was not generated');

for (const w of warn) console.log(`~ ${w}`);
for (const p of problems) console.log(`x ${p}`);
console.log(`${pages.length} pages checked, ${problems.length} problem${problems.length === 1 ? '' : 's'}, ${warn.length} note${warn.length === 1 ? '' : 's'}`);
process.exit(problems.length ? 1 : 0);
