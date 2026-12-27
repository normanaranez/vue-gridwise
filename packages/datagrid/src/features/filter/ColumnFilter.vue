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
import { computed, shallowRef, useId, useTemplateRef, watch } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { GridColumn } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { useLocale } from '../i18n/LocaleProvider';
import DateFilter from './filters/DateFilter.vue';
import NumberFilter from './filters/NumberFilter.vue';
import SetFilter from './filters/SetFilter.vue';
import TextFilter from './filters/TextFilter.vue';
import { joinConditions, splitConditions, type ConditionFilter } from './conditions';
import {
  isColumnFilterValue,
  isFilterEmpty,
  normalizeFilter,
  stableStringify,
  type ColumnFilterValue,
  type DateFilterValue,
  type FilterJoin,
  type NumberFilterValue,
  type SetFilterValue,
  type TextFilterValue,
} from '@gridwise/core';

/**
 * The filter editor for one column, chosen by `meta.filterType`. The grid stores only finished filters, so the editor
 * keeps what the user entered (a condition without its value) as a draft. `active: false` (a collapsed sidebar
 * section) drops the draft. A filter with several conditions shows one block for each.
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
const filterKey = (v: ColumnFilterValue | undefined) => stableStringify((v && normalizeFilter(v)) ?? '');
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
const DEFAULT_CONDITION = {
  text: { kind: 'text', op: 'contains' },
  number: { kind: 'number', op: 'equals' },
  date: { kind: 'date', op: 'on' },
} as const satisfies Record<string, ConditionFilter>;
const root = useTemplateRef<HTMLElement>('root');
const radioName = useId();
const joined = computed(() => {
  const v = shown.value;
  return v && v.kind !== 'set' && v.kind === type.value ? v : undefined;
});
const join = computed<FilterJoin>(() => (joined.value?.join === 'or' ? 'or' : 'and'));
/** The conditions to show; undefined for one that isn't there yet. */
const blocks = computed<(ConditionFilter | undefined)[]>(() => {
  const conditions = joined.value ? splitConditions(joined.value) : [];
  // An app's own filterFn doesn't know a second condition. A server and tree data don't use it.
  const customFn = props.column.columnDef.filterFn !== 'grid' && !ui.grid.table.options.manualFiltering;
  const offered = ui.props.filterConditions === 2 && !customFn && conditions.length === 1 && !isFilterEmpty(conditions[0]);
  return offered || !conditions.length ? [...conditions, undefined] : conditions;
});
const conditionLabel = (index: number) => (index ? `${label.value} ${locale.value.filterConditionNumber(index + 1)}` : label.value);
const setCondition = (index: number, v: ConditionFilter | undefined) =>
  onEdit(joinConditions(blocks.value.flatMap((c, i) => (i === index ? (v ?? []) : (c ?? []))), join.value));
const setJoin = (next: FilterJoin) => {
  const kind = type.value;
  if (kind !== 'set') onEdit(joinConditions(blocks.value.map((c) => c ?? DEFAULT_CONDITION[kind]), next));
};
const removeCondition = (index: number) => {
  // Every block has one menu.
  root.value?.querySelectorAll('select')[index - 1]?.focus();
  setCondition(index, undefined);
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
  <div ref="root" class="flex w-64 flex-col gap-2 p-2">
    <SetFilter v-if="type === 'set'" :value="value?.kind === 'set' ? (value as SetFilterValue) : undefined" :label="label" :options="options" @change="onChange" />
    <template v-for="(condition, i) in blocks" v-else :key="i">
      <div v-if="i === 1" role="radiogroup" :aria-label="`${label} ${locale.filterJoin}`" class="flex gap-2 text-xs">
        <label v-for="j in ['and', 'or'] as const" :key="j" class="flex items-center gap-1">
          <input type="radio" :name="radioName" :checked="join === j" @change="setJoin(j)" />
          {{ j === 'and' ? locale.filterAnd : locale.filterOr }}
        </label>
      </div>
      <div :role="i ? 'group' : undefined" :aria-label="i ? conditionLabel(i) : undefined" class="flex flex-col gap-2">
        <TextFilter v-if="type === 'text'" :value="condition as TextFilterValue | undefined" :label="conditionLabel(i)" @change="setCondition(i, $event)" />
        <NumberFilter
          v-else-if="type === 'number'"
          :value="condition as NumberFilterValue | undefined"
          :label="conditionLabel(i)"
          @change="setCondition(i, $event)"
        />
        <DateFilter v-else :value="condition as DateFilterValue | undefined" :label="conditionLabel(i)" :presets="i === 0" @change="setCondition(i, $event)" />
        <div v-if="i && condition" class="flex justify-end">
          <button type="button" class="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover" @click="removeCondition(i)">
            {{ locale.filterRemoveCondition }}
          </button>
        </div>
      </div>
    </template>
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
