<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(300);
</script>

<!-- Rebind or disable any shortcut. Press ? inside the grid to see the list. -->
<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="personColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="420"
    cell-selection
    :hotkeys="{ bindings: { toggleSidebar: 'Mod+Shift+S', export: null } }"
  />
</template>
