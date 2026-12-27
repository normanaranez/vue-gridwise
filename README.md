<p align="center">
  <a href="https://normanaranez.github.io/vue-gridwise/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/apps/docs/public/logo_with_name_dark.png">
      <img alt="GridWise" src="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/apps/docs/public/logo_with_name.png" width="420">
    </picture>
  </a>
</p>

# @gridwise/vue

[![npm version](https://img.shields.io/npm/v/@gridwise/vue)](https://www.npmjs.com/package/@gridwise/vue)
[![license: MIT](https://img.shields.io/npm/l/@gridwise/vue)](https://github.com/normanaranez/vue-gridwise/blob/master/LICENSE)
[![docs](https://img.shields.io/badge/docs-live%20demo-3355ff)](https://normanaranez.github.io/vue-gridwise/)
[![Sponsor](https://img.shields.io/badge/Sponsor-♥-ea4aaa?logo=github)](https://github.com/sponsors/normanaranez)
[![Contact me](https://img.shields.io/badge/Priority%20support-contact%20me-10b981?logo=maildotru&logoColor=white)](mailto:araneznorman12@gmail.com?subject=GridWise%20for%20Vue)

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

> **Status:** stable. It has every feature of `@gridwise/react` 4.0. Only a major release breaks anything; see the [changelog](https://normanaranez.github.io/vue-gridwise/changelog) and
> [Versioning & Upgrading](https://normanaranez.github.io/vue-gridwise/versioning).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/live-dark.gif">
  <img alt="GridWise showing 10,000 rows of live market prices, updating 12,000 cells a second at 60 frames per second" src="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/live-light.gif" width="100%">
</picture>

<sub>The live demo from the <a href="https://normanaranez.github.io/vue-gridwise/">documentation home page</a>: 10,000 rows of mock prices, 12,000 cell updates a second at 60 fps.</sub>

### A quick tour

Sort, search, then open the sidebar's Columns, Filters and Views panels one at a time.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/tour-dark.gif">
  <img alt="A GridWise grid sorted by last name and searched for &quot;love&quot;, then the Email column hidden from the Columns panel and the Filters and Views panels opened from the sidebar" src="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/tour-light.gif" width="100%">
</picture>

## Features

- **Fast with big data**: row and column virtualization, optional dynamic row heights.
- **Three data modes**: client-side `data`, server-side infinite loading with `fetchPage`, or an external loader
  (such as Vue Query) with `dataSource`.
- **Sorting and filtering**: multi-column sort; text, number, date and set filters; floating filters and a quick
  search; on the client or the server.
- **Columns**: grouped headers, drag to reorder, resize, pin left or right, show and hide, per-column alignment, a
  header menu and a sidebar with Columns, Filters and Views panels.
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

## How it compares

The features other grids charge for, compared with the free tiers of AG Grid, Element Plus and TanStack Table.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/compare-dark.png">
  <img alt="Feature comparison of GridWise with AG Grid Community, the Element Plus table and TanStack Table. AG Grid Community needs Enterprise for set filters, row grouping, tree data, Excel export, cell range selection and master-detail rows; the Element Plus table has no column virtualization, column reordering, Excel export or cell range selection; TanStack Table gives the logic only. GridWise includes all of these free." src="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/compare-light.png" width="100%">
</picture>

<sub>Free tiers only, checked 11 December 2026. The <a href="https://normanaranez.github.io/vue-gridwise/">documentation home page</a> links the source for every row.</sub>

## What it looks like

Every grid below is the same `<DataGrid>` component. The look comes from theme tokens and cell renderers in the app's own code;
nothing is built into the library.

**Team directory:** custom colours, an 18px radius, 60px rows, and cell renderers for the avatar, status pill and rating bar.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/team-dark.png">
  <img alt="GridWise styled as a team directory with avatars, status pills and rating bars" src="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/team-light.png" width="100%">
</picture>

**Expense ledger:** a solid navy header, ruled lines and compact 30px rows. Values are formatted for display but copy and export as plain numbers.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/ledger-dark.png">
  <img alt="GridWise styled as an expense ledger with debit, credit and running balance columns" src="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/ledger-light.png" width="100%">
</picture>

**Tree data:** folders are created from each file's path, and folder sizes are the sum of the files inside them.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/tree-dark.png">
  <img alt="GridWise showing a file tree with expandable folders and summed folder sizes" src="https://raw.githubusercontent.com/normanaranez/vue-gridwise/master/.github/assets/tree-light.png" width="100%">
</picture>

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

See [CONTRIBUTING.md](https://github.com/normanaranez/vue-gridwise/blob/master/CONTRIBUTING.md) for the full guide.

## Priority support and custom features

**Need priority support or a custom feature? [Contact me](mailto:araneznorman12@gmail.com?subject=GridWise%20for%20Vue)** and say what you need and by when.
Bug reports and questions are always welcome in [Issues](https://github.com/normanaranez/vue-gridwise/issues)
and [Discussions](https://github.com/normanaranez/vue-gridwise/discussions).

## License

[MIT](https://github.com/normanaranez/vue-gridwise/blob/master/LICENSE)
