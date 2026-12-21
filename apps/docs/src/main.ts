import { createApp, defineAsyncComponent, h, type Component } from 'vue'
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { VueQueryPlugin } from '@tanstack/vue-query'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import '@gridwise/vue/styles.css'
import './index.css'
import App from './App.vue'
import { allPages } from './nav'

// Each route is also a static file (`features/sorting.html`); a link to that name opens the route.
// Runs before the router is created, because createWebHistory reads the URL then.
if (window.location.pathname.endsWith('.html')) {
  const clean = window.location.pathname.replace(/(?:\/index)?\.html$/, '') || '/'
  window.history.replaceState(null, '', clean + window.location.search + window.location.hash)
}

type MdxModule = { default: Component }
const pages = import.meta.glob<MdxModule>('./pages/**/*.mdx')
const notFound: Component = { render: () => h('p', 'Page not found.') }

const loading: Component = { render: () => h('p', { class: 'text-zinc-500' }, 'Loading…') }

/** Page modules already loaded, rendered as they are rather than through an async wrapper. */
const loaded: Record<string, MdxModule> = {}

function pageFor(slug: string): Component {
  const file = `./pages/${slug || 'index'}.mdx`
  const load = pages[file]
  if (!load) return notFound
  // The first page is loaded before mounting (below), so it renders straight away, never as "Loading…".
  // Other pages load on first visit; the first visit to them goes through the async wrapper.
  const page = defineAsyncComponent({ loader: load, loadingComponent: loading })
  return { name: 'DocsPage', render: () => h(loaded[file]?.default ?? page) }
}

const routes: RouteRecordRaw[] = [
  ...allPages.map((p) => ({ path: `/${p.slug}`, component: pageFor(p.slug) })),
  { path: '/:pathMatch(.*)*', component: notFound },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  // A new page starts at the top unless the link points at a section. A query-only change (an example keeping its
  // state in the URL, like React Router's `preventScrollReset`) keeps the scroll position.
  scrollBehavior: (to, from) =>
    to.path === from.path && to.hash === from.hash && from.matched.length > 0 ? false : to.hash ? { el: to.hash } : { top: 0 },
})

const app = createApp(App)
  .use(router)
  // The Vue Query example's cache (React's docs wrap the app in a QueryClientProvider).
  .use(VueQueryPlugin)

// Mount once the first route has resolved and its page module has loaded: the prerendered HTML in
// #app stays on screen until Vue replaces it with the same page, never with an empty page or "Loading…".
const firstFile = `./pages/${window.location.pathname.slice(import.meta.env.BASE_URL.length).replace(/\/$/, '') || 'index'}.mdx`
const firstPage = pages[firstFile]?.().then((mod) => {
  loaded[firstFile] = mod
})
Promise.all([router.isReady(), firstPage]).then(
  () => app.mount('#app'),
  () => app.mount('#app'),
)
