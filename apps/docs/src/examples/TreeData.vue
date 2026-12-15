<script setup lang="ts">
import { ref } from 'vue';
import { DataGrid, type GridColumnDef, type DataGridRef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';

interface FileRow {
  id: string;
  path: string[];
  type: string;
  size: number;
  modified: string;
}

const file = (path: string, type: string, size: number, modified: string): FileRow => ({
  id: path,
  path: path.split('/'),
  type,
  size,
  modified,
});

// Only files are listed: the folders ("Documents", "Work", ...) are created automatically.
const files: FileRow[] = [
  file('Documents/Work/q3-report.pdf', 'PDF', 2_400, '2026-09-30'),
  file('Documents/Work/budget.xlsx', 'Spreadsheet', 880, '2026-10-02'),
  file('Documents/Work/Contracts/acme.docx', 'Document', 120, '2026-06-14'),
  file('Documents/Work/Contracts/globex.docx', 'Document', 140, '2026-07-01'),
  file('Documents/Personal/cv.pdf', 'PDF', 310, '2026-01-20'),
  file('Documents/Personal/taxes-2025.pdf', 'PDF', 1_150, '2026-04-11'),
  file('Pictures/Holiday/beach.jpg', 'Image', 4_200, '2026-08-03'),
  file('Pictures/Holiday/sunset.jpg', 'Image', 3_900, '2026-08-04'),
  file('Pictures/avatar.png', 'Image', 220, '2025-12-02'),
  file('Music/Playlists/focus.m3u', 'Playlist', 4, '2026-03-09'),
  file('notes.txt', 'Text', 2, '2026-11-28'),
];

const columns: GridColumnDef<FileRow>[] = [
  { accessorKey: 'type', header: 'Type', size: 130, meta: { filterType: 'set' } },
  // Parents show the total size of the files under them.
  { accessorKey: 'size', header: 'Size (KB)', size: 120, meta: { align: 'right', filterType: 'number', aggregation: 'sum' } },
  { accessorKey: 'modified', header: 'Modified', size: 130, meta: { filterType: 'date' } },
];

const grid = ref<DataGridRef<FileRow> | null>(null);
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex gap-2">
      <button type="button" class="rounded border px-2 py-1 text-sm" @click="grid?.expandAll()">Expand all</button>
      <button type="button" class="rounded border px-2 py-1 text-sm" @click="grid?.collapseAll()">Collapse all</button>
    </div>
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
      ref="grid"
      :columns="columns"
      :data="files"
      :get-row-id="(r) => r.id"
      :tree-data="{ getDataPath: (r) => r.path, defaultExpanded: 1, column: { header: 'Name', showChildCount: true } }"
      selection-mode="multiple"
      checkbox-selection
      :height="420"
      aria-label="Files"
    />
  </div>
</template>
