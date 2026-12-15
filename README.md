<p align="center">
  <a href="https://normanaranez.github.io/vue-gridwise/">
    <img alt="GridWise" src="https://raw.githubusercontent.com/normanaranez/react-gridwise/master/apps/docs/public/logo_with_name.png" width="420">
  </a>
</p>

# @gridwise/vue

[![npm version](https://img.shields.io/npm/v/@gridwise/vue)](https://www.npmjs.com/package/@gridwise/vue)
[![license: MIT](https://img.shields.io/npm/l/@gridwise/vue)](https://github.com/normanaranez/vue-gridwise/blob/master/LICENSE)
[![docs](https://img.shields.io/badge/docs-live%20demo-3355ff)](https://normanaranez.github.io/vue-gridwise/)
[![Sponsor](https://img.shields.io/badge/Sponsor-♥-ea4aaa?logo=github)](https://github.com/sponsors/normanaranez)

An AG Grid-style data grid for Vue 3, built on [TanStack Table](https://tanstack.com/table),
[TanStack Virtual](https://tanstack.com/virtual) and Tailwind CSS. It ships a batteries-included `<DataGrid>` component
and a headless entry point for fully custom UIs.

It is the Vue edition of [`@gridwise/react`](https://github.com/normanaranez/react-gridwise), with the same features,
options and look, written as idiomatic Vue: props and events, slots, `v-model:config`, composables and full Volar types.

**Documentation and live demos: <https://normanaranez.github.io/vue-gridwise/>**

[Getting started](https://normanaranez.github.io/vue-gridwise/getting-started) ·
[Tree data](https://normanaranez.github.io/vue-gridwise/features/tree-data) ·
[Infinite scroll](https://normanaranez.github.io/vue-gridwise/features/infinite-scroll) ·
[Theming](https://normanaranez.github.io/vue-gridwise/theming) ·
[Hotkeys](https://normanaranez.github.io/vue-gridwise/hotkeys)

> **Status:** 1.0, stable. It has every feature of `@gridwise/react` 3.0. From here on only a major release breaks
> anything; see the [changelog](https://normanaranez.github.io/vue-gridwise/changelog) and
> [Versioning & Upgrading](https://normanaranez.github.io/vue-gridwise/versioning).

## Features

- **Fast with big data**: row and column virtualization, optional dynamic row heights.
- **Three data modes**: client-side `data`, server-side infinite loading with `fetchPage`, or an external loader
  (such as Vue Query) with `dataSource`.
- **Sorting and filtering**: multi-column sort; text, number, date and set filters; floating filters and a quick
  search; on the client or the server.
- **Columns**: grouped headers, drag to reorder, resize, pin left or right, show and hide, per-column alignment, a
  header menu and a sidebar with columns, filters and saved views tabs.
- **Toolbar**: quick search by default; turn on undo/redo, density, export, shortcuts and the sidebar toggle with
  `toolbarControls`.
- **Selection**: single or multiple row selection with checkboxes, select-all across pages, cell range selection and
  clipboard copy.
- **Tree data**: rows from paths (`getDataPath`), nested `getChildren` or `getParentId`, with parent aggregates,
  tree-aware filtering and selection.
- **Row grouping and aggregation**: group by any column; sum, average, min, max and count per group and in footer
  totals; lazy, paged server-side grouping with `fetchGroups`.
- **Cell editing**: text, number, date, select, checkbox and custom editors; validation; async saves; paste from Excel
  or Sheets; undo and redo; a row editing mode.
- **Master-detail**: expand a row into a panel with anything in it (a form, a chart, a nested grid).
- **Export**: CSV and Excel (`.xlsx`) of selected, loaded or all rows.
- **Persistence and views**: save the layout, sort and filters to `localStorage`, `sessionStorage` or your own backend;
  saved views; undo and redo; versioned config with migrations. Layouts are interchangeable with the React grid.
- **Theming**: CSS-variable tokens, light and dark mode, three densities, and presets matching Material, Ant Design,
  Bootstrap, Chakra, shadcn/ui and Element Plus.
- **Accessible and international**: keyboard navigation and configurable hotkeys, ARIA grid semantics, translatable
  text and right-to-left layouts.
- **Vue Query adapter**: `@gridwise/vue/vue-query` for cached infinite loading.
- **Headless**: `@gridwise/vue/headless` exposes `useDataGrid` and the filter, selection, clipboard, export and storage
  helpers without any markup.
- **SSR**: renders on the server and hydrates cleanly (Nuxt and other Vue SSR setups).

## Install

```sh
npm install @gridwise/vue
# or
pnpm add @gridwise/vue
# or
yarn add @gridwise/vue
# or
bun add @gridwise/vue
```

Peer dependencies: `vue` 3.5 or newer. `@tanstack/vue-query` 5 is optional and only needed for the Vue Query adapter.

Import the stylesheet once, for example in your app entry:

```ts
import '@gridwise/vue/styles.css';
```

The stylesheet is precompiled, so your app doesn't need Tailwind.

## Quick start

```vue
<script setup lang="ts">
import { DataGrid, localStorageAdapter, type GridColumnDef } from '@gridwise/vue';
import '@gridwise/vue/styles.css';

interface Person {
  id: string;
  name: string;
  age: number;
  department: string;
  joined: string;
}

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', size: 90, meta: { dataType: 'number' } },
  { accessorKey: 'department', header: 'Department', meta: { filterType: 'set' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];

// Keeps the column layout, sort and filters between visits. Leave out `storage` to turn it off.
const storage = localStorageAdapter();

const people: Person[] = [
  { id: '1', name: 'Ada Lovelace', age: 36, department: 'Engineering', joined: '2019-03-14' },
  { id: '2', name: 'Alan Turing', age: 41, department: 'Research', joined: '2020-11-23' },
];
</script>

<template>
  <DataGrid
    :columns="columns"
    :data="people"
    :get-row-id="(row) => row.id"
    :height="420"
    selection-mode="multiple"
    checkbox-selection
    :storage="storage"
    storage-key="people-grid"
    @selection-change="(_state, rows) => console.log(rows)"
  />
</template>
```

`columns` are TanStack Table column definitions; grid options live in `meta` (`align`, `filterType`, `dataType`,
`valueFormatter`, `editable`, ...). To register `<DataGrid>` globally instead of importing it, install the plugin:
`app.use(GridWise)` with `import GridWise from '@gridwise/vue'`.

### Server-side infinite loading

```vue
<DataGrid
  :columns="columns"
  :get-row-id="(row) => row.id"
  :page-size="100"
  :fetch-page="async ({ pageParam, pageSize, sorting, columnFilters, globalFilter, signal }) => {
    const res = await fetch('/api/people', {
      method: 'POST',
      body: JSON.stringify({ cursor: pageParam, pageSize, sorting, columnFilters, globalFilter }),
      signal,
    });
    return res.json(); // { rows, nextCursor, totalCount }; nextCursor null or undefined = last page
  }"
/>
```

Sorting and filtering run on the server (`manualSorting`, `manualFiltering`) in this mode.

With Vue Query (`app.use(VueQueryPlugin)`), `useGridInfiniteQuery` caches the pages:

```vue
<script setup lang="ts">
import { useGridInfiniteQuery } from '@gridwise/vue/vue-query';

const { dataSource, gridProps } = useGridInfiniteQuery({ queryKey: ['people'], fetchPage, pageSize: 100 });
</script>

<template>
  <DataGrid :columns="columns" :get-row-id="(row) => row.id" :data-source="dataSource" v-bind="gridProps" />
</template>
```

### Slots, events and the ref

- **Slots** replace React's render props, and win over them: `#detail`, `#toolbar`, `#tree-label`, `#empty`,
  `#loading` and `#error`.
- **Events** replace React's notification callbacks, with the same arguments: `@selection-change`, `@sort-change`,
  `@filter-change`, `@config-change`, `@row-click`, `@row-drop` and more. `v-model:config` keeps the layout in your
  state.
- **The template ref** exposes `getConfig`, `setConfig`, `resetConfig`, `undo`, `redo`, `getSelectedRows`, `selectAll`,
  `clearSelection`, `exportData`, `copySelection`, `autosizeColumns`, `scrollToRow`, `refresh`, `expandAll`,
  `startEditing` and the rest of React's 25 methods.

```vue
<script setup lang="ts">
import { ref } from 'vue';
import type { DataGridRef } from '@gridwise/vue';

const grid = ref<DataGridRef<Person> | null>(null);
</script>

<template>
  <button @click="grid?.exportData({ format: 'xlsx' })">Export</button>
  <DataGrid ref="grid" :columns="columns" :data="people" :get-row-id="(row) => row.id" />
</template>
```

## Coming from `@gridwise/react`

Prop names, column definitions, `meta`, locale keys, CSS variables and stored layouts are the same, so a saved layout
moves between the two grids. Use kebab-case props in templates, events instead of `on*` callbacks, and slots instead of
render props.

## Development

Requires Node 24 and pnpm 12.

```sh
pnpm install
pnpm dev              # docs site with the live library at http://localhost:5173
pnpm test             # unit, component and SSR tests
pnpm test:e2e:docker  # Playwright in the CI Docker image
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide.

## License

[MIT](LICENSE)
