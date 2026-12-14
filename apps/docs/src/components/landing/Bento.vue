<script lang="ts">
import { defineComponent, h, type PropType, type VNode } from 'vue';
import { RouterLink } from 'vue-router';
import Reveal from './Reveal.vue';

const i = {
  width: 18,
  height: 18,
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 1.8,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
  'aria-hidden': 'true',
  viewBox: '0 0 24 24',
} as const;
const svg = (...children: VNode[]) => h('svg', i, children);
const path = (d: string) => h('path', { d });
const circle = (cx: string, cy: string, r: string) => h('circle', { cx, cy, r });

const ICONS = {
  rows: () => svg(path('M4 6h16M4 12h16M4 18h10')),
  filter: () => svg(path('M4 5h16l-6 7v6l-4 2v-8z')),
  palette: () =>
    svg(
      path('M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-1.2-1-1.4-1-2.4s.8-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5z'),
      circle('7.5', '11', '1'),
      circle('10.5', '7', '1'),
      circle('15', '7.5', '1'),
    ),
  ts: () =>
    svg(
      h('rect', { x: '3', y: '3', width: '18', height: '18', rx: '3' }),
      path('M8 11h5M10.5 11v6M18 11.5c-.5-.6-1.2-.8-2-.6-1 .3-1.2 1.6-.3 2l1.4.6c.9.4.7 1.8-.4 2-.8.2-1.6-.1-2.1-.7'),
    ),
  bolt: () => svg(path('M13 3 5 14h6l-1 7 8-11h-6z')),
  a11y: () => svg(circle('12', '4.5', '1.5'), path('M5 8.5 12 10l7-1.5M12 10v4m0 0-3 6m3-6 3 6')),
  group: () => svg(path('M4 5h6M4 5v14M4 12h6M4 19h6M14 5h6M14 12h6M14 19h6')),
  copy: () =>
    svg(h('rect', { x: '8', y: '8', width: '12', height: '12', rx: '2' }), path('M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2')),
};

/** React's local `Card`: body text in the default slot, the live demo in the `demo` slot. */
const Card = defineComponent({
  name: 'BentoCard',
  props: {
    icon: { type: String as PropType<keyof typeof ICONS>, required: true },
    title: { type: String, required: true },
    className: { type: String, default: '' },
    delay: { type: Number, required: true },
    to: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    return () =>
      h(
        Reveal,
        { as: 'article', delay: props.delay, class: `ov-card ${props.className}` },
        {
          default: () => [
            h('div', { class: 'ov-card-body' }, [
              h('span', { class: 'ov-icon' }, [ICONS[props.icon]()]),
              h('h3', [props.to ? h(RouterLink, { to: props.to, class: 'hover:text-link' }, () => props.title) : props.title]),
              h('div', { class: 'mt-1.5 text-[0.925rem] leading-relaxed text-fg-muted' }, slots.default?.()),
            ]),
            slots.demo ? h('div', { class: 'ov-card-demo' }, slots.demo()) : null,
          ],
        },
      );
  },
});

const TS_SNIPPET = `const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'Name' },
  { accessorKey: 'salary', header: 'Salary',
    meta: { dataType: 'number', aggregation: 'sum' } },
];

const grid = ref<DataGridRef<Person> | null>(null);
const picked = grid.value?.getSelectedRows(); // Person[]`;

// Measured with `pnpm --filter @gridwise/vue size` (2026-12-14); update when the budgets change.
const SIZES = [
  { label: 'Every feature', kb: 147.1 },
  { label: 'Headless core', kb: 44.8 },
  { label: 'Stylesheet', kb: 3.7 },
];

const KEYS = ['↑', '↓', '←', '→', 'Enter', 'Space', 'Ctrl C'];
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import CodeBlock from '../CodeBlock.vue';
import LazyMount from './LazyMount.vue';
import MiniDemos from './MiniDemos.vue';

/* KeyCaps: steps the highlighted key unless the reader prefers reduced motion. */
const active = ref(0);
let timer: number | undefined;
onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  timer = window.setInterval(() => (active.value = (active.value + 1) % KEYS.length), 900);
});
onBeforeUnmount(() => window.clearInterval(timer));
</script>

