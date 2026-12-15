<script setup lang="ts">
import { computed, reactive } from 'vue';
import { DataGrid, themes, type ThemeName } from '@gridwise/vue';
import { groupedPersonColumns, personColumns } from './columns';
import { fetchPeople, people } from './mockApi';
import CodeBlock from '../components/CodeBlock.vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const smallData = people(1000);

interface Options {
  grouped: boolean;
  infinite: boolean;
  selection: 'none' | 'single' | 'multiple';
  checkboxSelection: boolean;
  cellSelection: boolean;
  floatingFilters: boolean;
  showToolbar: boolean;
  sidebar: boolean;
  theme: ThemeName;
  dir: 'ltr' | 'rtl';
}

type BooleanOption = { [K in keyof Options]: Options[K] extends boolean ? K : never }[keyof Options];

const o = reactive<Options>({
  grouped: true,
  infinite: false,
  selection: 'multiple',
  checkboxSelection: true,
  cellSelection: true,
  floatingFilters: false,
  showToolbar: true,
  sidebar: true,
  theme: 'default',
  dir: 'ltr',
});

// The generated code is a Vue template, with the same props as React's playground.
function toCode(o: Options): string {
  const props = [
    `:columns="${o.grouped ? 'groupedColumns' : 'columns'}"`,
    o.infinite ? ':fetch-page="fetchPeople"' : ':data="rows"',
    ':get-row-id="(row) => row.id"',
    o.selection !== 'none' && `selection-mode="${o.selection}"`,
    o.checkboxSelection && 'checkbox-selection',
    o.cellSelection && 'cell-selection',
    o.floatingFilters && 'floating-filters',
    !o.showToolbar && ':show-toolbar="false"',
    o.showToolbar && ':toolbar-controls="{ undoRedo: true, density: true, export: true, shortcuts: true, sidebarToggle: true }"',
    o.sidebar ? ':sidebar="{ columns: true, filters: true, views: true }"' : ':sidebar="{ enabled: false }"',
    o.theme !== 'default' && `:theme="themes.${o.theme}"`,
    o.dir === 'rtl' && 'dir="rtl"',
  ].filter(Boolean);
  return `<DataGrid\n${props.map((p) => `  ${String(p)}`).join('\n')}\n/>`;
}

// Toggle props and copy the generated code.
const code = computed(() => toCode(o));
const toggles: [BooleanOption, string][] = [
  ['grouped', 'Grouped columns'],
  ['infinite', 'Infinite (server)'],
  ['checkboxSelection', 'Checkboxes'],
  ['cellSelection', 'Cell ranges'],
  ['floatingFilters', 'Floating filters'],
  ['showToolbar', 'Toolbar'],
  ['sidebar', 'Sidebar'],
];
</script>

<template>
  <div class="grid gap-4">
    <fieldset class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <legend class="sr-only">Options</legend>
      <label v-for="[key, label] in toggles" :key="key" class="flex items-center gap-1.5">
        <input v-model="o[key]" type="checkbox" />
        {{ label }}
      </label>
      <label class="flex items-center gap-1.5">
        Selection
        <select v-model="o.selection" class="rounded border px-1 dark:bg-zinc-900">
          <option>none</option>
          <option>single</option>
          <option>multiple</option>
        </select>
      </label>
      <label class="flex items-center gap-1.5">
        Theme
        <select v-model="o.theme" class="rounded border px-1 dark:bg-zinc-900">
          <option v-for="t in Object.keys(themes)" :key="t">{{ t }}</option>
        </select>
      </label>
      <label class="flex items-center gap-1.5">
        <input type="checkbox" :checked="o.dir === 'rtl'" @change="o.dir = ($event.target as HTMLInputElement).checked ? 'rtl' : 'ltr'" />
        RTL
      </label>
    </fieldset>
    <DataGrid
      :key="`${o.infinite}-${o.grouped}-${o.checkboxSelection}`"
      :toolbar-controls="allToolbarControls"
      :columns="o.grouped ? groupedPersonColumns : personColumns"
      :data="o.infinite ? undefined : smallData"
      :fetch-page="o.infinite ? fetchPeople : undefined"
      :get-row-id="(r) => r.id"
      :height="440"
      :selection-mode="o.selection"
      :checkbox-selection="o.checkboxSelection"
      :cell-selection="o.cellSelection"
      :floating-filters="o.floatingFilters"
      :show-toolbar="o.showToolbar"
      :sidebar="{ ...allSidebarTabs, enabled: o.sidebar }"
      :theme="themes[o.theme]"
      :dir="o.dir"
    />
    <CodeBlock :code="code" lang="vue" />
  </div>
</template>
