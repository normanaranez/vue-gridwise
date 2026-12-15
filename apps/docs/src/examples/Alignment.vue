<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { groupedPersonColumns } from './columns';
import { people } from './mockApi';

const data = people(200);

// Numbers align right by default. Header and cell alignment are independent:
// here "Email" cells are centred but its header stays left.
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="groupedPersonColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="400"
    :initial-config="{ alignment: { email: { align: 'center' }, work: { headerAlign: 'left' } } }"
  />
</template>
