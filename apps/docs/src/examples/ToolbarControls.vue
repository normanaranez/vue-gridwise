<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(200);
</script>

<template>
  <!-- Only search shows by default. Turn on the controls you want; leave out the rest. -->
  <DataGrid
    :columns="personColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="360"
    :toolbar-controls="{
      search: true,
      undoRedo: true,
      density: true,
      export: true,
      shortcuts: true,
      sidebarToggle: true,
    }"
    :sidebar="{ columns: true, filters: true, views: true }"
  />
</template>
