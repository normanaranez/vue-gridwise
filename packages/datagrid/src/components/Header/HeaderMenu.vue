<script lang="ts">
import { computed, h, type ComputedRef } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { ContextMenuItem, GridColumn } from '../../types';
import { useGridUi } from '../GridContext';
import type { MenuEntry } from '../Menu/Menu.vue';
import { getLeafIds, TREE_COLUMN_ID } from '@gridwise/core';
import {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
  IconArrowDown,
  IconArrowUp,
  IconClose,
  IconColumns,
  IconFilter,
  IconPin,
} from '../Icons';

/** Builds the header menu entries for a column, honouring its `meta` flags. `rename` adds **Rename column**. */
export function useHeaderMenuItems(
  column: () => GridColumn<RowData>,
  isGroup: () => boolean,
  rename: () => (() => void) | undefined = () => undefined,
): ComputedRef<MenuEntry[]> {
  const ui = useGridUi();
  return computed(() => {
    const { grid, formatHotkey } = ui;
    const t = grid.locale;
    const col = column();
    const group = isGroup();
    const meta = col.columnDef.meta ?? {};
    const id = col.id;
    const sorted = col.getIsSorted();
    const pinSide = grid.actions.getPinSide(id);
    const align = grid.actions.getAlign(id);
    const node = grid.columnIndex.get(id);
    const leafIds = node ? getLeafIds(node) : [id];
    const items: MenuEntry[] = [];

    if (!group && col.getCanSort()) {
      items.push(
        { id: 'sortAsc', label: t.sortAscending, icon: h(IconArrowUp), checked: sorted === 'asc', onSelect: () => col.toggleSorting(false) },
        { id: 'sortDesc', label: t.sortDescending, icon: h(IconArrowDown), checked: sorted === 'desc', onSelect: () => col.toggleSorting(true) },
        { id: 'sortClear', label: t.clearSort, disabled: !sorted, onSelect: () => col.clearSorting() },
      );
    }
    if (!group && col.getCanFilter()) {
      items.push({
        id: 'filter',
        label: t.filter,
        icon: h(IconFilter),
        shortcut: formatHotkey('openFilter'),
        separatorBefore: items.length > 0,
        onSelect: () => ui.setFilterOpenFor(id),
      });
    }
    if (meta.pinnable !== false) {
      items.push(
        { id: 'pinLeft', label: t.pinLeft, icon: h(IconPin), checked: pinSide === 'left', shortcut: formatHotkey('cyclePin'), separatorBefore: true, onSelect: () => grid.actions.pinColumn(id, 'left') },
        { id: 'pinRight', label: t.pinRight, checked: pinSide === 'right', onSelect: () => grid.actions.pinColumn(id, 'right') },
        { id: 'unpin', label: t.unpin, disabled: !pinSide, onSelect: () => grid.actions.pinColumn(id, false) },
      );
    }
    const onRename = rename();
    if (onRename) {
      items.push({ id: 'rename', label: t.renameColumn, shortcut: 'F2', separatorBefore: items.length > 0, onSelect: onRename });
    }
    const target = group ? 'header' : 'cell';
    const current = group ? align.headerAlign : align.align;
    items.push(
      { id: 'alignLeft', label: t.alignLeft, icon: h(IconAlignLeft), checked: current === 'left', shortcut: formatHotkey('alignLeft'), separatorBefore: true, onSelect: () => grid.actions.setAlign(id, target, 'left') },
      { id: 'alignCenter', label: t.alignCenter, icon: h(IconAlignCenter), checked: current === 'center', shortcut: formatHotkey('alignCenter'), onSelect: () => grid.actions.setAlign(id, target, 'center') },
      { id: 'alignRight', label: t.alignRight, icon: h(IconAlignRight), checked: current === 'right', shortcut: formatHotkey('alignRight'), onSelect: () => grid.actions.setAlign(id, target, 'right') },
    );
    if (meta.resizable !== false) {
      items.push(
        { id: 'autosize', label: t.autosizeColumn, icon: h(IconColumns), separatorBefore: true, onSelect: () => ui.autosize(leafIds) },
        { id: 'autosizeAll', label: t.autosizeAll, onSelect: () => ui.autosize() },
        { id: 'sizeColumnsToFit', label: t.sizeColumnsToFit, onSelect: () => ui.sizeColumnsToFit() },
      );
    }
    if (!group && ui.props.showGroupPanel && grid.groupingEnabled) {
      const grouped = (grid.config.grouping ?? []).includes(id);
      items.push({
        id: 'group',
        label: grouped ? t.ungroup : t.groupBy,
        onSelect: () =>
          grid.actions.setGrouping(
            grouped ? (grid.config.grouping ?? []).filter((g) => g !== id) : [...(grid.config.grouping ?? []), id],
          ),
      });
    }
    if (meta.hideable !== false) {
      items.push({ id: 'hide', label: t.hideColumn, icon: h(IconClose), separatorBefore: true, onSelect: () => grid.actions.setVisibility([id], false) });
    }
    const tree = grid.tree;
    if (tree && id === TREE_COLUMN_ID) {
      items.push(
        { id: 'expandAll', label: t.expandAll, separatorBefore: true, onSelect: tree.expandAll },
        { id: 'collapseAll', label: t.collapseAll, onSelect: tree.collapseAll },
      );
    }
    items.push(
      { id: 'reset', label: t.resetColumn, separatorBefore: meta.hideable === false, onSelect: () => grid.actions.resetColumn(id) },
      { id: 'resetAll', label: t.resetColumns, onSelect: () => grid.actions.resetColumns() },
    );

    const custom = ui.getContextMenuItems;
    if (!custom) return items;
    const defaults: ContextMenuItem[] = items.map((i) => ({
      id: i.id,
      label: i.label,
      onSelect: i.onSelect,
      ...(i.disabled ? { disabled: i.disabled } : {}),
      ...(i.shortcut ? { shortcut: i.shortcut } : {}),
      ...(i.separatorBefore ? { separatorBefore: i.separatorBefore } : {}),
    }));
    return custom({ kind: 'header', columnId: id, defaultItems: defaults }).map((i) => {
      const original = items.find((x) => x.id === i.id);
      return { ...original, ...i };
    });
  });
}
</script>

<script setup lang="ts">
import Menu from '../Menu/Menu.vue';

const props = defineProps<{
  column: GridColumn<RowData>;
  isGroup: boolean;
  anchor: HTMLElement | null;
  open: boolean;
  /** Starts renaming the column; left out when it can't be renamed. */
  rename: (() => void) | undefined;
}>();
const emit = defineEmits<{ close: [] }>();
const ui = useGridUi();
const items = useHeaderMenuItems(
  () => props.column,
  () => props.isGroup,
  () => props.rename,
);
</script>

<template>
  <Menu
    :open="open"
    :anchor="anchor"
    :container="ui.portal"
    :items="items"
    :label="ui.grid.locale.columnMenu(ui.grid.getLabel(column.id))"
    placement="bottom-end"
    @close="emit('close')"
  />
</template>
