<script setup lang="ts">
import { DataGrid, ar } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(300);
</script>

<!--
  In RTL, pinned-left columns sit on the right edge, arrow keys are mirrored,
  and resize handles flip sides.
-->
<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="personColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="420"
    dir="rtl"
    :locale="ar"
    :initial-config="{ columnPinning: { left: ['firstName'], right: [] } }"
  />
</template>
