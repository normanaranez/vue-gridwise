import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import mdx from '@mdx-js/rollup'
import rehypeShiki from '@shikijs/rehype'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import rehypeSlug from 'rehype-slug'
import remarkGfm from 'remark-gfm'
import { defineConfig } from 'vite'
import { seoPages } from './scripts/seo-pages.ts'

const lib = (p: string) => fileURLToPath(new URL(`../../packages/datagrid/src/${p}`, import.meta.url))

const libPackage: { version: string; homepage: string } = JSON.parse(
  readFileSync(new URL('../../packages/datagrid/package.json', import.meta.url), 'utf8'),
)
const libVersion = libPackage.version
const siteUrl = libPackage.homepage.replace(/\/?$/, '/')

// The docs consume the library's source directly so edits hot-reload.
export default defineConfig({
  base: process.env.DOCS_BASE ?? '/',
  // Shown in the docs header; always matches the library's package.json.
  define: { __LIB_VERSION__: JSON.stringify(libVersion), __SITE_URL__: JSON.stringify(siteUrl) },
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        // MDX's official Vue support: JSX compiled for Vue, components from @mdx-js/vue's provider.
        jsxImportSource: 'vue',
        providerImportSource: '@mdx-js/vue',
        remarkPlugins: [remarkGfm],
        rehypePlugins: [
          rehypeSlug,
          [
            rehypeShiki,
            // github-light's orange (#e36209: SFC props, parameters) is 3.9:1 on white and fails axe; CodeBlock.vue swaps it too.
            { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: 'light', colorReplacements: { '#e36209': '#b54708' } },
          ],
        ],
      }),
    },
    vue(),
    vueJsx({ include: /\.(mdx|[jt]sx)$/ }),
    tailwindcss(),
    // Per-route HTML, sitemap and 404 page for the deployed site (the package's homepage).
    seoPages(siteUrl),
  ],
  resolve: {
    // MDX output imports the provider; resolve it from the docs even for packages/datagrid/CHANGELOG.md (changelog page).
    dedupe: ['@mdx-js/vue'],
    alias: [
      { find: /^@gridwise\/vue\/styles\.css$/, replacement: lib('styles.css') },
      { find: /^@gridwise\/vue\/headless$/, replacement: lib('headless.ts') },
      { find: /^@gridwise\/vue\/vue-query$/, replacement: lib('vueQuery.ts') },
      { find: /^@gridwise\/vue$/, replacement: lib('index.ts') },
    ],
  },
})
