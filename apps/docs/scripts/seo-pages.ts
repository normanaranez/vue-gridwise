/**
 * Build-time SEO for the docs. GitHub Pages serves a single-page app's deep links
 * through 404.html, so every page but the home page would answer with HTTP 404 and
 * never be indexed. This plugin writes one HTML file per route instead
 * (`features/sorting.html`, which Pages serves at `/features/sorting` with status
 * 200), each with its own title, description, canonical URL and Open Graph tags,
 * plus a sitemap.xml and a noindex 404.html for unknown URLs.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { allPages, pageTitle, type NavPage } from '../src/nav.ts';

const pagesDir = new URL('../src/pages/', import.meta.url);

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Markdown or MDX inline text as plain text: links keep their text, inline code keeps its content, JSX tags go. */
function plainText(markdown: string): string {
  return markdown
    .split(/(`[^`]*`)/)
    .map((part, i) =>
      i % 2
        ? part.slice(1, -1)
        : part
            .replace(/!?\[([^\]]+)\]\([^)]*\)/g, '$1')
            .replace(/<[^>]+>/g, '')
            .replace(/\*\*|__|(?<!\w)[*_](?!\s)|(?<!\s)[*_](?!\w)/g, ''),
    )
    .join('')
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A page's opening prose, as plain text cut to fit a search snippet: the first
 * paragraph, joined by what follows it (often the list it introduces) while short.
 */
export function describePage(slug: string, fallback: string): string {
  let source: string;
  try {
    source = readFileSync(new URL(`${slug || 'index'}.mdx`, pagesDir), 'utf8');
  } catch {
    return fallback;
  }
  const blocks = source
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block && !/^(#|<|import |export |\||>|```)/.test(block));
  let text = '';
  for (const block of blocks) {
    text = text ? `${text} ${plainText(block)}` : plainText(block);
    if (text.length >= 120 && !text.endsWith(':')) break;
  }
  if (!text) return fallback;
  if (text.length <= 160) return text;
  return `${text.slice(0, 157).replace(/[\s,;:]+\S*$/, '')}…`;
}

function headFor(page: NavPage, url: string, description: string, image: string) {
  const title = escapeHtml(pageTitle(page));
  const desc = escapeHtml(description);
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${desc}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="GridWise" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${desc}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta name="twitter:card" content="summary" />`,
  ].join('\n    ');
}

/** `siteUrl` is the deployed docs root with a trailing slash, e.g. https://example.github.io/repo/. */
export function seoPages(siteUrl: string): Plugin {
  let outDir = '';
  return {
    name: 'docs-seo-pages',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    writeBundle() {
      const template = readFileSync(resolve(outDir, 'index.html'), 'utf8');
      const siteHead = /<title>[\s\S]*?<meta name="description"[^>]*>/;
      if (!siteHead.test(template)) throw new Error('docs-seo-pages: index.html is missing its <title> and description');
      const siteDescription = template.match(/<meta name="description" content="([^"]*)"/)![1];
      const image = `${siteUrl}logo_with_name.png`;

      const urls: string[] = [];
      for (const page of allPages) {
        const url = siteUrl + page.slug;
        urls.push(url);
        // A function replacement, so `$&` and the like in page text stay literal.
        const head = headFor(page, url, page.description ?? describePage(page.slug, siteDescription), image);
        const html = template.replace(siteHead, () => head);
        const file = resolve(outDir, page.slug ? `${page.slug}.html` : 'index.html');
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, html);
      }

      // Unknown URLs still load the app (which shows "Page not found") but stay out of the index.
      writeFileSync(
        resolve(outDir, '404.html'),
        template.replace('<meta charset="UTF-8" />', () => '<meta charset="UTF-8" />\n    <meta name="robots" content="noindex" />'),
      );

      const today = new Date().toISOString().slice(0, 10);
      writeFileSync(
        resolve(outDir, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map((u) => `  <url><loc>${escapeHtml(u)}</loc><lastmod>${today}</lastmod></url>`)
          .join('\n')}\n</urlset>\n`,
      );
    },
  };
}
