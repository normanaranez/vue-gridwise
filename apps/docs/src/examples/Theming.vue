<script setup lang="ts">
import { ref } from 'vue';
import { DataGrid, themes, type ColorMode, type Density, type ThemeName } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(300);
const select = 'rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900';

const name = ref<ThemeName>('material');
const mode = ref<ColorMode>('light');
const density = ref<Density>('standard');
</script>

<!--
  Seven presets (Element Plus is Vue only), light and dark modes, and three densities. Every preset is a
  set of tokens (CSS variables), so you can start from one and override a few.
-->
<template>
  <div>
    <div class="mb-2 flex flex-wrap gap-2">
      <select v-model="name" aria-label="Theme" :class="select">
        <option v-for="t in Object.keys(themes)" :key="t">{{ t }}</option>
      </select>
      <select v-model="mode" aria-label="Mode" :class="select">
        <option>light</option>
        <option>dark</option>
      </select>
      <select v-model="density" aria-label="Density" :class="select">
        <option>compact</option>
        <option>standard</option>
        <option>comfortable</option>
      </select>
    </div>
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
      :key="density"
      :columns="personColumns"
      :data="data"
      :get-row-id="(r) => r.id"
      :height="400"
      :theme="themes[name]"
      :color-mode="mode"
      :initial-config="{ density }"
      checkbox-selection
      selection-mode="multiple"
    />
  </div>
</template>
