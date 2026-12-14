<script setup lang="ts">
import { hasPage } from '../../nav';
import RepoLinks from '../RepoLinks.vue';
import BrandLogo from './BrandLogo.vue';
import CoffeeButton from './CoffeeButton.vue';
import ExampleSettings from './ExampleSettings.vue';
import { MenuIcon } from './Icons';
import SponsorButton from './SponsorButton.vue';
import ThemeToggle from './ThemeToggle.vue';

defineProps<{ menuOpen: boolean }>();
const emit = defineEmits<{ 'open-menu': [] }>();

// React's header links; each shows once its page exists.
const LINKS = [
  { to: '/getting-started', label: 'Docs' },
  { to: '/playground', label: 'Playground' },
  { to: '/api/props', label: 'API' },
  { to: '/theming', label: 'Theming' },
].filter((l) => hasPage(l.to));

const version = __LIB_VERSION__;
</script>

<template>
  <header class="gw-glass sticky top-0 z-40 border-b border-line">
    <div class="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-4 sm:px-6">
      <button
        type="button"
        class="flex size-9 items-center justify-center rounded-[var(--radius-control)] text-heading hover:bg-hover lg:hidden"
        aria-label="Open navigation"
        :aria-expanded="menuOpen"
        aria-controls="site-drawer"
        @click="emit('open-menu')"
      >
        <MenuIcon />
      </button>
      <BrandLogo />
      <span class="hidden rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-fg-muted sm:inline">v{{ version }}</span>
      <nav aria-label="Main" class="ms-4 hidden items-center gap-1 lg:flex">
        <RouterLink v-for="l in LINKS" :key="l.to" v-slot="{ href, navigate, isActive }" :to="l.to" custom>
          <a
            :href="href"
            :aria-current="isActive ? 'page' : undefined"
            :class="`rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors hover:bg-hover ${isActive ? 'text-link' : 'text-heading'}`"
            @click="navigate"
            >{{ l.label }}</a
          >
        </RouterLink>
      </nav>
      <div class="ms-auto flex items-center gap-2">
        <div class="hidden 2xl:block">
          <ExampleSettings />
        </div>
        <ThemeToggle />
        <!-- On phones the header is full; the repo links move into the menu. -->
        <div class="hidden md:block">
          <RepoLinks />
        </div>
        <div class="hidden items-center gap-2 sm:flex">
          <SponsorButton />
          <CoffeeButton />
        </div>
      </div>
    </div>
  </header>
</template>
