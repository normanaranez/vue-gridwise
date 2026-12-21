<script setup lang="ts">
import Bento from '../landing/Bento.vue';
import CodeToResult from '../landing/CodeToResult.vue';
import Community from '../landing/Community.vue';
import Comparison from '../landing/Comparison.vue';
import Frameworks from '../landing/Frameworks.vue';
import Hero from '../landing/Hero.vue';
import LazyMount from '../landing/LazyMount.vue';
import PerfShowcase from '../landing/PerfShowcase.vue';
import Reveal from '../landing/Reveal.vue';
import Sponsors from '../landing/Sponsors.vue';
import FeatureTour from './FeatureTour.vue';
import StyledShowcase from './StyledShowcase.vue';
import './overview.css';

const FEATURES: { title: string; items: { to: string; name: string; text: string }[] }[] = [
  {
    title: 'Data',
    items: [
      { to: '/features/virtualization', name: 'Virtualization', text: 'Only visible rows and columns are rendered.' },
      { to: '/features/infinite-scroll', name: 'Infinite scroll', text: 'Load pages from any API, with Vue Query support.' },
      { to: '/features/pagination', name: 'Pagination', text: 'Page buttons and page sizes, for client or server data.' },
      { to: '/features/tree-data', name: 'Tree data', text: 'Folders, org charts and other nested rows.' },
      { to: '/features/export', name: 'Export', text: 'CSV and Excel, with grouped headers.' },
    ],
  },
  {
    title: 'Columns',
    items: [
      { to: '/features/grouped-columns', name: 'Grouped columns', text: 'Nested headers that move as a unit.' },
      { to: '/features/drag-and-drop', name: 'Drag and drop', text: 'Reorder columns; groups stay together.' },
      { to: '/features/pinning', name: 'Pinning', text: 'Freeze columns to either side.' },
      { to: '/features/sidebar', name: 'Columns sidebar', text: 'Show, hide and find columns.' },
    ],
  },
  {
    title: 'Finding rows',
    items: [
      { to: '/features/sorting', name: 'Sorting', text: 'Multi-column, on the client or the server.' },
      { to: '/features/filtering', name: 'Filtering', text: 'Text, number, date and set filters, plus quick search.' },
      { to: '/features/row-selection', name: 'Row selection', text: 'Checkboxes and select-all across pages.' },
      { to: '/features/cell-range', name: 'Cell ranges', text: 'Select cells and copy them like a spreadsheet.' },
    ],
  },
  {
    title: 'Fitting in',
    items: [
      { to: '/theming', name: 'Theming', text: 'Tokens, dark mode, densities and seven presets, including Element Plus.' },
      { to: '/features/persistence', name: 'Persistence', text: 'Save layouts, with undo and redo.' },
      { to: '/features/i18n-rtl', name: 'i18n and RTL', text: 'Every string translatable; right-to-left layouts.' },
      { to: '/hotkeys', name: 'Keyboard', text: 'Full keyboard use and configurable hotkeys.' },
    ],
  },
];
</script>

<!-- React's landing page (`Overview.tsx` at the pinned commit), with Vue Query where React says React Query. -->
<template>
  <div class="ov">
    <Hero />
    <Bento />
    <PerfShowcase />
    <CodeToResult />

    <section class="ov-section" aria-labelledby="style-it">
      <div class="ov-container">
        <Reveal class="mx-auto max-w-2xl text-center">
          <p class="ov-eyebrow">Theming</p>
          <h2 id="style-it" class="ov-h2 mt-3">Make it look like <span class="gw-gradient-text">your product</span></h2>
          <p class="ov-lead mt-4">
            These two grids are the same component as the one at the top. Only theme tokens and cell renderers change, and both live in
            your code, not in the library.
          </p>
        </Reveal>
        <div class="mt-12">
          <LazyMount :height="500" label="styled grids">
            <StyledShowcase />
          </LazyMount>
        </div>
      </div>
    </section>

    <Comparison />

    <Frameworks />

    <section class="ov-section" aria-labelledby="included">
      <div class="ov-container">
        <Reveal class="max-w-2xl">
          <p class="ov-eyebrow">Features</p>
          <h2 id="included" class="ov-h2 mt-3">What's included</h2>
        </Reveal>
        <div class="ov-features mt-10">
          <Reveal v-for="(group, n) in FEATURES" :key="group.title" :delay="n">
            <h3>{{ group.title }}</h3>
            <ul>
              <li v-for="item in group.items" :key="item.to">
                <RouterLink :to="item.to">{{ item.name }}</RouterLink>
                <span>{{ item.text }}</span>
              </li>
            </ul>
          </Reveal>
        </div>
      </div>
    </section>

    <section class="ov-section pt-0" aria-labelledby="everything">
      <div class="ov-container">
        <Reveal class="max-w-2xl">
          <h2 id="everything" class="ov-h2">Everything switched on</h2>
          <p class="ov-lead mt-4">
            Try every feature here, without opening the docs. The first grid groups rows, edits cells, fills ranges and saves views; the
            other tabs show tree data with row drag, master-detail and 100,000 rows from a server. Open the code to see the props.
          </p>
        </Reveal>
        <LazyMount :height="680" label="feature tour">
          <FeatureTour />
        </LazyMount>
      </div>
    </section>

    <Sponsors />
    <Community />
  </div>
</template>
