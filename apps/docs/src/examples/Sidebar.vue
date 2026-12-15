<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allToolbarControls } from './toolbar';
import { groupedPersonColumns } from './columns';
import { people } from './mockApi';

const data = people(300);

// The sidebar lists every column as a tree: show/hide, search, pin, align,
// and drag to reorder with the same rules as the headers.
</script>

<template>
  <DataGrid
    :columns="groupedPersonColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="460"
    :toolbar-controls="allToolbarControls"
    :sidebar="{ position: 'right', columns: true, filters: true, views: true, defaultTab: 'columns' }"
    :initial-config="{ sidebarOpen: true }"
  />
</template>
