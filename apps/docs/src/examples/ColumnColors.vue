<script setup lang="ts">
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { currency, people, type Person } from './mockApi';

const data = people(200);
const usd = currency();
const salaries = data.map((p) => p.salary);
const min = Math.min(...salaries);
const max = Math.max(...salaries);

// Tints mixed into the theme's own colours, so they work in light and dark mode.
const tint = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
const header = (color: string) => `color-mix(in srgb, ${color} 32%, var(--dg-header-bg))`;

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', meta: { headerBgColor: header('#6366f1'), cellBgColor: tint('#6366f1', 8) } },
  { accessorKey: 'lastName', header: 'Last name', meta: { headerBgColor: header('#6366f1'), cellBgColor: tint('#6366f1', 8) } },
  { accessorKey: 'department', header: 'Department' },
  {
    accessorKey: 'salary',
    header: 'Salary',
    meta: {
      dataType: 'number',
      aggregation: 'sum',
      valueFormatter: (v) => usd.format(Number(v)),
      headerBgColor: header('#16a34a'),
      // A colour scale: the higher the salary, the stronger the green.
      cellBgColor: (v) => tint('#16a34a', Math.round(((Number(v) - min) / (max - min)) * 40)),
    },
  },
  {
    accessorKey: 'rating',
    header: 'Rating',
    size: 100,
    meta: {
      dataType: 'number',
      headerBgColor: header('#dc2626'),
      // Only low ratings stand out; null leaves the rest uncoloured.
      cellBgColor: (v) => (Number(v) < 2 ? tint('#dc2626', 25) : null),
    },
  },
  { accessorKey: 'status', header: 'Status', size: 120 },
];
</script>

<template>
  <DataGrid :columns="columns" :data="data" :get-row-id="(r) => r.id" :height="400" show-footer-totals />
</template>
