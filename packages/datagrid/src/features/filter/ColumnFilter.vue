<script lang="ts">
import type { FilterType, GridColumnMeta } from '../../types';

export function getFilterType(meta: GridColumnMeta | undefined): FilterType {
  if (meta?.filterType) return meta.filterType;
  if (meta?.dataType === 'number') return 'number';
  if (meta?.dataType === 'date') return 'date';
  return 'text';
}
</script>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { GridColumn } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { useLocale } from '../i18n/LocaleProvider';
import DateFilter from './filters/DateFilter.vue';
import NumberFilter from './filters/NumberFilter.vue';
import SetFilter from './filters/SetFilter.vue';
import TextFilter from './filters/TextFilter.vue';
import type { ColumnFilterValue, DateFilterValue, NumberFilterValue, SetFilterValue, TextFilterValue } from './filterFns';
import { isColumnFilterValue } from './filterFns';
import { stableStringify } from '../persistence/config';

/** The filter editor for one column, chosen by `meta.filterType`. */
const props = defineProps<{ column: GridColumn<RowData> }>();
const ui = useGridUi();
const locale = useLocale();
const meta = computed(() => props.column.columnDef.meta);
const type = computed(() => getFilterType(meta.value));
const label = computed(() => ui.grid.getLabel(props.column.id));
const value = computed(() => {
  const raw = ui.grid.config.columnFilters.find((f) => f.id === props.column.id)?.value;
  return isColumnFilterValue(raw) ? raw : undefined;
});
const onChange = (v: ColumnFilterValue | undefined) => ui.grid.actions.setColumnFilter(props.column.id, v);

// The other columns' filters and the search, as a key: an editor that stays open (the sidebar's Filters tab) asks
// for options again when they change, even if the row count doesn't.
const others = computed(() => ui.grid.config.columnFilters.filter((f) => f.id !== props.column.id));
const contextKey = computed(() => stableStringify([others.value, ui.grid.config.globalFilter]));

// React's useMemo deps: only these make a new options list, or a new loader (which asks the server again). A watch on
// them, not a computed: a computed would also rebuild when an unrelated config change (a sort) re-creates `others`.
const build = (): string[] | ((signal: AbortSignal) => Promise<string[]> | string[]) => {
  if (type.value !== 'set') return [];
  if (meta.value?.filterOptions) return [...meta.value.filterOptions];
  const getFilterOptions = ui.getFilterOptions;
  if (getFilterOptions && ui.grid.data.isServer) {
    const columnFilters = others.value;
    const globalFilter = ui.grid.config.globalFilter;
    const id = props.column.id;
    return (signal: AbortSignal) => getFilterOptions(id, { signal, columnFilters, globalFilter });
  }
  const values = new Set<string>();
  for (const key of props.column.getFacetedUniqueValues().keys()) values.add(key === null || key === undefined ? '' : String(key));
  return [...values].sort((a, b) => a.localeCompare(b, locale.value.code));
};
const options = shallowRef(build());
watch(
  [
    () => stableStringify([type.value, props.column.id, ui.grid.rows.length, contextKey.value, ui.grid.data.isServer]),
    () => meta.value?.filterOptions,
    () => ui.getFilterOptions,
  ],
  () => {
    options.value = build();
  },
);
</script>

<template>
  <div class="flex w-64 flex-col gap-2 p-2">
    <TextFilter v-if="type === 'text'" :value="value?.kind === 'text' ? (value as TextFilterValue) : undefined" :label="label" @change="onChange" />
    <NumberFilter
      v-else-if="type === 'number'"
      :value="value?.kind === 'number' ? (value as NumberFilterValue) : undefined"
      :label="label"
      @change="onChange"
    />
    <DateFilter v-else-if="type === 'date'" :value="value?.kind === 'date' ? (value as DateFilterValue) : undefined" :label="label" @change="onChange" />
    <SetFilter v-else :value="value?.kind === 'set' ? (value as SetFilterValue) : undefined" :label="label" :options="options" @change="onChange" />
    <div class="flex justify-end">
      <button
        type="button"
        class="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover disabled:opacity-40"
        :disabled="!value"
        @click="onChange(undefined)"
      >
        {{ locale.clearFilter }}
      </button>
    </div>
  </div>
</template>
