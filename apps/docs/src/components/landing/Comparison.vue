<script setup lang="ts">
import { h, type FunctionalComponent } from 'vue';
import Reveal from './Reveal.vue';

/*
 * Every competitor cell was checked against that project's own docs (sources below): AG Grid and TanStack on 2026-12-11,
 * Element Plus on 2026-12-14 against its docs source and Table V2's grid source (dev branch).
 * GridWise cells describe what the library ships today; "Not yet" means typed in the API but not built.
 * Rows where a competitor fact could not be confirmed were left out.
 */
type Cell = { v: 'yes' } | { v: 'paid'; tier: string } | { v: 'partial'; note: string } | { v: 'logic' } | { v: 'no'; note?: string };

const yes: Cell = { v: 'yes' };
const logic: Cell = { v: 'logic' };
const no: Cell = { v: 'no' };
const paid = (tier: string): Cell => ({ v: 'paid', tier });
const partial = (note: string): Cell => ({ v: 'partial', note });

const PRODUCTS = ['GridWise', 'AG Grid Community', 'Element Plus Table', 'TanStack Table'] as const;

const ROWS: { feature: string; cells: [Cell, Cell, Cell, Cell] }[] = [
  { feature: 'Row virtualization', cells: [yes, yes, partial('Table V2 (beta) only'), logic] },
  { feature: 'Column virtualization', cells: [yes, yes, no, logic] },
  { feature: 'Multi-column sorting', cells: [yes, yes, partial('One column; V2 shows indicators only'), logic] },
  { feature: 'Set (checkbox list) filters', cells: [yes, paid('Enterprise'), yes, logic] },
  { feature: 'Multi-row checkbox selection', cells: [yes, yes, yes, logic] },
  { feature: 'Drag-and-drop column reordering', cells: [yes, yes, no, logic] },
  { feature: 'Column pinning', cells: [yes, yes, yes, logic] },
  { feature: 'Grouped column headers', cells: [yes, yes, yes, logic] },
  { feature: 'Row grouping & aggregation', cells: [yes, paid('Enterprise'), partial('Footer totals only'), logic] },
  { feature: 'Tree data', cells: [yes, paid('Enterprise'), yes, logic] },
  { feature: 'CSV export', cells: [yes, yes, no, { v: 'no' }] },
  { feature: 'Excel (.xlsx) export', cells: [yes, paid('Enterprise'), no, { v: 'no' }] },
  {
    feature: 'Cell range selection + copy',
    cells: [yes, paid('Enterprise'), no, partial('Range logic; you write the clipboard code')],
  },
  { feature: 'Right-to-left layouts', cells: [yes, yes, no, partial('RTL-aware pinning and resizing')] },
  { feature: 'Cell editing', cells: [yes, yes, partial('You render editors in cell slots'), { v: 'no' }] },
  { feature: 'Master-detail rows', cells: [yes, paid('Enterprise'), yes, logic] },
  {
    feature: 'Free-tier license',
    cells: [
      { v: 'partial', note: 'MIT' },
      { v: 'partial', note: 'MIT' },
      { v: 'partial', note: 'MIT' },
      { v: 'partial', note: 'MIT' },
    ],
  },
];

const SOURCES = [
  ['AG Grid: Community vs Enterprise', 'https://www.ag-grid.com/vue-data-grid/community-vs-enterprise/'],
  ['AG Grid: row sorting', 'https://www.ag-grid.com/vue-data-grid/row-sorting/'],
  ['AG Grid: filtering', 'https://www.ag-grid.com/vue-data-grid/filtering/'],
  ['AG Grid: CSV export', 'https://www.ag-grid.com/vue-data-grid/csv-export/'],
  ['AG Grid: RTL', 'https://www.ag-grid.com/vue-data-grid/rtl/'],
  ['Element Plus: Table', 'https://element-plus.org/en-US/component/table.html'],
  ['Element Plus: Virtualized Table (beta)', 'https://element-plus.org/en-US/component/table-v2.html'],
  ['Element Plus: Table V2 grid source (one grid column per row)', 'https://github.com/element-plus/element-plus/blob/dev/packages/components/table-v2/src/table-grid.tsx'],
  ['Element Plus: license (MIT)', 'https://github.com/element-plus/element-plus/blob/dev/LICENSE'],
  ['TanStack Table: overview', 'https://tanstack.com/table/latest/docs/overview'],
  ['TanStack Table: cell selection', 'https://tanstack.com/table/latest/docs/framework/vue/guide/cell-selection'],
] as const;

