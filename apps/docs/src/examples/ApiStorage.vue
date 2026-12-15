<script setup lang="ts">
import { DataGrid, type StorageAdapter } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(300);

// A storage adapter can be async: save layouts to your backend per user.
// This one fakes a REST API with a 300 ms delay.
const fakeServer = new Map<string, string>();
const apiStorage: StorageAdapter = {
  async get(key) {
    await new Promise((r) => setTimeout(r, 300));
    return fakeServer.get(key) ?? null;
  },
  async set(key, value) {
    await new Promise((r) => setTimeout(r, 300));
    fakeServer.set(key, value);
  },
  async remove(key) {
    fakeServer.delete(key);
  },
};
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="personColumns" :data="data" :get-row-id="(r) => r.id" :height="420" :storage="apiStorage" storage-key="user-42:people" />
</template>
