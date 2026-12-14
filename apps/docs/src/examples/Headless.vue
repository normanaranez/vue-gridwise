<script setup lang="ts">
import { useDataGrid } from '@gridwise/vue/headless'
import { personColumns } from './columns'
import { people } from './mockApi'

const data = people(20)

// `useDataGrid` gives you the same state, persistence, sorting and filtering
// with your own markup. Here: a plain <table>.
const grid = useDataGrid({ columns: personColumns.slice(0, 6), data, getRowId: (r) => r.id, storageKey: 'headless' })

const ariaSort = (sorted: false | 'asc' | 'desc') => (sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none')
</script>

<template>
  <div class="overflow-x-auto">
    <input
      type="search"
      placeholder="Search…"
      aria-label="Search"
      class="mb-2 rounded-md border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      :value="grid.config.globalFilter ?? ''"
      @input="grid.actions.setGlobalFilter(($event.target as HTMLInputElement).value)"
    />
    <table class="w-full text-sm">
      <thead>
        <tr>
          <th
            v-for="col in grid.table.getVisibleLeafColumns()"
            :key="col.id"
            class="border-b p-2 text-start"
            :aria-sort="ariaSort(col.getIsSorted())"
          >
            <button type="button" @click="col.getToggleSortingHandler()?.($event)">
              {{ grid.getLabel(col.id) }} {{ col.getIsSorted() === 'asc' ? '▲' : col.getIsSorted() === 'desc' ? '▼' : '' }}
            </button>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in grid.rows" :key="row.id" class="odd:bg-zinc-50 dark:odd:bg-zinc-900">
          <td v-for="cell in row.getVisibleCells()" :key="cell.id" class="p-2">
            {{ String(cell.getValue() ?? '') }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
