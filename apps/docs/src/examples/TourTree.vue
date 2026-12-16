<script setup lang="ts">
import { shallowRef } from 'vue';
import { DataGrid, type GridColumnDef, type RowDropEvent } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';

interface Item {
  id: string;
  parentId: string | null;
  name: string;
  folder: boolean;
  type: string;
  size: number | null;
  modified: string;
}

const folder = (id: string, parentId: string | null, name: string): Item => ({ id, parentId, name, folder: true, type: 'Folder', size: null, modified: '' });
const file = (id: string, parentId: string | null, name: string, type: string, size: number, modified: string): Item => ({
  id,
  parentId,
  name,
  folder: false,
  type,
  size,
  modified,
});

const initial: Item[] = [
  folder('docs', null, 'Documents'),
  folder('work', 'docs', 'Work'),
  file('q3', 'work', 'q3-report.pdf', 'PDF', 2_400, '2026-09-30'),
  file('budget', 'work', 'budget.xlsx', 'Spreadsheet', 880, '2026-10-02'),
  folder('contracts', 'work', 'Contracts'),
  file('acme', 'contracts', 'acme.docx', 'Document', 120, '2026-06-14'),
  file('globex', 'contracts', 'globex.docx', 'Document', 140, '2026-07-01'),
  folder('personal', 'docs', 'Personal'),
  file('cv', 'personal', 'cv.pdf', 'PDF', 310, '2026-01-20'),
  file('taxes', 'personal', 'taxes-2025.pdf', 'PDF', 1_150, '2026-04-11'),
  folder('pics', null, 'Pictures'),
  folder('holiday', 'pics', 'Holiday'),
  file('beach', 'holiday', 'beach.jpg', 'Image', 4_200, '2026-08-03'),
  file('sunset', 'holiday', 'sunset.jpg', 'Image', 3_900, '2026-08-04'),
  file('avatar', 'pics', 'avatar.png', 'Image', 220, '2025-12-02'),
  folder('music', null, 'Music'),
  file('focus', 'music', 'focus.m3u', 'Playlist', 4, '2026-03-09'),
  file('notes', null, 'notes.txt', 'Text', 2, '2026-11-28'),
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'type', header: 'Type', size: 130, meta: { filterType: 'set' } },
  // Folders show the total size of the files under them.
  { accessorKey: 'size', header: 'Size (KB)', size: 120, meta: { dataType: 'number', aggregation: 'sum' } },
  { accessorKey: 'modified', header: 'Modified', size: 130, meta: { dataType: 'date' } },
];

function moveItem(list: Item[], { rowId, targetRowId, targetRow, position }: RowDropEvent<Item>): Item[] {
  const row = list.find((n) => n.id === rowId);
  if (!row) return list;
  const rest = list.filter((n) => n.id !== rowId);
  if (position === 'inside') return [...rest, { ...row, parentId: targetRowId }];
  const at = rest.findIndex((n) => n.id === targetRowId);
  rest.splice(position === 'before' ? at : at + 1, 0, { ...row, parentId: targetRow.parentId });
  return rest;
}

const items = shallowRef(initial);
</script>

<!-- Tree data with row drag: drag a row by its grip (or press Space on the grip and use the
arrow keys). Drop on the middle of a folder to move it inside; files can't contain anything. -->
<template>
  <DataGrid
    :toolbar-controls="allToolbarControls"
    :sidebar="allSidebarTabs"
    aria-label="Files"
    :columns="columns"
    :data="items"
    :get-row-id="(r) => r.id"
    :height="560"
    :tree-data="{ getParentId: (r) => r.parentId, getLabel: (r) => r.name, defaultExpanded: -1, column: { header: 'Name', showChildCount: true } }"
    selection-mode="multiple"
    checkbox-selection
    row-drag
    :can-drop-row="(e) => e.position !== 'inside' || e.targetRow.folder"
    @row-drop="(e) => (items = moveItem(items, e))"
  />
</template>
