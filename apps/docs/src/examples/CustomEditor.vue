<script setup lang="ts">
import { defineComponent, h, shallowRef } from 'vue';
import { DataGrid, type CellEditorProps, type CellEditParams, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { people, type Person } from './mockApi';

/** A 0–5 rating slider. Enter saves, Escape cancels, Tab saves and moves on. */
const RatingEditor = defineComponent(
  (p: CellEditorProps) => () => {
    const rating = typeof p.value === 'number' ? p.value : 0;
    return h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', width: '100%', padding: '0 6px' } }, [
      h('input', {
        type: 'range',
        min: 0,
        max: 5,
        step: 0.5,
        value: rating,
        'aria-label': p.ariaLabel,
        style: { flex: 1 },
        onInput: (e: Event) => p.onChange(Number((e.target as HTMLInputElement).value)),
        onKeydown: (e: KeyboardEvent) => {
          if (e.key === 'Enter') p.onCommit('down');
          else if (e.key === 'Escape') p.onCancel();
          else if (e.key === 'Tab') {
            e.preventDefault();
            p.onCommit(e.shiftKey ? 'previous' : 'next');
          }
        },
      }),
      h('output', { style: { width: '28px', textAlign: 'right' } }, rating.toFixed(1)),
    ]);
  },
  { props: ['value', 'row', 'columnId', 'onChange', 'onCommit', 'onCancel', 'error', 'options', 'ariaLabel', 'initialText'] },
);

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  {
    accessorKey: 'rating',
    header: 'Rating',
    size: 200,
    meta: {
      dataType: 'number',
      editable: true,
      editor: RatingEditor,
      valueFormatter: (v) => `${'★'.repeat(Math.round(Number(v)))}${'☆'.repeat(5 - Math.round(Number(v)))} ${Number(v).toFixed(1)}`,
    },
  },
  { accessorKey: 'title', header: 'Title' },
];

// meta.editor accepts your own component. It gets the draft value and onChange/onCommit/onCancel.
const rows = shallowRef(people(50));
const onCellEdit = ({ rowId, columnId, newValue }: CellEditParams<Person>) => {
  rows.value = rows.value.map((r) => (r.id === rowId ? { ...r, [columnId]: newValue } : r));
};
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="columns" :data="rows" :get-row-id="(r) => r.id" :height="380" :on-cell-edit="onCellEdit" />
</template>
