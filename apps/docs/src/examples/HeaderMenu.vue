<script setup lang="ts">
import { DataGrid, type ContextMenuItem, type ContextMenuParams } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(300);

// Return the menu you want: keep `defaultItems`, drop some, or add your own.
// Open the header menu with the ⋮ button, Shift+F10 or the context-menu key.
function getContextMenuItems(params: ContextMenuParams<Person>): ContextMenuItem[] {
  return [
    ...params.defaultItems,
    {
      id: 'copy-id',
      label: `Copy column id “${params.columnId}”`,
      separatorBefore: true,
      onSelect: () => void navigator.clipboard.writeText(params.columnId),
    },
  ];
}
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="personColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="420"
    :get-context-menu-items="getContextMenuItems"
  />
</template>
