<script setup lang="ts">
import { SPONSOR_TIERS, type SponsorTier } from '../../brand/sponsors';
import { SPONSOR_URL } from '../../brand/links';
import { HeartIcon } from '../site/Icons';
import Reveal from './Reveal.vue';

/** Sponsor tiers on the home page. Empty tiers invite sponsors instead of showing logos. */
const BASE = import.meta.env.BASE_URL;

const slot = {
  lg: 'h-32 min-w-64 text-lg',
  md: 'h-24 min-w-48 text-base',
  sm: 'h-16 min-w-36 text-sm',
} as const;

const tierId = (tier: SponsorTier) => `sponsor-tier-${tier.name.toLowerCase()}`;
</script>

<template>
  <section class="ov-section" aria-labelledby="sponsors">
    <div class="ov-container">
      <Reveal class="mx-auto max-w-2xl text-center">
        <p class="ov-eyebrow">Backed by</p>
        <h2 id="sponsors" class="ov-h2 mt-3">Sponsors</h2>
        <p class="ov-lead mt-4">Sponsors keep GridWise free, maintained and moving forward. Your logo could be the first one here.</p>
      </Reveal>
      <div class="mt-12 flex flex-col gap-12">
        <Reveal v-for="(tier, n) in SPONSOR_TIERS" :key="tier.name" :delay="n">
          <div role="group" :aria-labelledby="tierId(tier)" class="flex flex-col items-center gap-4">
            <h3 :id="tierId(tier)" class="text-xs font-semibold tracking-[0.16em] text-fg-muted uppercase">{{ tier.name }}</h3>
            <ul class="flex flex-wrap justify-center gap-3">
              <li v-for="s in tier.sponsors" :key="s.name">
                <a
                  :href="s.url"
                  target="_blank"
                  rel="noreferrer"
                  :class="`gw-card flex items-center justify-center px-6 font-semibold text-heading ${slot[tier.size]}`"
                >
                  <img v-if="s.logo" :src="`${BASE}${s.logo}`" :alt="s.name" class="max-h-[60%] max-w-full" loading="lazy" />
                  <template v-else>{{ s.name }}</template>
                </a>
              </li>
              <li>
                <a
                  :href="SPONSOR_URL"
                  target="_blank"
                  rel="noreferrer"
                  :class="`group flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line-strong px-6 text-fg-muted transition-colors hover:border-link hover:text-link ${slot[tier.size]}`"
                >
                  <span class="flex items-center gap-2 font-semibold">
                    <span class="text-gw-blue-700 transition-transform group-hover:scale-110 dark:text-gw-mint-400">
                      <HeartIcon />
                    </span>
                    Become a {{ tier.one }}
                  </span>
                  <span v-if="tier.sponsors.length === 0 && tier.size !== 'sm'" aria-hidden="true" class="text-xs">Your logo here</span>
                </a>
              </li>
            </ul>
          </div>
        </Reveal>
      </div>
    </div>
  </section>
</template>
