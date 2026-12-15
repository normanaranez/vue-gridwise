<script setup lang="ts">
import { computed, ref } from 'vue';
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { createFetchPeople, people, type Person } from './mockApi';

const slowFetch = createFetchPeople({ latency: 2500 });
const data = people(50);

type Mode = 'rows' | 'empty' | 'slow';

// Custom empty and loading states. "Slow" shows skeleton rows while the first page loads.
const mode = ref<Mode>('empty');
const source = computed<{ data: Person[] } | { fetchPage: typeof slowFetch }>(() =>
  mode.value === 'slow' ? { fetchPage: slowFetch } : { data: mode.value === 'rows' ? data : [] },
);
</script>

<template>
  <div>
    <div class="mb-2 flex gap-2 text-sm" role="radiogroup" aria-label="Data">
      <label v-for="m in ['rows', 'empty', 'slow'] as const" :key="m" class="flex items-center gap-1">
        <input v-model="mode" type="radio" name="empty-mode" :value="m" /> {{ m }}
      </label>
    </div>
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :key="mode" :columns="personColumns" v-bind="source" :get-row-id="(r) => r.id" :height="360">
      <template #empty>
        <p>No people here yet. Invite your team to get started.</p>
      </template>
    </DataGrid>
  </div>
</template>
