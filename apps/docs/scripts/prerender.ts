/**
 * Puts each docs page's rendered content into its built HTML file, so search
 * engines and link previews see the text without running JavaScript. Run after
 * `vite build` (which writes one HTML file per route, see seo-pages.ts), with the
 * same DOCS_BASE. The app still mounts on the client with createApp (not
 * hydration), which replaces this snapshot, so it never has to match Vue's
 * output exactly.
 *
 * Runs on Node's own type stripping, like generate-api.ts. Uses Playwright's
 * Chromium: `pnpm exec playwright install chromium` first.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { allPages } from '../src/nav.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(root, 'dist');
const emptyRoot = '<div id="app"></div>';

const server = await preview({ root, preview: { port: 0, strictPort: false, open: false }, logLevel: 'warn' });
const origin = server.resolvedUrls?.local[0];
if (!origin) throw new Error('prerender: the preview server has no local URL');

const browser = await chromium.launch();
const snapshots = new Map<string, string>();
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
  for (const page of allPages) {
    const tab = await context.newPage();
    await tab.goto(new URL(page.slug, origin).href, { waitUntil: 'networkidle' });
    await tab.locator('#content').waitFor();
    await tab.getByText('Loading…', { exact: true }).waitFor({ state: 'detached' }).catch(() => undefined);
    const html = await tab.locator('#app').evaluate((el) => {
      // Sections that fade in on scroll start hidden; show them all, so readers without JavaScript see them.
      for (const node of el.querySelectorAll('.gw-reveal')) node.classList.add('is-visible');
      return el.innerHTML;
    });
    if (!html.includes('id="content"')) throw new Error(`prerender: /${page.slug} rendered no content`);
    snapshots.set(page.slug, html);
    await tab.close();
  }
} finally {
  await browser.close();
  await new Promise<void>((done) => server.httpServer.close(() => done()));
}

// Written only after every page rendered, so the preview server never served a half-written site.
for (const [slug, html] of snapshots) {
  const file = resolve(dist, slug ? `${slug}.html` : 'index.html');
  const page = readFileSync(file, 'utf8');
  if (!page.includes(emptyRoot)) throw new Error(`prerender: ${file} has no empty #app (prerendered twice?)`);
  // A function replacement, so `$&` and the like in page text stay literal. The class keeps the
  // fade-in animations off until the first client-side navigation (see DocLayout.vue).
  writeFileSync(file, page.replace(emptyRoot, () => `<div id="app">${html}</div>`).replace('<html lang="en">', () => '<html lang="en" class="gw-prerendered">'));
}
console.log(`prerendered ${snapshots.size} pages`);
