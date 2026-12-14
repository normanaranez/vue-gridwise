<script setup lang="ts">
import { computed, defineComponent, h, shallowRef, toRaw, watch, type PropType } from 'vue';
import { FlexRender, tableFeatures, useTable, type ColumnDef, type RowData, type TableOptions } from '@tanstack/vue-table';
import type { GridColumn } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { formatValue } from '../../core/format';
import { isSystemColumn } from '../../core/columns';

/**
 * `pinnedTopRows` and `pinnedBottomRows`. They render from their own core-only table over the same column definitions,
 * so custom `cell` renderers get a real cell context, and the data rows' sorting, filters, selection and export never
 * see them. They carry `data-pinned` and no `data-row-id`, so row lookups by id can't confuse them with data rows.
 */
const props = defineProps<{ side: 'top' | 'bottom'; rowIndexStart: number }>();

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
// Pinned rows only need cells: no sorting, filtering or other features.
const pinnedFeatures = tableFeatures({});
type PinnedFeatures = typeof pinnedFeatures;

const ui = useGridUi();
// Watched one level deep and copied raw, as the grid's own `data`: a push, splice or index assignment on the app's
// array re-renders the pinned rows.
const source = computed(() => (props.side === 'top' ? ui.props.pinnedTopRows : ui.props.pinnedBottomRows));
const pinnedData = shallowRef<RowData[]>([]);
watch(source, (next) => (pinnedData.value = next ? [...toRaw(next)] : []), { deep: 1, immediate: true, flush: 'sync' });
const options = computed(
  () =>
    ({
      features: pinnedFeatures,
      columns: ui.props.columns as ColumnDef<PinnedFeatures, RowData>[],
      data: pinnedData.value,
      getRowId: (_row: RowData, index: number) => String(index),
    }) as TableOptions<PinnedFeatures, RowData>,
);
const table = useTable<PinnedFeatures, RowData>({ ...options.value });
// Synchronously, as the grid's own table: a render right after a prop change already sees the new rows.
watch(options, (next) => table.setOptions((prev) => ({ ...prev, ...next })), { flush: 'sync' });
const rows = computed(() => table.getRowModel().rows);

type PinnedRow = (typeof rows.value)[number];

/** One cell: the column's own renderer if it has one, else the formatted value. System columns stay empty. */
const PinnedCell = defineComponent({
  name: 'DgPinnedCell',
  props: {
    row: { type: Object as PropType<PinnedRow>, required: true },
    column: { type: Object as PropType<GridColumn<RowData>>, required: true },
  },
  setup(p) {
    return () => {
      const c = p.column;
      const pc = isSystemColumn(c.id) ? undefined : p.row.getAllCells().find((x) => x.column.id === c.id);
      const hasRenderer = (ui.grid.getColumnInfo(c.id)?.def as { cell?: unknown } | undefined)?.cell !== undefined;
      const content = !pc
        ? null
        : hasRenderer
          ? h(FlexRender, { cell: pc })
          : formatValue(pc.getValue(), p.row.original, c.columnDef.meta, ui.grid.locale.code);
      return h(
        'div',
        {
          role: 'gridcell',
          'data-col-id': c.id,
          class: `dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border ${justify[ui.grid.actions.getAlign(c.id).align]}`,
          style: { width: `${c.getSize()}px`, height: `${ui.rowHeight}px` },
        },
        [h('div', { class: 'dg-cell-content min-w-0 truncate' }, [content])],
      );
    };
  },
});
</script>

<template>
  <div
    v-if="rows.length"
    role="rowgroup"
    :class="side === 'bottom' ? 'border-t-2 border-dg-border' : 'border-b-2 border-dg-border'"
    :style="{ width: `${ui.layout.totalWidth}px` }"
  >
    <div
      v-for="(row, i) in rows"
      :key="`pinned-${side}:${row.id}`"
      role="row"
      :aria-rowindex="rowIndexStart + i"
      :data-pinned="side"
      :class="`flex bg-dg-header ${ui.classNames.pinnedRow ?? ''}`"
    >
      <div v-if="ui.layout.start.length" class="dg-pinned-start sticky start-0 z-10 flex bg-dg-header" :style="{ width: `${ui.layout.startWidth}px` }">
        <PinnedCell v-for="c in ui.layout.start" :key="c.id" :row="row" :column="c" />
      </div>
      <div class="flex" :style="{ width: `${ui.layout.centerWidth}px` }">
        <div aria-hidden="true" class="shrink-0" :style="{ width: `${ui.layout.centerOffset}px` }" />
        <PinnedCell v-for="c in ui.layout.visibleCenter" :key="c.id" :row="row" :column="c" />
      </div>
      <div v-if="ui.layout.end.length" class="dg-pinned-end sticky end-0 z-10 flex bg-dg-header" :style="{ width: `${ui.layout.endWidth}px` }">
        <PinnedCell v-for="c in ui.layout.end" :key="c.id" :row="row" :column="c" />
      </div>
    </div>
  </div>
</template>
