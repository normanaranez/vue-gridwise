<script setup lang="ts">
import { defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef, watch, type PropType } from 'vue';
import { DataGrid, type GridColumnDef, type ThemeOverrides } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from '../../examples/toolbar';
import { gridwiseTheme } from '../../brand/gridTheme';
import { useDocsSettings } from '../docsSettings';
import { CELLS_PER_CHANGE, createQuotes, tick, type Quote } from './market';

const ROW_OPTIONS = [1_000, 10_000, 100_000] as const;
/** Row changes per second. Each changed row updates 6 cells. */
const SPEED_OPTIONS = [200, 1_000, 2_000, 5_000, 10_000] as const;
const TICK_MS = 100;
const FLASH_MS = 700;

const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat('en-US');

/** A number that flashes mint (up) or blue (down) for a moment when its row ticks. */
const Flash = defineComponent({
  name: 'Flash',
  props: { quote: { type: Object as PropType<Quote>, required: true } },
  setup(props, { slots }) {
    const el = ref<HTMLSpanElement | null>(null);
    // Not immediate: no flash on first mount, so rows scrolling into view stay calm.
    watch(
      () => [props.quote.at, props.quote.dir] as const,
      ([, dir]) => {
        if (dir === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const tone = dir > 0 ? 'up' : 'down';
        el.value?.animate([{ backgroundColor: `var(--ov-${tone}-wash)`, color: `var(--ov-${tone})` }, {}], {
          duration: FLASH_MS,
          easing: 'ease-out',
        });
      },
      { flush: 'post' },
    );
    return () => h('span', { ref: el, class: 'ov-flash' }, slots.default?.());
  },
});

function sparkline(values: number[], up: boolean) {
  if (values.length < 2) return null;
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;
  const w = 96;
  const ht = 22;
  const points = values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(ht - 2 - ((v - min) / span) * (ht - 4)).toFixed(1)}`).join(' ');
  return h('svg', { width: w, height: ht, viewBox: `0 0 ${w} ${ht}`, 'aria-hidden': 'true', class: up ? 'ov-up' : 'ov-down' }, [
    h('polyline', { points, fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
  ]);
}

const flash = (q: Quote, text: string) => h(Flash, { quote: q }, () => text);

const columns: GridColumnDef<Quote>[] = [
  {
    accessorKey: 'symbol',
    header: 'Symbol',
    size: 96,
    cell: ({ getValue }) => h('span', { class: 'font-semibold' }, getValue() as string),
  },
  { accessorKey: 'name', header: 'Company', size: 150 },
  { accessorKey: 'sector', header: 'Sector', size: 110, meta: { filterType: 'set' } },
  {
    accessorKey: 'price',
    header: 'Price',
    size: 104,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => flash(row.original, money.format(row.original.price)),
  },
  {
    accessorKey: 'change',
    header: 'Change',
    size: 100,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => {
      const c = row.original.change;
      return h('span', { class: c >= 0 ? 'ov-up' : 'ov-down' }, [
        h('span', { 'aria-hidden': 'true' }, c >= 0 ? '▲ ' : '▼ '),
        money.format(Math.abs(c)),
        h('span', { class: 'sr-only' }, c >= 0 ? ' up' : ' down'),
      ]);
    },
  },
  {
    accessorKey: 'changePct',
    header: 'Change %',
    size: 104,
    meta: { dataType: 'number', filterType: 'number', valueFormatter: (v) => pct.format(v as number) },
    cell: ({ row }) => {
      const c = row.original.changePct;
      return h('span', { class: `ov-pill ${c >= 0 ? 'ov-pill-up' : 'ov-pill-down'}` }, pct.format(c));
    },
  },
  {
    id: 'trend',
    header: 'Trend',
    size: 110,
    accessorFn: (q) => q.history,
    meta: { sortable: false, filterable: false, exportable: false, align: 'center' },
    cell: ({ row }) => sparkline(row.original.history, row.original.change >= 0),
  },
  {
    accessorKey: 'bid',
    header: 'Bid',
    size: 88,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => flash(row.original, money.format(row.original.bid)),
  },
  {
    accessorKey: 'ask',
    header: 'Ask',
    size: 88,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => flash(row.original, money.format(row.original.ask)),
  },
  {
    accessorKey: 'volume',
    header: 'Volume',
    size: 92,
    meta: { dataType: 'number', filterType: 'number', valueFormatter: (v) => compact.format(v as number) },
  },
];

/** The brand grid theme with a softer radius for the hero frame. */
const marketTheme: ThemeOverrides = {
  ...gridwiseTheme,
  name: 'overview-market',
  light: { ...gridwiseTheme.light, radius: '14px' },
  dark: { ...gridwiseTheme.dark, radius: '14px' },
};

interface Stats {
  cellsPerSec: number;
  fps: number;
  renderMs: number;
}

const { colorMode } = useDocsSettings();
const rowCount = ref<(typeof ROW_OPTIONS)[number]>(10_000);
const speed = ref<(typeof SPEED_OPTIONS)[number]>(2_000);
const paused = ref(false);
const visible = ref(true);
// Up to 100k rows replaced every tick: keep them out of deep reactivity.
const quotes = shallowRef<Quote[]>(createQuotes(10_000));
const stats = ref<Stats>({ cellsPerSec: 0, fps: 0, renderMs: 0 });
const rootRef = ref<HTMLElement | null>(null);
const initialConfig = { columnPinning: { left: ['symbol'], right: [] } };

// Measurements, kept out of reactive state so measuring doesn't cause extra renders.
let tickStart = 0;
let renderTimes: number[] = [];
let cellsThisSecond = 0;

const running = () => !paused.value && visible.value;

function setRows(n: (typeof ROW_OPTIONS)[number]) {
  rowCount.value = n;
  quotes.value = createQuotes(n);
}

function onSpeed(e: Event) {
  speed.value = Number((e.target as HTMLSelectElement).value) as (typeof SPEED_OPTIONS)[number];
}

let io: IntersectionObserver | undefined;
let interval: number | undefined;
let raf = 0;

function stopTicker() {
  if (interval !== undefined) window.clearInterval(interval);
  interval = undefined;
}

function startTicker() {
  stopTicker();
  if (!running()) return;
  const changes = Math.max(1, Math.round((speed.value * TICK_MS) / 1000));
  interval = window.setInterval(() => {
    if (document.hidden) return;
    const now = performance.now();
    tickStart = now;
    cellsThisSecond += changes * CELLS_PER_CHANGE;
    quotes.value = tick(quotes.value, changes, now);
  }, TICK_MS);
}

// Runs after the grid has patched the new rows: that's the render cost of one tick.
watch(
  quotes,
  () => {
    if (!tickStart) return;
    renderTimes.push(performance.now() - tickStart);
    tickStart = 0;
  },
  { flush: 'post' },
);

onMounted(() => {
  // Don't burn CPU while the demo is scrolled away or the tab is hidden.
  const el = rootRef.value;
  if (el && typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(([entry]) => {
      visible.value = !!entry?.isIntersecting;
    });
    io.observe(el);
  }

  startTicker();
  watch([paused, visible, speed], startTicker);

  // Frames per second, measured with requestAnimationFrame; stats refresh once a second.
  let frames = 0;
  let last = performance.now();
  raf = requestAnimationFrame(function loop(now) {
    frames++;
    if (now - last >= 1000) {
      const renderMs = renderTimes.length ? renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length : 0;
      const secs = (now - last) / 1000;
      stats.value = { cellsPerSec: Math.round(cellsThisSecond / secs), fps: Math.round(frames / secs), renderMs };
      frames = 0;
      last = now;
      renderTimes = [];
      cellsThisSecond = 0;
    }
    raf = requestAnimationFrame(loop);
  });
});

onBeforeUnmount(() => {
  io?.disconnect();
  stopTicker();
  cancelAnimationFrame(raf);
});
</script>

<template>
  <section ref="rootRef" aria-label="Live demo" class="ov-live">
    <div class="ov-live-bar">
      <div class="ov-controls">
        <fieldset class="ov-segmented">
          <legend class="ov-control-label">Rows</legend>
          <label v-for="n in ROW_OPTIONS" :key="n">
            <input type="radio" name="ov-rows" :value="n" :checked="rowCount === n" @change="setRows(n)" />
            <span>{{ compact.format(n) }}</span>
          </label>
        </fieldset>
        <label class="ov-select">
          <span class="ov-control-label">Row updates</span>
          <select :value="speed" @change="onSpeed">
            <option v-for="s in SPEED_OPTIONS" :key="s" :value="s">{{ whole.format(s) }} / sec</option>
          </select>
        </label>
        <button type="button" class="ov-button" :aria-pressed="paused" @click="paused = !paused">
          {{ paused ? 'Resume' : 'Pause' }}
        </button>
      </div>
      <dl class="ov-stats" aria-live="off">
        <div>
          <dt>Cell updates / sec</dt>
          <dd>{{ running() ? whole.format(stats.cellsPerSec) : '0' }}</dd>
        </div>
        <div>
          <dt>Frames / sec</dt>
          <dd>{{ stats.fps }}</dd>
        </div>
        <div>
          <dt>Render per update</dt>
          <dd>{{ running() && stats.renderMs ? `${stats.renderMs.toFixed(1)} ms` : '–' }}</dd>
        </div>
      </dl>
    </div>
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
      :columns="columns"
      :data="quotes"
      :get-row-id="(q) => q.id"
      :theme="marketTheme"
      :color-mode="colorMode"
      :initial-config="initialConfig"
      :class-names="{ root: 'ov-live-grid tabular-nums' }"
      :height="520"
      aria-label="Live market prices (mock data)"
    />
    <p class="ov-footnote">
      Mock prices, generated in your browser. Sort, filter, resize or scroll while it runs: the numbers above are measured live on your
      machine.
    </p>
  </section>
</template>
