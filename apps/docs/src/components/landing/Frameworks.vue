<script setup lang="ts">
import { CURRENT_FRAMEWORK, frameworkCount, FRAMEWORKS, listNames } from '../../brand/frameworks';
import FrameworkIcon from '../site/FrameworkIcon.vue';
import Reveal from './Reveal.vue';
</script>

<template>
  <section class="ov-section" aria-labelledby="frameworks">
    <div class="ov-container">
      <Reveal class="max-w-2xl">
        <p class="ov-eyebrow">Frameworks</p>
        <h2 id="frameworks" class="ov-h2 mt-3">One grid, {{ frameworkCount }} frameworks</h2>
        <p class="ov-lead mt-4">
          GridWise is built natively for {{ listNames(FRAMEWORKS) }} on the same TanStack core. The features, the config format and the docs
          match, so a team can switch frameworks without learning a new grid.
        </p>
      </Reveal>
      <ul class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Reveal
          v-for="(f, n) in FRAMEWORKS"
          :key="f.id"
          as="li"
          :delay="n"
          class="flex flex-col gap-4 rounded-2xl border border-line bg-page p-6"
        >
          <div class="flex items-center gap-3">
            <span class="flex size-11 items-center justify-center rounded-xl border border-line bg-surface">
              <FrameworkIcon :id="f.id" :size="24" />
            </span>
            <div>
              <h3 class="font-display text-lg font-bold text-heading">{{ f.name }}</h3>
              <p class="font-mono text-xs text-fg-muted">{{ f.pkg }}</p>
            </div>
            <span
              v-if="f.id === CURRENT_FRAMEWORK"
              class="ms-auto rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold text-fg-muted"
              >You&apos;re here</span
            >
          </div>
          <code
            class="block overflow-x-auto rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2 font-mono text-xs text-heading"
            >npm install {{ f.pkg }}</code
          >
          <div class="mt-auto flex flex-wrap gap-2">
            <RouterLink v-if="f.id === CURRENT_FRAMEWORK" to="/getting-started" class="ov-btn ov-btn-secondary">{{ f.name }} docs</RouterLink>
            <a v-else :href="`${f.docs}getting-started`" class="ov-btn ov-btn-secondary">{{ f.name }} docs</a>
            <a :href="f.repo" target="_blank" rel="noreferrer" class="ov-btn ov-btn-secondary" :aria-label="`${f.name} source on GitHub`">
              GitHub
            </a>
          </div>
        </Reveal>
      </ul>
    </div>
  </section>
</template>
