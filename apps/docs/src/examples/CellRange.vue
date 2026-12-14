<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(500);

// Drag across cells (or Shift+arrows) to select a range, then Ctrl/Cmd+C.
// The copy is tab-separated, so it pastes straight into Excel or Sheets.
</script>

<template>
  <DataGrid :columns="personColumns" :data="data" :get-row-id="(r) => r.id" :height="420" cell-selection copy-headers />
</template>
