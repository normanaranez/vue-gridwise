<script setup lang="ts">
import { DataGrid, type ContextMenuParams } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(200);

// Right-click a cell (or press Shift+F10 on it). The menu is extended with one item of our own.
const items = ({ kind, row, defaultItems }: ContextMenuParams<Person>) =>
  kind === 'cell' && row
    ? [...defaultItems, { id: 'email', label: `Email ${row.original.firstName}`, separatorBefore: true, onSelect: () => window.open(`mailto:${row.original.email}`) }]
    : defaultItems;
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="personColumns" :data="data" :get-row-id="(r) => r.id" :height="420" cell-context-menu :get-context-menu-items="items" />
</template>
