<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { allPages, pageTitle } from '../nav';
import Drawer from './Drawer.vue';
import SideNav from './SideNav.vue';
import SiteFooter from './site/SiteFooter.vue';
import SiteHeader from './site/SiteHeader.vue';
import Toc from './Toc.vue';

const menuOpen = ref(false);
const route = useRoute();
const slug = computed(() => route.path.replace(/^\/|\/$/g, ''));
const page = computed(() => allPages.find((p) => p.slug === slug.value));
const full = computed(() => page.value?.layout === 'full');

// A prerendered page is already on screen when the app mounts: skip the fade-ins until the first navigation.
const firstPath = route.path;
watch(
  () => route.path,
  (path) => {
    if (path !== firstPath) document.documentElement.classList.remove('gw-prerendered');
  },
);

// The built HTML of each route carries its own head; keep it right after client-side navigation too.
watch(
  [page, slug],
  () => {
    document.title = pageTitle(page.value);
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = __SITE_URL__ + slug.value;
  },
  { immediate: true },
);
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <a
      href="#content"
      class="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-[var(--radius-control)] focus:bg-page focus:px-4 focus:py-2 focus:font-semibold focus:text-heading focus:shadow-lg"
      >Skip to content</a
    >
    <SiteHeader :menu-open="menuOpen" @open-menu="menuOpen = true" />
    <Drawer :open="menuOpen" @close="menuOpen = false" />
    <main v-if="full" id="content" :key="route.path" class="gw-page-in flex-1">
      <RouterView />
    </main>
    <div v-else class="mx-auto flex w-full max-w-[90rem] flex-1 gap-10 px-4 sm:px-6">
      <aside class="hidden w-60 shrink-0 lg:sticky lg:top-16 lg:block lg:h-[calc(100vh-4rem)] lg:overflow-auto lg:py-8 lg:pe-2">
        <SideNav />
      </aside>
      <main id="content" class="min-w-0 flex-1 py-10">
        <article :key="route.path" class="gw-page-in prose-docs max-w-none">
          <RouterView />
        </article>
      </main>
      <div class="py-10">
        <Toc />
      </div>
    </div>
    <SiteFooter />
  </div>
</template>
