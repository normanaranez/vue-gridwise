<script setup lang="ts">
import { shallowRef } from 'vue';
import { DataGrid, type ConfigChangeMeta, type GridConfig } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(300);
const config = shallowRef<GridConfig | undefined>();
const last = shallowRef('');

// Fully controlled: the config lives in your state (`v-model:config`), and
// every change comes through `config-change` with a description of what changed.
const onChange = (_next: GridConfig, change: ConfigChangeMeta) => (last.value = change.type);
</script>

<template>
  <div class="grid gap-3 lg:grid-cols-[1fr_280px]">
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" v-model:config="config" :columns="personColumns" :data="data" :get-row-id="(r) => r.id" :height="420" @config-change="onChange" />
    <div class="text-xs">
      <p class="mb-1 font-semibold">Last change: {{ last || '—' }}</p>
      <pre class="h-[390px] overflow-auto rounded bg-zinc-100 p-2 dark:bg-zinc-900">{{ JSON.stringify(config, null, 2) }}</pre>
    </div>
  </div>
</template>
