<script setup lang="ts">
import { DataGrid, localStorageAdapter } from '@gridwise/vue';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(300);
const storage = localStorageAdapter('docs');

// Move, resize, sort or filter, then reload the page: the layout comes back.
// Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z undo and redo layout changes.
</script>

<template>
  <DataGrid :columns="personColumns" :data="data" :get-row-id="(r) => r.id" :height="420" :storage="storage" storage-key="persistence-example" />
</template>
