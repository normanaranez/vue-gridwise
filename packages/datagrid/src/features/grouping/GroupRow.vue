<script lang="ts">
import { defineComponent, h, type PropType, type VNodeChild } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { GridColumn, GridRow } from '../../types';
import { toggleGroupRow } from './toggleGroup';
import { useGridUi } from '../../components/GridContext';
import { IconChevronDown, IconChevronRight } from '../../components/Icons';
import { formatValue } from '../../core/format';
import { getAggregatedValue, leafRowsOf } from './useRowGrouping';
import { Checkbox } from '../selection/SelectionColumn';
import { SELECT_COLUMN_ID, isBlankGroupValue } from '../../core/columns';
import { isServerNode } from './serverGroups';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;

/** One pin region's cells of a group row: the label cell, the group's checkbox, and aggregates. */
const GroupCells = defineComponent({
  name: 'GroupCells',
  props: {
    row: { type: Object as PropType<GridRow<RowData>>, required: true },
    columns: { type: Array as PropType<GridColumn<RowData>[]>, required: true },
    first: { type: String as PropType<string | undefined>, default: undefined },
  },
  setup(props) {
    const ui = useGridUi();
    return () => {
      const { grid, rowHeight } = ui;
      const row = props.row;
      const leaves = leafRowsOf(row);
      // Server grouping: the row is a group node from fetchGroups.
      const node = isServerNode(row.original) && row.original.__dgServer === 'group' ? row.original : null;
      const groupColumnId = node ? node.columnId : row.groupingColumnId;
      const groupValue = node ? ('value' in node.group ? node.group.value : node.group.key) : row.groupingValue;
      const count = node ? node.group.count : leaves.length;
      const focused = grid.table.getFocusedCell();
      const focusedColumn = focused?.row.id === row.id ? focused.column.id : undefined;
      return props.columns.map((column) => {
        const isLabelCell = column.id === props.first;
        const align = grid.actions.getAlign(column.id).align;
        let content: VNodeChild = null;
        if (isLabelCell) {
          const expanded = row.getIsExpanded();
          content = h('span', { class: 'flex min-w-0 items-center gap-1', style: { paddingInlineStart: `${row.depth * 16}px` } }, [
            h(
              'button',
              {
                type: 'button',
                'aria-label': expanded ? grid.locale.collapseRow : grid.locale.expandRow,
                'aria-expanded': expanded,
                class: 'rounded p-0.5 hover:bg-dg-hover',
                onClick: (e: MouseEvent) => {
                  e.stopPropagation();
                  toggleGroupRow(row);
                },
              },
              [h(expanded ? IconChevronDown : IconChevronRight)],
            ),
            h('span', { class: 'truncate font-semibold' }, [
              groupColumnId ? `${grid.getLabel(groupColumnId)}: ` : '',
              isBlankGroupValue(groupValue)
                ? grid.locale.groupBlank
                : formatValue(groupValue, node ? undefined : row.original, groupColumnId ? grid.getColumnInfo(groupColumnId)?.meta : undefined, grid.locale.code),
            ]),
            h('span', { class: 'text-dg-muted' }, grid.locale.groupRowCount(count)),
          ]);
        } else if (column.id === SELECT_COLUMN_ID && grid.options.selectionMode === 'multiple') {
          const state = grid.selection.checkState(row.id);
          content = h(Checkbox, {
            disabled: !!node && !grid.serverGroups?.loadedRows(node.path).length,
            checked: state === 'checked',
            indeterminate: state === 'mixed',
            label: `${grid.locale.selectRow} ${String(groupValue ?? '')}`.trim(),
            onChange: (e: MouseEvent) =>
              grid.selection.toggle(
                row.id,
                grid.rows.findIndex((r) => r.id === row.id),
                e.shiftKey,
              ),
          });
        } else if (node) {
          const value = node.group.aggregates?.[column.id];
          content = value === undefined ? null : formatValue(value, undefined, column.columnDef.meta, grid.locale.code);
        } else if (column.columnDef.meta?.aggregation) {
          content = formatValue(getAggregatedValue(leaves, column), undefined, column.columnDef.meta, grid.locale.code);
        }
        return h(
          'div',
          {
            key: column.id,
            role: 'gridcell',
            'data-col-id': column.id,
            'data-focused': focusedColumn === column.id || undefined,
            tabindex: focusedColumn === column.id ? 0 : -1,
            onMousedown: (e: MouseEvent) => {
              if (e.button === 0 && column.id !== SELECT_COLUMN_ID) grid.table.setFocusedCell(row.id, column.id);
            },
            onContextmenu: (e: MouseEvent) => {
              if (!ui.props.cellContextMenu || column.id === SELECT_COLUMN_ID) return;
              e.preventDefault();
              grid.table.setFocusedCell(row.id, column.id);
              ui.openCellMenu({ rowId: row.id, columnId: column.id, anchor: e.currentTarget as HTMLElement });
            },
            class: `dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border bg-dg-header ${justify[isLabelCell ? 'left' : column.id === SELECT_COLUMN_ID ? 'center' : align]}`,
            style: { width: `${column.getSize()}px`, height: `${rowHeight}px` },
          },
          [content],
        );
      });
    };
  },
});
</script>

<script setup lang="ts">
import { computed } from 'vue';
import Row from '../../components/Body/Row.vue';

/** A group header row: expand toggle, group value, row count and aggregations. */
defineProps<{ row: GridRow<RowData>; index: number; start: number }>();
const ui = useGridUi();
const first = computed(() => ui.layout.displayColumns.find((c) => !c.id.startsWith('__'))?.id);
</script>

<template>
  <Row :row="row" :index="index" :start="start" :selected="false">
    <div v-if="ui.layout.start.length" class="sticky start-0 z-10 flex" :style="{ width: `${ui.layout.startWidth}px` }">
      <GroupCells :row="row" :columns="ui.layout.start" :first="first" />
    </div>
    <div class="flex" :style="{ width: `${ui.layout.centerWidth}px` }">
      <div aria-hidden="true" class="shrink-0 bg-dg-header" :style="{ width: `${ui.layout.centerOffset}px` }" />
      <GroupCells :row="row" :columns="ui.layout.visibleCenter" :first="first" />
    </div>
    <div v-if="ui.layout.end.length" class="sticky end-0 z-10 flex" :style="{ width: `${ui.layout.endWidth}px` }">
      <GroupCells :row="row" :columns="ui.layout.end" :first="first" />
    </div>
  </Row>
</template>
