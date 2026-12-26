<script setup lang="ts">
import { shallowRef } from 'vue';
import { DataGrid, type CellEditParams, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';

interface Task {
  id: string;
  task: string;
  owner: string;
  status: string;
  hours: number;
}

const columns: GridColumnDef<Task>[] = [
  { accessorKey: 'task', header: 'Task', size: 220, meta: { editable: true } },
  { accessorKey: 'owner', header: 'Owner', meta: { editable: true } },
  { accessorKey: 'status', header: 'Status', meta: { editable: true, editor: 'select', editorOptions: ['To do', 'Doing', 'Done'].map((s) => ({ label: s, value: s })) } },
  { accessorKey: 'hours', header: 'Hours', meta: { dataType: 'number', editable: true } },
];

const initial: Task[] = Array.from({ length: 14 }, (_, i) => ({
  id: `t${i + 1}`,
  task: ['Design review', 'Write tests', 'Fix login bug', 'Update docs', 'Release notes', 'Plan sprint', 'Triage issues'][i % 7] as string,
  owner: i < 2 ? 'Ana' : '',
  status: i === 0 ? 'Doing' : 'To do',
  hours: i < 2 ? (i ? 3 : 2) : 0,
}));

// Select a cell (or a block), then drag the small square at its corner down or across to copy it.
// 'series' makes numbers and dates go on: select the hours 2 and 3 and drag to get 4, 5, 6.
// Ctrl/Cmd+D fills the selection down from its first row. Ctrl/Cmd+Z undoes a whole fill.
const rows = shallowRef(initial);
const onCellsEdit = (edits: CellEditParams<Task>[]) => {
  rows.value = rows.value.map((r) => {
    const mine = edits.filter((e) => e.rowId === r.id);
    return mine.length ? mine.reduce((acc, e) => ({ ...acc, [e.columnId]: e.newValue }), r) : r;
  });
};
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="columns" :data="rows" :get-row-id="(r) => r.id" :height="420" fill-handle="series" :on-cells-edit="onCellsEdit" />
</template>
