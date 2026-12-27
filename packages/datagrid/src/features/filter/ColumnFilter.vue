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
import {
  isColumnFilterValue,
  isFilterEmpty,
  stableStringify,
  type ColumnFilterValue,
  type DateFilterValue,
  type NumberFilterValue,
  type SetFilterValue,
  type TextFilterValue,
} from '@gridwise/core';

/**
 * The filter editor for one column, chosen by `meta.filterType`. The grid stores only finished filters, so the editor
 * keeps what the user entered (a condition without its value) as a draft. `active: false` (a collapsed sidebar
 * section) drops the draft.
 */
const props = withDefaults(defineProps<{ column: GridColumn<RowData>; active?: boolean }>(), { active: true });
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

/** What the grid stores for a filter, as a key; the same for no filter and an unfinished one. */
const filterKey = (v: ColumnFilterValue | undefined) => (isFilterEmpty(v) ? '' : stableStringify(v));
const key = computed(() => filterKey(value.value));
const draft = shallowRef<{ value: ColumnFilterValue | undefined; sent: string } | null>(null);
// Compared when the filter changes, not on every render: an app may apply its `config` prop later.
watch(key, (k) => {
  if (draft.value?.sent !== k) draft.value = null;
});
watch(
  () => props.active,
  (active) => {
    if (!active) draft.value = null;
  },
);
const shown = computed(() => (draft.value ? draft.value.value : value.value));
const onEdit = (v: ColumnFilterValue | undefined) => {
  const sent = filterKey(v);
  // Compared with what was sent last: the app may not have applied it yet.
  const last = draft.value ? draft.value.sent : key.value;
  draft.value = { value: v, sent };
  if (sent !== last) onChange(v);
};
const onClear = () => {
  draft.value = null;
  onChange(undefined);
};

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
    <TextFilter v-if="type === 'text'" :value="shown?.kind === 'text' ? (shown as TextFilterValue) : undefined" :label="label" @change="onEdit" />
    <NumberFilter
      v-else-if="type === 'number'"
      :value="shown?.kind === 'number' ? (shown as NumberFilterValue) : undefined"
      :label="label"
      @change="onEdit"
    />
    <DateFilter v-else-if="type === 'date'" :value="shown?.kind === 'date' ? (shown as DateFilterValue) : undefined" :label="label" @change="onEdit" />
    <SetFilter v-else :value="value?.kind === 'set' ? (value as SetFilterValue) : undefined" :label="label" :options="options" @change="onChange" />
    <div class="flex justify-end">
      <button
        type="button"
        class="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover disabled:opacity-40"
        :disabled="!value"
        @click="onClear"
      >
        {{ locale.clearFilter }}
      </button>
    </div>
  </div>
</template>