const Check: FunctionalComponent = () =>
  h('svg', { viewBox: '0 0 16 16', width: '20', height: '20', 'aria-hidden': 'true', class: 'text-gw-blue-700 dark:text-gw-mint-400' }, [
    h('circle', { cx: '8', cy: '8', r: '7.25', fill: 'currentColor', opacity: '0.18' }),
    h('path', {
      d: 'M4.75 8.25 7 10.5l4.25-4.75',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.75',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  ]);
</script>

<template>
  <section class="ov-section" aria-labelledby="compare">
    <div class="ov-container">
      <Reveal class="mx-auto max-w-2xl text-center">
        <p class="ov-eyebrow">How it compares</p>
        <h2 id="compare" class="ov-h2 mt-3">The features other grids <span class="gw-gradient-text">charge for</span></h2>
        <p class="ov-lead mt-4">
          Free tiers only. A tier name means the feature needs that paid plan; "logic only" means you build the UI yourself.
        </p>
      </Reveal>
      <!-- relative: the screen-reader-only labels are absolutely positioned and must stay inside the scroll box. -->
      <Reveal class="gw-card relative mt-12 overflow-x-auto">
        <table class="w-full min-w-[46rem] border-collapse text-sm">
          <!-- React compares MUI X; the Vue page compares Element Plus, the most used Vue UI kit's table. -->
          <caption class="sr-only">Feature comparison of GridWise and the free tiers of other data grids</caption>
          <thead>
            <tr class="border-b border-line">
              <th scope="col" class="px-5 py-4 text-start font-semibold text-fg-muted">Feature</th>
              <th
                v-for="(p, n) in PRODUCTS"
                :key="p"
                scope="col"
                :class="`px-4 py-4 text-start font-display font-bold ${n === 0 ? 'bg-gw-blue-500/10 text-heading' : 'text-heading'}`"
              >
                <span v-if="n === 0" class="gw-gradient-text">{{ p }}</span>
                <template v-else>{{ p }}</template>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in ROWS" :key="row.feature" class="border-b border-line last:border-0 hover:bg-hover">
              <th scope="row" class="px-5 py-3 text-start font-medium text-heading">{{ row.feature }}</th>
              <td v-for="(c, n) in row.cells" :key="n" :class="`px-4 py-3 align-middle ${n === 0 ? 'bg-gw-blue-500/10' : ''}`">
                <span v-if="c.v === 'yes'" class="inline-flex items-center gap-1.5">
                  <Check />
                  <span class="sr-only">Yes</span>
                </span>
                <span v-else-if="c.v === 'paid'" class="rounded-full border border-line px-2 py-0.5 text-xs font-semibold text-fg-muted">{{
                  c.tier
                }}</span>
                <span v-else-if="c.v === 'partial'" class="text-xs">{{ c.note }}</span>
                <span v-else-if="c.v === 'logic'" class="text-xs text-fg-muted">Logic only</span>
                <span v-else class="text-xs text-fg-muted">{{ c.note ?? 'No' }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </Reveal>
      <details class="mt-5 text-sm text-fg-muted">
        <summary class="cursor-pointer font-medium text-heading">Sources (checked 11 December 2026)</summary>
        <ul class="mt-3 grid gap-1.5 sm:grid-cols-2">
          <li v-for="[label, href] in SOURCES" :key="href">
            <a :href="href" target="_blank" rel="noreferrer" class="text-link underline-offset-2 hover:underline">{{ label }}</a>
          </li>
        </ul>
        <p class="mt-3">
          Spot something out of date?
          <a href="https://github.com/normanaranez/vue-gridwise/issues/new" target="_blank" rel="noreferrer" class="text-link underline">
            Open an issue
          </a>
          and it will be fixed.
        </p>
      </details>
    </div>
  </section>
</template>
