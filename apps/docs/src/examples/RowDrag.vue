<script setup lang="ts">
import { shallowRef } from 'vue';
import { DataGrid, type GridColumnDef, type RowDropEvent } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';

interface Item {
  id: string;
  title: string;
  owner: string;
  estimate: number;
}

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'title', header: 'Backlog item', size: 260 },
  { accessorKey: 'owner', header: 'Owner' },
  { accessorKey: 'estimate', header: 'Points', meta: { dataType: 'number' } },
];

const titles = ['Checkout redesign', 'Fix flaky login test', 'Dark mode', 'Export to PDF', 'Faster search', 'Onboarding tour', 'Audit log', 'Bulk edit', 'Saved filters', 'Mobile layout', 'Webhooks', 'SSO', 'Usage dashboard', 'Rate limits', 'Billing emails', 'Accessibility pass', 'Keyboard shortcuts', 'Offline mode', 'API docs', 'Team roles'];
const initial: Item[] = titles.map((title, i) => ({ id: `i${i + 1}`, title, owner: ['Ana', 'Ben', 'Chi', 'Dev'][i % 4] as string, estimate: [1, 2, 3, 5, 8][i % 5] as number }));

// The grid tells you where the row was dropped; you move it in your data.
function moveRow<T extends { id: string }>(list: T[], { rowId, targetRowId, position }: RowDropEvent<T>): T[] {
  const row = list.find((r) => r.id === rowId);
  if (!row) return list;
  const rest = list.filter((r) => r.id !== rowId);
  const at = rest.findIndex((r) => r.id === targetRowId);
  rest.splice(position === 'before' ? at : at + 1, 0, row);
  return rest;
}

const items = shallowRef(initial);
</script>

<!-- Drag the grip on the left, or focus a cell, press Shift+Tab to reach its grip, then Space and the arrow keys. -->
<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="columns" :data="items" :get-row-id="(r) => r.id" :height="420" row-drag @row-drop="(e) => (items = moveRow(items, e))" />
</template>
