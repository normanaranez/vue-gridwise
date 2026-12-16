<script setup lang="ts">
import { shallowRef } from 'vue';
import { DataGrid, localStorageAdapter, type CellEditParams, type ContextMenuParams, type GridColumnDef } from '@gridwise/vue';
import { currency, people, savePerson, type Person } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const usd = currency();
const storage = localStorageAdapter('docs');
const DEPARTMENTS = ['Design', 'Engineering', 'Finance', 'Legal', 'Marketing', 'Operations', 'Sales', 'Support'];
const money = (v: unknown) => (v === null || v === undefined || v === '' ? '' : usd.format(Number(v)));

// Grouped headers; editable cells with validation; aggregations for group rows and the footer.
const columns: GridColumnDef<Person>[] = [
  {
    accessorKey: 'department',
    header: 'Department',
    size: 240,
    meta: { filterType: 'set', editable: true, editor: 'select', editorOptions: DEPARTMENTS.map((d) => ({ label: d, value: d })) },
  },
  {
    id: 'name',
    header: 'Name',
    columns: [
      {
        accessorKey: 'firstName',
        header: 'First name',
        meta: { editable: true, validate: (v) => (String(v ?? '').trim() ? null : 'First name is required') },
      },
      { accessorKey: 'lastName', header: 'Last name', meta: { editable: true } },
    ],
  },
  {
    id: 'work',
    header: 'Work',
    columns: [
      { accessorKey: 'title', header: 'Title', meta: { editable: true } },
      {
        accessorKey: 'salary',
        header: 'Salary',
        size: 140,
        meta: { dataType: 'number', editable: true, aggregation: 'sum', valueFormatter: money, exportValue: (v) => Number(v) },
      },
      {
        accessorKey: 'age',
        header: 'Age',
        size: 100,
        meta: {
          dataType: 'number',
          editable: true,
          aggregation: 'avg',
          valueFormatter: (v) => (typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(1) : String(v ?? '')),
          validate: (v) => (typeof v === 'number' && v >= 18 && v <= 99 ? null : 'Age must be 18–99'),
        },
      },
    ],
  },
  {
    id: 'location',
    header: 'Location',
    columns: [
      { accessorKey: 'city', header: 'City', meta: { editable: true } },
      { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
    ],
  },
  { accessorKey: 'email', header: 'Email', size: 260, meta: { editable: true } },
  { accessorKey: 'status', header: 'Status', size: 120, meta: { filterType: 'set' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date', editable: true } },
];

const initial = people(1000);
const you: Person = { ...initial[42]!, id: 'you', firstName: 'You', lastName: '(signed in)' };

// The cell menu, extended with one item of our own.
const menuItems = ({ kind, row, defaultItems }: ContextMenuParams<Person>) =>
  kind === 'cell' && row && !row.getIsGrouped()
    ? [...defaultItems, { id: 'email', label: `Email ${row.original.firstName}`, separatorBefore: true, onSelect: () => window.open(`mailto:${row.original.email}`) }]
    : defaultItems;

// Every feature at once, on 1,000 rows: grouped headers, row grouping with the group panel,
// group and footer totals, a pinned row, editing with an async save, the fill handle, cell
// ranges, checkbox selection, floating and set filters, the cell menu, column pinning, the
// toolbar, the sidebar and saved views (kept in localStorage). Drag a header into the bar
// above to group by it, or drag the chips to reorder the groups.
const rows = shallowRef(initial);
// The newest edit per cell, so a slow older save never overwrites a newer value.
const latest = new Map<string, number>();

const apply = (edits: CellEditParams<Person>[]) => {
  const byRow = new Map<string, CellEditParams<Person>[]>();
  for (const e of edits) byRow.set(e.rowId, [...(byRow.get(e.rowId) ?? []), e]);
  rows.value = rows.value.map((r) => byRow.get(r.id)?.reduce((acc, e) => ({ ...acc, [e.columnId]: e.newValue }), r) ?? r);
};

// Typed edits are saved on the fake server first (it rejects a salary over $250,000).
const onCellEdit = async (edit: CellEditParams<Person>) => {
  const key = `${edit.rowId}:${edit.columnId}`;
  const n = (latest.get(key) ?? 0) + 1;
  latest.set(key, n);
  await savePerson(edit.rowId, edit.columnId, edit.newValue);
  if (latest.get(key) === n) apply([edit]);
};
</script>

<template>
  <DataGrid
    :toolbar-controls="allToolbarControls"
    :sidebar="allSidebarTabs"
    aria-label="Employees"
    :columns="columns"
    :data="rows"
    :get-row-id="(r) => r.id"
    :height="560"
    show-group-panel
    show-footer-totals
    :pinned-top-rows="[you]"
    selection-mode="multiple"
    checkbox-selection
    cell-selection
    fill-handle
    floating-filters
    cell-context-menu
    :get-context-menu-items="menuItems"
    :on-cell-edit="onCellEdit"
    :on-cells-edit="apply"
    :storage="storage"
    storage-key="overview-everything"
    :initial-config="{ grouping: ['department'], columnPinning: { left: [], right: ['status'] } }"
  />
</template>
