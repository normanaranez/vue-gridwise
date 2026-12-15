<script setup lang="ts">
import { shallowRef } from 'vue';
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(500);
const selected = shallowRef<Person[]>([]);

// Click a row to select it, Ctrl/Cmd+click to toggle, Shift+click for a range.
// Inactive employees can't be selected.
</script>

<template>
  <div>
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
      :columns="personColumns"
      :data="data"
      :get-row-id="(r) => r.id"
      :height="400"
      selection-mode="multiple"
      checkbox-selection
      :is-row-selectable="(r) => r.status !== 'inactive'"
      @selection-change="(_state, rows) => (selected = rows)"
    />
    <p class="mt-2 text-sm text-zinc-600 dark:text-zinc-400" aria-live="polite">
      {{ selected.length }} selected{{
        selected.length > 0 ? `: ${selected.slice(0, 3).map((p) => p.firstName).join(', ')}${selected.length > 3 ? '…' : ''}` : ''
      }}
    </p>
  </div>
</template>
