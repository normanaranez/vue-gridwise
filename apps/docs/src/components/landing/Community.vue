<script setup lang="ts">
import { BMC_URL, CONTACT_URL, GITHUB_URL, SPONSOR_URL } from '../../brand/links';
import { CoffeeIcon, GithubIcon, HeartIcon, MailIcon } from '../site/Icons';
import Reveal from './Reveal.vue';

const BASE = import.meta.env.BASE_URL;
</script>

<template>
  <section class="ov-section" aria-labelledby="community">
    <div class="ov-container">
      <Reveal class="relative overflow-hidden rounded-[1.75rem] border border-line p-8 sm:p-12 dark:bg-[image:var(--gw-gradient-card)]">
        <div aria-hidden="true" class="pointer-events-none absolute -end-24 -top-24 size-96 rounded-full bg-gw-blue-500/15 blur-3xl" />
        <div aria-hidden="true" class="pointer-events-none absolute -bottom-32 start-10 size-80 rounded-full bg-gw-mint-500/10 blur-3xl" />
        <div class="relative grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <p class="ov-eyebrow">Open source</p>
            <h2 id="community" class="ov-h2 mt-3">Built in the open. <span class="gw-gradient-text">Kept alive by you.</span></h2>
            <p class="ov-lead mt-4 max-w-xl">
              GridWise is free and MIT licensed. Stars, issues, pull requests and sponsorships all help keep it maintained and growing.
            </p>
            <div class="mt-8 flex flex-wrap gap-3">
              <a :href="GITHUB_URL" target="_blank" rel="noreferrer" class="ov-btn ov-btn-secondary"><GithubIcon /> Star on GitHub</a>
              <RouterLink to="/contributing" class="ov-btn ov-btn-secondary">Contribute</RouterLink>
            </div>
          </div>
          <div class="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div class="flex flex-col gap-3">
              <a :href="SPONSOR_URL" target="_blank" rel="noreferrer" class="ov-btn gw-btn-primary h-14 justify-start px-5">
                <HeartIcon /> Sponsor on GitHub
              </a>
              <a :href="BMC_URL" target="_blank" rel="noreferrer" class="ov-btn ov-btn-secondary h-14 justify-start px-5">
                <CoffeeIcon /> Buy me a coffee
              </a>
            </div>
            <a
              :href="BMC_URL"
              target="_blank"
              rel="noreferrer"
              class="hidden rounded-2xl border border-line bg-white p-2 sm:block"
              aria-label="Buy me a coffee (QR code)"
            >
              <img :src="`${BASE}brand/bmc-qr.png`" alt="" :width="112" :height="112" loading="lazy" class="size-28" />
            </a>
          </div>
        </div>
        <div class="relative mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line pt-8">
          <div>
            <p class="font-bold text-heading">Need priority support or a custom feature?</p>
            <p class="mt-1 text-sm break-words text-fg-muted">Tell me what you need and by when.</p>
          </div>
          <a :href="CONTACT_URL" class="ov-btn ov-btn-secondary"><MailIcon /> Contact me</a>
        </div>
      </Reveal>
    </div>
  </section>
</template>
