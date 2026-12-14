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

type MdxModule = { default: Component }
const pages = import.meta.glob<MdxModule>('./pages/**/*.mdx')
const notFound: Component = { render: () => h('p', 'Page not found.') }

const loading: Component = { render: () => h('p', { class: 'text-zinc-500' }, 'Loading…') }

function pageFor(slug: string): Component {
  const load = pages[`./pages/${slug || 'index'}.mdx`]
  return load ? defineAsyncComponent({ loader: load, loadingComponent: loading }) : notFound
}

const routes: RouteRecordRaw[] = [
  ...allPages.map((p) => ({ path: `/${p.slug}`, component: pageFor(p.slug) })),
  { path: '/:pathMatch(.*)*', component: notFound },
]

createApp(App)
  .use(createRouter({
      history: createWebHistory(import.meta.env.BASE_URL),
      routes,
      // A new page starts at the top unless the link points at a section. A query-only change (an example keeping its
      // state in the URL, like React Router's `preventScrollReset`) keeps the scroll position.
      scrollBehavior: (to, from) =>
        to.path === from.path && to.hash === from.hash && from.matched.length > 0 ? false : to.hash ? { el: to.hash } : { top: 0 },
    }))
  // The Vue Query example's cache (React's docs wrap the app in a QueryClientProvider).
  .use(VueQueryPlugin)
  .mount('#app')
