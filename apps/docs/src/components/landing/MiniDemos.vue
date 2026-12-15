<script lang="ts">
import { gridThemeFor, type DocsThemeName } from '../../brand/gridTheme';
import { themes, type GridColumnDef, type ThemeName } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from '../../examples/toolbar';
import { currency, people, type Person } from '../../examples/mockApi';

/* ---------------- 100,000 rows, virtualized ---------------- */

interface Order {
  id: number;
  customer: string;
  city: string;
  amount: number;
}
const CUSTOMERS = ['Arc Labs', 'Bolt & Co', 'Cedar Inc', 'Delta Works', 'Ember AG', 'Fjord Ltd', 'Grove Studio', 'Helix Corp'];
const CITIES = ['Lisbon', 'Osaka', 'Austin', 'Nairobi', 'Lyon', 'Seoul', 'Lima', 'Oslo'];
const ROWS = 100_000;
function makeOrders(): Order[] {
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: ROWS }, (_, i) => ({
    id: i + 1,
    customer: CUSTOMERS[Math.floor(r() * CUSTOMERS.length)]!,
    city: CITIES[Math.floor(r() * CITIES.length)]!,
    amount: Math.round(r() * 1_000_000) / 100,
  }));
}
const usd = currency();
const orderColumns: GridColumnDef<Order>[] = [
  { accessorKey: 'id', header: 'Order', size: 110, meta: { dataType: 'number' } },
  { accessorKey: 'customer', header: 'Customer', size: 240 },
  { accessorKey: 'city', header: 'City', size: 200 },
  { accessorKey: 'amount', header: 'Amount', size: 200, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
];
const whole = new Intl.NumberFormat('en-US');

/* ---------------- Sorting & filtering ---------------- */

const team = people(300);
const filterColumns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'Name', size: 110 },
  { accessorKey: 'department', header: 'Department', size: 130, meta: { filterType: 'set' } },
  { accessorKey: 'age', header: 'Age', size: 80, meta: { dataType: 'number', filterType: 'number' } },
];
const sortedInit = { sorting: [{ id: 'age', desc: true }], density: 'compact' as const };

/* ---------------- Theming ---------------- */


const THEME_CHOICES: DocsThemeName[] = ['gridwise', ...(Object.keys(themes) as ThemeName[])];
const themeLabel = (t: DocsThemeName) =>
  t === 'gridwise' ? 'GridWise' : t === 'antd' ? 'Ant Design' : t === 'shadcn' ? 'shadcn/ui' : t === 'elementPlus' ? 'Element Plus' : t[0]!.toUpperCase() + t.slice(1);
const themeColumns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'Name', size: 150 },
  { accessorKey: 'title', header: 'Title', size: 190 },
  { accessorKey: 'city', header: 'City', size: 170 },
];

/* ---------------- Grouping & aggregation ---------------- */

const groupColumns: GridColumnDef<Person>[] = [
  { accessorKey: 'department', header: 'Department', size: 210 },
  { accessorKey: 'salary', header: 'Salary (sum)', size: 140, meta: { dataType: 'number', aggregation: 'sum', valueFormatter: (v) => usd.format(Number(v)) } },
];
const groupedInit = { grouping: ['department'], density: 'compact' as const };

/* ---------------- Cell ranges & export ---------------- */

const rangeColumns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'Name', size: 110 },
  { accessorKey: 'city', header: 'City', size: 100 },
  { accessorKey: 'salary', header: 'Salary', size: 120, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
];

const compact = { density: 'compact' as const };

export type MiniDemoName = 'virtual' | 'filter' | 'theme' | 'grouping' | 'range';
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { DataGrid } from '@gridwise/vue';
import ExampleFrame from '../ExampleFrame.vue';
import { useDocsSettings } from '../docsSettings';

/**
 * React's MiniDemos.tsx exports five components; an SFC is one component, so `demo`
 * picks which one this instance renders (VirtualDemo, FilterDemo, ThemeDemo, GroupingDemo, RangeDemo).
 */
const { demo } = defineProps<{ demo: MiniDemoName }>();

/* VirtualDemo */
const orders = demo === 'virtual' ? makeOrders() : [];
const box = ref<HTMLDivElement | null>(null);
const inDom = ref(0);
let cleanup: (() => void) | undefined;
// Count the row elements actually in the DOM: that's what virtualization keeps small.
onMounted(() => {
  const el = box.value;
  if (!el) return;
  let raf = 0;
  const count = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => (inDom.value = el.querySelectorAll('[role="row"][aria-rowindex]').length));
  };
  count();
  el.addEventListener('scroll', count, true);
  const mo = new MutationObserver(count);
  mo.observe(el, { childList: true, subtree: true });
  cleanup = () => {
    el.removeEventListener('scroll', count, true);
    mo.disconnect();
    cancelAnimationFrame(raf);
  };
});
onBeforeUnmount(() => cleanup?.());

/* ThemeDemo */
const { colorMode } = useDocsSettings();
const theme = ref<DocsThemeName>('gridwise');
</script>

<template>
  <div v-if="demo === 'virtual'" ref="box">
    <ExampleFrame>
      <DataGrid :columns="orderColumns" :data="orders" :get-row-id="(r) => String(r.id)" :height="390" :show-toolbar="false" aria-label="100,000 orders" />
    </ExampleFrame>
    <p class="mt-3 flex flex-wrap items-baseline gap-x-2 text-sm text-fg-muted" aria-live="off">
      <span class="font-display text-lg font-extrabold text-heading tabular-nums">{{ whole.format(inDom) }}</span>
      rows in the DOM out of
      <span class="font-semibold text-heading tabular-nums">{{ whole.format(ROWS) }}</span>. Scroll the grid and watch it stay small.
    </p>
  </div>

  <ExampleFrame v-else-if="demo === 'filter'">
    <DataGrid
      :columns="filterColumns"
      :data="team"
      :get-row-id="(r) => r.id"
      :height="240"
      floating-filters
      :show-toolbar="false"
      :initial-config="sortedInit"
      aria-label="Sortable, filterable team"
    />
  </ExampleFrame>

  <div v-else-if="demo === 'theme'">
    <div class="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Grid theme">
      <button v-for="t in THEME_CHOICES" :key="t" type="button" class="ov-chip" :aria-pressed="theme === t" @click="theme = t">
        {{ themeLabel(t) }}
      </button>
    </div>
    <DataGrid
      :columns="themeColumns"
      :data="team"
      :get-row-id="(r) => r.id"
      :theme="gridThemeFor(theme)"
      :color-mode="colorMode"
      :height="200"
      :show-toolbar="false"
      selection-mode="multiple"
      checkbox-selection
      :aria-label="`Grid with the ${themeLabel(theme)} theme`"
    />
  </div>

  <ExampleFrame v-else-if="demo === 'grouping'">
    <DataGrid
      :columns="groupColumns"
      :data="team"
      :get-row-id="(r) => r.id"
      :height="240"
      :show-toolbar="false"
      :initial-config="groupedInit"
      aria-label="Team grouped by department"
    />
  </ExampleFrame>

  <ExampleFrame v-else>
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
      :columns="rangeColumns"
      :data="team"
      :get-row-id="(r) => r.id"
      :height="240"
      cell-selection
      :initial-config="compact"
      aria-label="Select cells and copy them"
    />
  </ExampleFrame>
</template>
