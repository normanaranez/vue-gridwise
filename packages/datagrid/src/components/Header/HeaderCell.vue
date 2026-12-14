<script lang="ts">
import { defineComponent, h } from 'vue';

export const PlaceholderHeaderCell = defineComponent({
  name: 'PlaceholderHeaderCell',
  props: { width: { type: Number, required: true } },
  setup: (props) => () =>
    h('div', { 'aria-hidden': 'true', class: 'h-full shrink-0 border-e border-dg-border bg-dg-header', style: { width: `${props.width}px` } }),
});
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { FlexRender, type RowData } from '@tanstack/vue-table';
import type { GridHeader } from '../../types';
import { useGridUi } from '../GridContext';
import SortIndicator from '../../features/sort/SortIndicator.vue';
import { IconFilter } from '../Icons';
import { isSystemColumn } from '../../core/columns';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

const props = defineProps<{
  header: GridHeader<RowData>;
  /** Number of header rows this cell spans (leaf columns span the remaining rows). */
  rowSpan: number;
  /** `aria-colindex` (an `aria-*` prop name would read as the attribute). */
  colIndex: number | undefined;
  /** Sibling-group drag & drop is disabled while the column is locked or not movable. */
  dragDisabled: boolean;
  parentId: string | null;
}>();

const ui = useGridUi();
const column = computed(() => props.header.column);
const id = computed(() => column.value.id);
const isGroup = computed(() => props.header.subHeaders.length > 0 || column.value.columns.length > 0);
const isSystem = computed(() => isSystemColumn(id.value));
const headerAlign = computed(() => ui.grid.actions.getAlign(id.value).headerAlign);

const sorted = computed(() => column.value.getIsSorted());
const canSort = computed(() => !isGroup.value && column.value.getCanSort());
const filtered = computed(() => !isGroup.value && column.value.getIsFiltered());
const canFilter = computed(() => !isGroup.value && !isSystem.value && column.value.getCanFilter());
const ariaSort = computed(() =>
  sorted.value === 'asc' ? 'ascending' : sorted.value === 'desc' ? 'descending' : canSort.value ? 'none' : undefined,
);

const onClick = (e: MouseEvent) => {
  if (!canSort.value) return;
  column.value.getToggleSortingHandler()?.(e);
};
const onKeyDown = (e: KeyboardEvent) => {
  if (e.target !== e.currentTarget) return;
  if (e.defaultPrevented) return;
  if (e.key === 'Enter' && canSort.value) {
    e.preventDefault();
    column.value.toggleSorting(undefined, e.shiftKey);
  } else if (e.key === 'ArrowDown' && e.altKey && canFilter.value) {
    e.preventDefault();
    ui.setFilterOpenFor(id.value);
  }
};
</script>

<template>
  <div
    role="columnheader"
    tabindex="0"
    :aria-colindex="colIndex"
    :aria-colspan="isGroup ? header.colSpan : undefined"
    :aria-sort="ariaSort"
    :data-col-id="id"
    :data-header-group="isGroup || undefined"
    :class="`dg-cell group/header relative flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header text-dg-header-text select-none ${canSort ? 'cursor-pointer' : ''} ${ui.classNames.headerCell ?? ''}`"
    :style="{ width: `${header.getSize()}px`, opacity: 1, fontWeight: 'var(--dg-header-font-weight)' }"
    @click="onClick"
    @keydown="onKeyDown"
  >
    <div :class="`flex min-w-0 flex-1 items-center gap-1 ${justify[headerAlign]}`">
      <span :class="`truncate ${textAlign[headerAlign]}`">
        <FlexRender v-if="!header.isPlaceholder" :header="header" />
      </span>
      <SortIndicator :direction="sorted" :index="column.getSortIndex()" :multi="ui.grid.config.sorting.length > 1" />
    </div>
    <span v-if="filtered" class="shrink-0 text-dg-accent" role="img" :aria-label="ui.grid.locale.activeFilters">
      <IconFilter fill="currentColor" :width="12" :height="12" />
    </span>
  </div>
</template>
