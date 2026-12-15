<script setup lang="ts">
import { shallowRef } from 'vue';
import { DataGrid, type CellEditParams, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';

interface Line {
  id: string;
  item: string;
  qty: number;
  price: number;
}

const columns: GridColumnDef<Line>[] = [
  { accessorKey: 'item', header: 'Item', size: 220, meta: { editable: true } },
  {
    accessorKey: 'qty',
    header: 'Qty',
    meta: { dataType: 'number', editable: true, validate: (v) => (v === null || (typeof v === 'number' && v >= 0) ? null : 'No negative quantities') },
  },
  { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true } },
  {
    id: 'total',
    header: 'Total',
    accessorFn: (r) => (r.qty ?? 0) * (r.price ?? 0),
    meta: { dataType: 'number', valueFormatter: (v) => Number(v).toFixed(2) },
  },
];

const initial: Line[] = Array.from({ length: 12 }, (_, i) => ({
  id: `l${i + 1}`,
  item: ['Keyboard', 'Mouse', 'Monitor', 'Cable', 'Dock', 'Webcam'][i % 6] as string,
  qty: (i % 4) + 1,
  price: [49, 19, 189, 9, 129, 69][i % 6] as number,
}));

// Copy a block of cells from Excel or Google Sheets, click a cell and press Ctrl/Cmd+V.
// Select a range and press Delete (or Backspace) to clear it. Ctrl/Cmd+Z undoes a whole
// paste or clear in one step. Each paste or clear reaches onCellsEdit as one batch.
const rows = shallowRef(initial);

const onCellsEdit = (edits: CellEditParams<Line>[]) => {
  rows.value = rows.value.map((r) => {
    const mine = edits.filter((e) => e.rowId === r.id);
    return mine.length ? mine.reduce((acc, e) => ({ ...acc, [e.columnId]: e.newValue }), r) : r;
  });
};
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="columns" :data="rows" :get-row-id="(r) => r.id" :height="420" cell-selection :on-cells-edit="onCellsEdit" />
</template>
