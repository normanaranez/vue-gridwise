<script lang="ts">
import type { GridColumnMeta } from '../../types';
import { getFilterType } from '../filter/ColumnFilter.vue';
import { toDayKey, toText, type ColumnFilterValue } from '../filter/filterFns';

export interface CellMenuTarget {
  rowId: string;
  columnId: string;
  anchor: HTMLElement;
}

/** The equals filter for one cell value, in the shape of the column's filter. */
function equalsFilter(value: unknown, meta: GridColumnMeta | undefined): ColumnFilterValue | undefined {
  const type = getFilterType(meta);
  if (type === 'set') return { kind: 'set', values: [toText(value)] };
  if (type === 'number') return typeof value === 'number' && Number.isFinite(value) ? { kind: 'number', op: 'equals', value } : undefined;
  if (type === 'date') {
    const day = toDayKey(value);
    return day ? { kind: 'date', op: 'on', value: day } : undefined;
  }
  return { kind: 'text', op: 'equals', value: toText(value) };
}
</script>

<script setup lang="ts">
import { computed, h } from 'vue';
import type { ContextMenuItem } from '../../types';
import { useGridUi } from '../../components/GridContext';
import Menu, { type MenuEntry } from '../../components/Menu/Menu.vue';
import { IconColumns, IconDownload, IconPin } from '../../components/Icons';
import { formatValue } from '../../core/format';
import { isServerNode } from '../grouping/serverGroups';
import { getCopyValue } from '../export/buildExportTable';
import { toTsv, writeClipboard } from '../range/clipboard';

/** The grid's right-click menu on a cell (`cellContextMenu`). */
const props = defineProps<{ target: CellMenuTarget }>();
const emit = defineEmits<{ close: [] }>();
const ui = useGridUi();

const model = computed(() => {
  const { grid } = ui;
  const t = grid.locale;
  const target = props.target;
  const row = grid.table.getRow(target.rowId, true);
  const column = grid.table.getColumn(target.columnId);
  if (!row || !column) return null;
  const id = column.id;
  const meta = column.columnDef.meta;
  const value = row.getValue(id);
  const label = grid.getLabel(id);
  const isData = !grid.isGroupRow(row) && !isServerNode(row.original);
  // Inside a selected range, Copy takes the whole range; anywhere else, just this cell.
  const inRange = target.anchor.hasAttribute('data-range') && grid.table.getSelectedCellCount() > 1;
  const copy = (withHeaders: boolean) => {
    if (inRange) return void ui.copyRange(withHeaders);
    // A group row's cell shows a label and a count, not a column value: copy what it shows.
    const text = isData ? getCopyValue(value, row.original, meta) : (target.anchor.textContent ?? '');
    void writeClipboard(toTsv(withHeaders ? [[label], [text]] : [[text]]));
  };

  const items: MenuEntry[] = [
    { id: 'copy', label: t.copy, onSelect: () => copy(false) },
    { id: 'copyWithHeaders', label: t.copyWithHeaders, onSelect: () => copy(true) },
  ];
  const filter = isData && column.getCanFilter() && value !== null && value !== undefined && value !== '' ? equalsFilter(value, meta) : undefined;
  if (filter) {
    const shown = formatValue(value, row.original, meta, t.code);
    items.push({ id: 'filterByValue', label: t.filterByValue(shown), separatorBefore: true, onSelect: () => grid.actions.setColumnFilter(id, filter) });
  }
  if (meta?.pinnable !== false) {
    const side = grid.actions.getPinSide(id);
    items.push(
      { id: 'pinLeft', label: t.pinLeft, icon: h(IconPin), checked: side === 'left', separatorBefore: true, onSelect: () => grid.actions.pinColumn(id, 'left') },
      { id: 'pinRight', label: t.pinRight, checked: side === 'right', onSelect: () => grid.actions.pinColumn(id, 'right') },
      { id: 'unpin', label: t.unpin, disabled: !side, onSelect: () => grid.actions.pinColumn(id, false) },
    );
  }
  if (meta?.resizable !== false) {
    items.push({ id: 'autosize', label: t.autosizeColumn, icon: h(IconColumns), separatorBefore: meta?.pinnable === false, onSelect: () => ui.autosize([id]) });
  }
  items.push(
    { id: 'exportCsv', label: t.exportCsv, icon: h(IconDownload), separatorBefore: true, onSelect: () => void ui.exportData({ format: 'csv' }) },
    { id: 'exportExcel', label: t.exportExcel, onSelect: () => void ui.exportData({ format: 'xlsx' }) },
  );

  const custom = ui.getContextMenuItems;
  const shownItems = custom
    ? custom({
        kind: 'cell',
        columnId: id,
        row,
        value,
        defaultItems: items.map(
          (i): ContextMenuItem => ({
            id: i.id,
            label: i.label,
            onSelect: i.onSelect,
            ...(i.disabled ? { disabled: i.disabled } : {}),
            ...(i.separatorBefore ? { separatorBefore: i.separatorBefore } : {}),
          }),
        ),
      }).map((i) => ({ ...items.find((x) => x.id === i.id), ...i }))
    : items;
  return {
    items: shownItems,
    label: `${label}: ${isData ? formatValue(value, row.original, meta, t.code) : (target.anchor.textContent ?? '')}`,
  };
});
</script>

<template>
  <Menu v-if="model" open :anchor="target.anchor" :container="ui.portal" :items="model.items" :label="model.label" @close="emit('close')" />
</template>
