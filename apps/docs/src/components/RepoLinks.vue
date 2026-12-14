<script setup lang="ts">
import { GITHUB_URL, NPM_URL } from '../brand/links';
import { useRepoStats } from './repoStats';
import { GithubIcon, NpmIcon, StarIcon } from './site/Icons';

/** Header links to the npm package and the GitHub repo, with weekly downloads and stars. */
const stats = useRepoStats();
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const full = new Intl.NumberFormat('en-US');
const linkClass =
  'flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line px-2.5 text-heading transition-colors hover:bg-hover';
const countClass = 'tabular-nums text-xs text-fg-muted';
</script>

<!-- The accessible name is built from the visible text plus hidden words, so it always contains what's on screen. -->
<template>
  <div class="flex items-center gap-2">
    <a
      :href="NPM_URL"
      target="_blank"
      rel="noreferrer"
      :class="linkClass"
      :title="stats.downloads === undefined ? 'npm package' : `${full.format(stats.downloads)} downloads last week`"
    >
      <NpmIcon />
      <span class="sr-only">npm package{{ stats.downloads !== undefined ? ', ' : '' }}</span>
      <span v-if="stats.downloads !== undefined" :class="countClass">
        {{ compact.format(stats.downloads) }}<span class="sr-only"> downloads last week</span>
      </span>
    </a>
    <a
      :href="GITHUB_URL"
      target="_blank"
      rel="noreferrer"
      :class="linkClass"
      :title="stats.stars === undefined ? 'GitHub repository' : `${full.format(stats.stars)} stars on GitHub`"
    >
      <GithubIcon />
      <span class="sr-only">GitHub repository{{ stats.stars !== undefined ? ', ' : '' }}</span>
      <span v-if="stats.stars !== undefined" :class="`flex items-center gap-0.5 ${countClass}`">
        <StarIcon />{{ compact.format(stats.stars) }}<span class="sr-only"> stars</span>
      </span>
    </a>
  </div>
</template>
