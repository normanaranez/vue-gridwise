<script setup lang="ts">
import { BMC_URL, GITHUB_URL, NPM_URL, SPONSOR_URL } from '../../brand/links';
import { hasPage } from '../../nav';
import BrandLogo from './BrandLogo.vue';
import { CoffeeIcon, GithubIcon, HeartIcon, NpmIcon } from './Icons';

interface FooterLink {
  label: string;
  to?: string;
  href?: string;
}

// React's footer; an internal link shows once its page exists.
const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Docs',
    links: [
      { label: 'Getting started', to: '/getting-started' },
      { label: 'Playground', to: '/playground' },
      { label: 'API reference', to: '/api/props' },
      { label: 'Theming', to: '/theming' },
      { label: 'Recipes', to: '/recipes' },
    ],
  },
  {
    title: 'Community',
    links: [
      { label: 'GitHub', href: GITHUB_URL },
      { label: 'Issues', href: `${GITHUB_URL}/issues` },
      { label: 'Discussions', href: `${GITHUB_URL}/discussions` },
      { label: 'Contributing', to: '/contributing' },
      { label: 'Changelog', to: '/changelog' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Sponsor on GitHub', href: SPONSOR_URL },
      { label: 'Buy me a coffee', href: BMC_URL },
      { label: 'npm package', href: NPM_URL },
    ],
  },
].map((c) => ({ ...c, links: c.links.filter((l: FooterLink) => !l.to || hasPage(l.to)) }));

const YEAR = new Date().getFullYear();
const version = __LIB_VERSION__;
const linkClass = 'text-sm text-fg-muted transition-colors hover:text-heading';
const iconLink =
  'flex size-9 items-center justify-center rounded-[var(--radius-control)] border border-line text-heading hover:bg-hover';
</script>

<template>
  <footer class="relative mt-24 overflow-hidden border-t border-line">
    <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 -top-px mx-auto h-px max-w-3xl bg-[image:var(--gw-gradient-primary)] opacity-70" />
    <div class="mx-auto grid max-w-[90rem] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
      <div class="max-w-xs">
        <BrandLogo />
        <p class="mt-4 text-sm leading-relaxed text-fg-muted">The fast, flexible Vue data grid. Free and open source under the MIT license.</p>
        <div class="mt-5 flex items-center gap-2">
          <a :href="GITHUB_URL" target="_blank" rel="noreferrer" aria-label="GitHub repository" :class="iconLink"><GithubIcon /></a>
          <a :href="NPM_URL" target="_blank" rel="noreferrer" aria-label="npm package" :class="iconLink"><NpmIcon /></a>
          <a
            :href="SPONSOR_URL"
            target="_blank"
            rel="noreferrer"
            aria-label="Sponsor on GitHub"
            class="flex size-9 items-center justify-center rounded-[var(--radius-control)] border border-line text-gw-blue-700 hover:bg-hover dark:text-gw-mint-400"
            ><HeartIcon
          /></a>
          <a :href="BMC_URL" target="_blank" rel="noreferrer" aria-label="Buy me a coffee" :class="iconLink"><CoffeeIcon /></a>
        </div>
      </div>
      <nav v-for="col in COLUMNS" :key="col.title" :aria-label="col.title">
        <h2 class="text-sm font-bold">{{ col.title }}</h2>
        <ul class="mt-4 space-y-2.5">
          <li v-for="l in col.links" :key="l.label">
            <RouterLink v-if="l.to" :to="l.to" :class="linkClass">{{ l.label }}</RouterLink>
            <a v-else :href="l.href" target="_blank" rel="noreferrer" :class="linkClass">{{ l.label }}</a>
          </li>
        </ul>
      </nav>
    </div>
    <div class="border-t border-line">
      <p class="mx-auto max-w-[90rem] px-4 py-6 text-xs text-fg-muted sm:px-6">© {{ YEAR }} Norman Aranez · MIT License · v{{ version }}</p>
    </div>
  </footer>
</template>
