<script setup lang="ts">
import InstallTabs from '../InstallTabs.vue';
import LiveMarket from '../overview/LiveMarket.vue';
import { ArrowRightIcon } from '../site/Icons';

</script>

<!-- React's hero. -->
<template>
  <section class="ov-hero" aria-labelledby="hero-title">
    <div class="ov-container flex flex-col items-center text-center">
      <RouterLink to="/changelog" class="ov-pill-badge transition-colors hover:border-gw-blue-500">
        <span class="ov-new">New</span>
        1.0 is stable: toolbar controls and sidebar tabs
        <span aria-hidden="true" class="text-link">→</span>
      </RouterLink>
      <h1 id="hero-title" class="ov-title mt-6 max-w-4xl">The fast, flexible <span class="gw-gradient-text">Vue data grid</span></h1>
      <p class="ov-lead mt-5 max-w-2xl">
        The Vue 3 port of GridWise: the same props, behaviour and look as the React grid, built on TanStack Table and TanStack Virtual,
        styled with Tailwind and typed from end to end. Free and MIT licensed.
      </p>
      <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
        <RouterLink to="/getting-started" class="ov-btn gw-btn-primary">Get started <ArrowRightIcon /></RouterLink>
        <RouterLink to="/playground" class="ov-btn ov-btn-secondary">Try the playground</RouterLink>
      </div>
      <InstallTabs class="mt-8 w-full max-w-lg text-start" />
    </div>
    <div class="ov-container mt-14">
      <div class="ov-frame">
        <LiveMarket />
      </div>
    </div>
  </section>
</template>
