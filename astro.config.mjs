import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import remarkCite from './src/lib/remark-cite.mjs';
import rehypeTables from './src/lib/rehype-tables.mjs';

/**
 * Writes /sw.js after each build. The worker keeps the 3D scene's models and animations
 * (about 10 MB) and the site's own scripts and styles in the browser cache, each from the first
 * time a page asks for it, so a repeat visit does not download them again. Nothing is fetched
 * ahead of need: a visitor who never opens the home page never downloads the arena.
 * Pages themselves are never cached. A new build gets a new cache name, which clears the old one.
 */
function serviceWorker() {
  return {
    name: 'fm-service-worker',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const out = fileURLToPath(dir);
        const source = `/* Generated at build time by astro.config.mjs. Do not edit. */
const VERSION = ${JSON.stringify('fm-' + Date.now())};

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Pages must stay fresh across deploys, so never answer a navigation from the cache
  if (req.mode === 'navigate' || req.destination === 'document') return;
  // Only fingerprinted build files and the 3D assets are cached
  if (!/^\\/(assets|_astro)\\//.test(url.pathname)) return;

  e.respondWith(
    (async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      const res = await fetch(req);
      if (res.ok && res.status === 200) {
        const c = await caches.open(VERSION);
        c.put(req, res.clone());
      }
      return res;
    })(),
  );
});
`;
        await writeFile(join(out, 'sw.js'), source);
      },
    },
  };
}

export default defineConfig({
  site: 'https://fightmedics.com',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  integrations: [sitemap(), serviceWorker()],
  markdown: {
    processor: unified({ remarkPlugins: [remarkCite], rehypePlugins: [rehypeTables] }),
  },
  vite: {
    // The site's Content-Security-Policy allows scripts from this origin only, so nothing may be inlined.
    build: { assetsInlineLimit: 0 },
  },
});
