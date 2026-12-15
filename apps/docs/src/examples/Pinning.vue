<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { groupedPersonColumns } from './columns';
import { people } from './mockApi';

const data = people(500);

// Pinned columns stay put while the middle scrolls sideways. Pinning a child
// pins its whole group. Use the header menu or Ctrl/Cmd+Shift+P to cycle.
</script>

<template>
  <div style="max-width: 760px">
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
      :columns="groupedPersonColumns"
      :data="data"
      :get-row-id="(r) => r.id"
      :height="420"
      :initial-config="{ columnPinning: { left: ['firstName', 'lastName'], right: ['joined'] } }"
    />
  </div>
</template>