<template>
  <section class="ov-section" aria-labelledby="why">
    <div class="ov-container">
      <Reveal class="mx-auto max-w-2xl text-center">
        <p class="ov-eyebrow">Why GridWise</p>
        <h2 id="why" class="ov-h2 mt-3">Everything a data-heavy app needs, <span class="gw-gradient-text">already wired up</span></h2>
        <p class="ov-lead mt-4">Each card below is a live grid. Click, sort, filter and scroll them.</p>
      </Reveal>

      <div class="ov-bento mt-14">
        <Card icon="rows" title="100,000 rows, smooth" to="/features/virtualization" :delay="0" class-name="lg:col-span-4 lg:row-span-2">
          Rows and columns are virtualized with TanStack Virtual, so only what's on screen is in the DOM, however much data you load.
          <template #demo>
            <LazyMount :height="430" label="virtualized grid"><MiniDemos demo="virtual" /></LazyMount>
          </template>
        </Card>

        <Card icon="bolt" title="Small for what it does" :delay="1" class-name="lg:col-span-2">
          <p class="ov-stat mt-3">147<span class="text-2xl"> kB</span></p>
          <ul class="mt-5 space-y-3">
            <li v-for="s in SIZES" :key="s.label">
              <div class="mb-1 flex justify-between text-xs">
                <span>{{ s.label }}</span>
                <span class="font-semibold text-heading tabular-nums">{{ s.kb }} kB</span>
              </div>
              <div class="ov-bar">
                <span :style="{ width: `${Math.max(3, (s.kb / 147.1) * 100)}%` }" />
              </div>
            </li>
          </ul>
          <p class="mt-4 text-xs">Minified and brotli-compressed, Vue excluded. Checked by size-limit on every push.</p>
        </Card>

        <Card icon="a11y" title="Keyboard and screen reader first" to="/hotkeys" :delay="2" class-name="lg:col-span-2">
          <p>
            ARIA <code class="font-mono text-xs">grid</code> and <code class="font-mono text-xs">treegrid</code> roles, full keyboard navigation,
            configurable hotkeys, right-to-left layouts and axe checks in CI.
          </p>
          <div class="mt-4">
            <div class="flex flex-wrap gap-1.5" aria-hidden="true">
              <kbd v-for="(k, n) in KEYS" :key="k" :class="`ov-kbd transition-all ${n === active ? 'is-active' : ''}`">{{ k }}</kbd>
            </div>
          </div>
        </Card>

        <Card icon="filter" title="Sort and filter anything" to="/features/filtering" :delay="0" class-name="lg:col-span-2">
          Multi-column sort, text, number, date and set filters, floating filters and quick search.
          <template #demo>
            <LazyMount :height="240" label="filterable grid"><MiniDemos demo="filter" /></LazyMount>
          </template>
        </Card>

        <Card icon="group" title="Group and total" to="/advanced/row-grouping" :delay="1" class-name="lg:col-span-2">
          Group rows by any column, on the client or the server, with sums, averages and counts.
          <template #demo>
            <LazyMount :height="240" label="grouped grid"><MiniDemos demo="grouping" /></LazyMount>
          </template>
        </Card>

        <Card icon="copy" title="Copy like a spreadsheet" to="/features/cell-range" :delay="2" class-name="lg:col-span-2">
          Drag across cells and press <kbd class="font-mono text-xs">Ctrl C</kbd>. Export CSV or Excel from the toolbar.
          <template #demo>
            <LazyMount :height="240" label="cell range grid"><MiniDemos demo="range" /></LazyMount>
          </template>
        </Card>

        <Card icon="palette" title="Make it yours" to="/theming" :delay="0" class-name="lg:col-span-3">
          Design tokens, dark mode, three densities and presets for Material, Ant Design, Bootstrap, Chakra and shadcn/ui.
          <template #demo>
            <LazyMount :height="250" label="themed grid"><MiniDemos demo="theme" /></LazyMount>
          </template>
        </Card>

        <Card icon="ts" title="Typed end to end" to="/api/props" :delay="1" class-name="lg:col-span-3">
          Columns, rows, callbacks and the ref API all carry your row type, from the first column to the last selected row.
          <template #demo>
            <CodeBlock :code="TS_SNIPPET" lang="ts" />
          </template>
        </Card>
      </div>
    </div>
  </section>
</template>
