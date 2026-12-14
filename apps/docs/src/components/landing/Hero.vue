<script setup lang="ts">
import BasicGrid from '../../examples/BasicGrid.vue';
import ExampleFrame from '../ExampleFrame.vue';
import InstallTabs from '../InstallTabs.vue';
import { ArrowRightIcon } from '../site/Icons';

const version = __LIB_VERSION__;
</script>

<!--
  React's hero. Until the port reaches parity, the badge says "pre-release" instead of
  announcing a feature, there is no playground button, and the frame shows the basic grid
  instead of the live market (which arrives with the Phase 6 landing page).
-->
<template>
  <section class="ov-hero" aria-labelledby="hero-title">
    <div class="ov-container flex flex-col items-center text-center">
      <p class="ov-pill-badge">
        <span class="ov-new">Pre-release</span>
        v{{ version }}: the Vue port is in progress
      </p>
      <h1 id="hero-title" class="ov-title mt-6 max-w-4xl">The fast, flexible <span class="gw-gradient-text">Vue data grid</span></h1>
      <p class="ov-lead mt-5 max-w-2xl">
        The Vue 3 port of GridWise: the same props, behaviour and look as the React grid, built on TanStack Table and TanStack Virtual,
        styled with Tailwind and typed from end to end. Free and MIT licensed.
      </p>
      <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
        <RouterLink to="/getting-started" class="ov-btn gw-btn-primary">Get started <ArrowRightIcon /></RouterLink>
      </div>
      <InstallTabs class="mt-8 w-full max-w-lg text-start" />
    </div>
    <div class="ov-container mt-14">
      <div class="ov-frame">
        <ExampleFrame><BasicGrid /></ExampleFrame>
      </div>
    </div>
  </section>
</template>
