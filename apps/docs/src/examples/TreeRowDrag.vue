<script setup lang="ts">
import { shallowRef } from 'vue';
import { DataGrid, type GridColumnDef, type RowDropEvent } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';

interface Node {
  id: string;
  parentId: string | null;
  name: string;
  folder: boolean;
}

const columns: GridColumnDef<Node>[] = [{ id: 'kind', header: 'Kind', accessorFn: (r) => (r.folder ? 'Folder' : 'File') }];

const initial: Node[] = [
  { id: 'docs', parentId: null, name: 'Documents', folder: true },
  { id: 'cv', parentId: 'docs', name: 'resume.pdf', folder: false },
  { id: 'work', parentId: 'docs', name: 'Work', folder: true },
  { id: 'q3', parentId: 'work', name: 'q3-report.xlsx', folder: false },
  { id: 'pics', parentId: null, name: 'Pictures', folder: true },
  { id: 'cat', parentId: 'pics', name: 'cat.jpg', folder: false },
  { id: 'notes', parentId: null, name: 'notes.txt', folder: false },
];

function moveNode(list: Node[], { rowId, targetRowId, targetRow, position }: RowDropEvent<Node>): Node[] {
  const row = list.find((n) => n.id === rowId);
  if (!row) return list;
  const rest = list.filter((n) => n.id !== rowId);
  if (position === 'inside') return [...rest, { ...row, parentId: targetRowId }];
  const at = rest.findIndex((n) => n.id === targetRowId);
  rest.splice(position === 'before' ? at : at + 1, 0, { ...row, parentId: targetRow.parentId });
  return rest;
}

const nodes = shallowRef(initial);
</script>

<!-- Drop on the middle of a folder to move a row inside it. Files can't contain anything. -->
<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="columns"
    :data="nodes"
    :get-row-id="(r) => r.id"
    :height="400"
    :tree-data="{ getParentId: (r) => r.parentId, getLabel: (r) => r.name, defaultExpanded: -1 }"
    row-drag
    :can-drop-row="(e) => e.position !== 'inside' || e.targetRow.folder"
    @row-drop="(e) => (nodes = moveNode(nodes, e))"
  />
</template>
