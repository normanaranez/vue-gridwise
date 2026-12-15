<script lang="ts">
import type { GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from '../../examples/toolbar';

interface Tick {
  id: number;
  symbol: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const SIZES = [10_000, 100_000, 1_000_000] as const;
type Size = (typeof SIZES)[number];
const SYMBOLS = ['ARC', 'BLT', 'CDR', 'DLT', 'EMB', 'FJD', 'GRV', 'HLX', 'IRS', 'JNO'];

function generate(n: number): Tick[] {
  let seed = 42;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  // oxlint-disable-next-line unicorn/no-new-array -- preallocates up to a million rows, as React does
  const out = new Array<Tick>(n);
  for (let i = 0; i < n; i++) {
    const open = 20 + r() * 480;
    const close = open * (0.95 + r() * 0.1);
    out[i] = {
      id: i + 1,
      symbol: SYMBOLS[i % SYMBOLS.length]!,
      open,
      high: Math.max(open, close) * (1 + r() * 0.02),
      low: Math.min(open, close) * (1 - r() * 0.02),
      close,
      volume: Math.round(r() * 5_000_000),
    };
  }
  return out;
}

const price = (v: unknown) => (v as number).toFixed(2);
const columns: GridColumnDef<Tick>[] = [
  { accessorKey: 'id', header: '#', size: 100, meta: { dataType: 'number' } },
  { accessorKey: 'symbol', header: 'Symbol', size: 100 },
  { accessorKey: 'open', header: 'Open', size: 100, meta: { dataType: 'number', valueFormatter: price } },
  { accessorKey: 'high', header: 'High', size: 100, meta: { dataType: 'number', valueFormatter: price } },
  { accessorKey: 'low', header: 'Low', size: 100, meta: { dataType: 'number', valueFormatter: price } },
  { accessorKey: 'close', header: 'Close', size: 100, meta: { dataType: 'number', valueFormatter: price } },
  { accessorKey: 'volume', header: 'Volume', size: 120, meta: { dataType: 'number' } },
];

const whole = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact' });

interface Result {
  size: Size;
  generateMs: number;
  renderMs: number;
  fps?: number;
  worstMs?: number;
}

const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue';
import { DataGrid, type DataGridRef } from '@gridwise/vue';
import ExampleFrame from '../ExampleFrame.vue';
import Reveal from './Reveal.vue';

const grid = ref<DataGridRef<Tick> | null>(null);
// Up to a million rows: never make them deeply reactive.
const data = shallowRef<Tick[] | null>(null);
const busy = ref<string | null>(null);
const result = ref<Result | null>(null);

// The async runs await animation frames; stop them touching state after unmount.
let unmounted = false;
onBeforeUnmount(() => {
  unmounted = true;
});

const load = async (size: Size) => {
  busy.value = `Generating ${whole.format(size)} rows…`;
  result.value = null;
  await nextFrame();
  await nextFrame();
  if (unmounted) return;
  const t0 = performance.now();
  const rows = generate(size);
  const generateMs = performance.now() - t0;
  const t1 = performance.now();
  data.value = rows;
  // Two frames after the state change: Vue has patched the DOM and the browser has painted.
  await nextFrame();
  await nextFrame();
  if (unmounted) return;
  result.value = { size, generateMs, renderMs: performance.now() - t1 };
  busy.value = null;
};

const scrollTest = async () => {
  const rows = data.value;
  if (!rows) return;
  busy.value = 'Scrolling for 2 seconds…';
  const frames: number[] = [];
  const start = await nextFrame();
  let last = start;
  let row = 0;
  const step = Math.max(50, Math.round(rows.length / 120));
  for (;;) {
    if (unmounted) return;
    row = (row + step) % rows.length;
    grid.value?.scrollToRow(row);
    const now = await nextFrame();
    frames.push(now - last);
    last = now;
    if (now - start >= 2000) break;
  }
  const r = result.value;
  if (r) result.value = { ...r, fps: Math.round((frames.length / (last - start)) * 1000), worstMs: Math.round(Math.max(...frames)) };
  busy.value = null;
};

const stats = computed(() => {
  const r = result.value;
  return [
    ['Rows', r ? whole.format(r.size) : '–'],
    ['First render', r ? `${Math.round(r.renderMs)} ms` : '–'],
    ['Scroll FPS', r?.fps ? String(r.fps) : '–'],
    ['Slowest frame', r?.worstMs ? `${r.worstMs} ms` : '–'],
  ] as const;
});
</script>

<template>
  <section class="ov-section" aria-labelledby="perf">
    <div class="ov-container grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Reveal>
        <p class="ov-eyebrow">Performance</p>
        <h2 id="perf" class="ov-h2 mt-3">Load a million rows. <span class="gw-gradient-text">Then scroll.</span></h2>
        <p class="ov-lead mt-4">
          Pick a size, then run the scroll test. Everything happens in your browser and is timed on your machine, so compare runs rather than
          absolute numbers.
        </p>
        <div class="mt-7 flex flex-wrap gap-2" role="group" aria-label="Rows to load">
          <button
            v-for="s in SIZES"
            :key="s"
            type="button"
            :disabled="!!busy"
            :aria-pressed="result?.size === s"
            class="ov-btn ov-btn-secondary h-11 aria-pressed:border-gw-blue-500 aria-pressed:text-link disabled:opacity-60"
            @click="void load(s)"
          >
            Load {{ compact.format(s) }} rows
          </button>
          <button type="button" :disabled="!data || !!busy" class="ov-btn gw-btn-primary h-11 disabled:opacity-50" @click="void scrollTest()">
            Run scroll test
          </button>
        </div>
        <dl class="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4" aria-live="polite">
          <div v-for="[k, v] in stats" :key="k" class="gw-card px-4 py-3">
            <dt class="text-xs text-fg-muted">{{ k }}</dt>
            <dd
              :class="`font-display text-2xl font-extrabold tabular-nums ${k === 'Scroll FPS' && result?.fps ? 'text-gw-blue-700 dark:text-gw-mint-400' : 'text-heading'}`"
            >
              {{ v }}
            </dd>
          </div>
        </dl>
        <p v-if="result" class="mt-3 text-xs text-fg-muted">Generating the data took {{ Math.round(result.generateMs) }} ms (not part of the grid).</p>
      </Reveal>
      <Reveal :delay="1" class="relative">
        <ExampleFrame v-if="data">
          <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" ref="grid" :columns="columns" :data="data" :get-row-id="(r) => String(r.id)" :height="460" aria-label="Performance test grid" />
        </ExampleFrame>
        <div v-else class="gw-card flex h-[460px] flex-col items-center justify-center gap-2 p-6 text-center">
          <p class="font-display text-lg font-bold text-heading">No rows yet</p>
          <p class="text-sm text-fg-muted">Choose how many rows to load.</p>
        </div>
        <div v-if="busy" role="status" class="gw-glass absolute inset-0 flex items-center justify-center rounded-2xl text-sm font-semibold text-heading">
          {{ busy }}
        </div>
      </Reveal>
    </div>
  </section>
</template>
