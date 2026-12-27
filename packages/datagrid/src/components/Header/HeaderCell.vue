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
import { computed, ref } from 'vue';
import { FlexRender, type RowData } from '@tanstack/vue-table';
import { useSortable } from '@dnd-kit/vue/sortable';
import { closestCenter } from '@dnd-kit/collision';
import type { GridHeader } from '../../types';
import { useGridUi } from '../GridContext';
import HeaderMenu from './HeaderMenu.vue';
import RenameInput from './RenameInput.vue';
import Popover from '../Menu/Popover.vue';
import ColumnFilter from '../../features/filter/ColumnFilter.vue';
import ResizeHandle from '../../features/resize/ResizeHandle.vue';
import SortIndicator from '../../features/sort/SortIndicator.vue';
import { SORTABLE_PLUGINS, acceptsSibling } from '../../features/dnd/HeaderDndContext.vue';
import { IconFilter, IconMenu } from '../Icons';
import { isRenamable, isSystemColumn } from '../../core/columns';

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
// Spanning rows: grow upwards over the placeholders above (painted on top of them, as `relative` comes later).
const span = computed(() =>
  props.rowSpan > 1 ? { height: `${ui.headerHeight * props.rowSpan}px`, marginTop: `${-ui.headerHeight * (props.rowSpan - 1)}px` } : {},
);
const column = computed(() => props.header.column);
const id = computed(() => column.value.id);
const isGroup = computed(() => props.header.subHeaders.length > 0 || column.value.columns.length > 0);
const isSystem = computed(() => isSystemColumn(id.value));
const headerBg = computed(() => column.value.columnDef.meta?.headerBgColor);
const headerAlign = computed(() => ui.grid.actions.getAlign(id.value).headerAlign);
const label = computed(() => ui.grid.getLabel(id.value));
const el = ref<HTMLElement | null>(null);
const menuRef = ref<HTMLButtonElement | null>(null);
const filterRef = ref<HTMLButtonElement | null>(null);
const menuOpen = ref(false);
const filterOpen = computed(() => ui.filterOpenFor === id.value);
const renaming = ref(false);
const renamable = computed(() => isRenamable(ui.grid.getColumnInfo(id.value)));
const canRename = computed(() => !!ui.props.columnRenaming && renamable.value);
const renamed = computed(() => renamable.value && !!ui.grid.config.columnLabels?.[id.value]);
const startRename = () => (renaming.value = true);

// System columns never register, so dnd-kit adds no drag attributes to them (React doesn't spread them either).
const sortable = useSortable({
  id,
  index: () => props.header.index,
  group: () => props.parentId ?? 'root',
  element: () => (isSystem.value ? null : el.value),
  disabled: () => props.dragDisabled || isSystem.value,
  data: () => ({ parentId: props.parentId, kind: 'header' as const }),
  accept: () => acceptsSibling(props.parentId),
  // Function options are read as getters by `@dnd-kit/vue`, hence the wrapper. React's `siblingCollision`: the nearest sibling wins even when it sits in another header row (a group header
  // dragged towards a leaf that spans the rows below it).
  collisionDetector: () => closestCenter,
  plugins: SORTABLE_PLUGINS,
});
const isDragging = computed(() => !!sortable.isDragging.value);
const over = computed(() => !!sortable.isDropTarget.value && !isDragging.value);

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
  // dnd-kit's keyboard sensor owns the keys while a column is picked up (Enter drops it, not sorts).
  if (e.defaultPrevented || isDragging.value) return;
  if (e.key === 'F2' && canRename.value) {
    e.preventDefault();
    startRename();
  } else if (e.key === 'Enter' && canSort.value) {
    e.preventDefault();
    column.value.toggleSorting(undefined, e.shiftKey);
  } else if (e.key === 'ArrowDown' && e.altKey && canFilter.value) {
    e.preventDefault();
    ui.setFilterOpenFor(id.value);
  } else if ((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu') {
    e.preventDefault();
    menuOpen.value = true;
  }
};
const onContextMenu = (e: MouseEvent) => {
  if (isSystem.value) return;
  e.preventDefault();
  menuOpen.value = true;
};
const autosizeLeaves = () => ui.autosize(props.header.getLeafHeaders().map((h) => h.column.id));
</script>

<template>
  <div
    ref="el"
    role="columnheader"
    tabindex="0"
    :aria-roledescription="isSystem ? undefined : ui.grid.locale.columnHeaderRoleDescription"
    :aria-colindex="colIndex"
    :aria-colspan="isGroup ? header.colSpan : undefined"
    :aria-sort="ariaSort"
    :data-col-id="id"
    :data-header-group="isGroup || undefined"
    :class="`dg-cell group/header relative flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header text-dg-header-text select-none ${canSort ? 'cursor-pointer' : ''} ${over ? 'bg-dg-hover' : ''} ${ui.classNames.headerCell ?? ''}`"
    :style="{
      ...span,
      width: `${header.getSize()}px`,
      opacity: isDragging ? 0.5 : 1,
      fontWeight: 'var(--dg-header-font-weight)',
      // While a column is dragged over it, the hover colour marks the drop target.
      ...(headerBg && !over ? { backgroundColor: headerBg } : {}),
    }"
    @click="onClick"
    @keydown="onKeyDown"
    @contextmenu="onContextMenu"
  >
    <span v-if="over" aria-hidden="true" class="absolute inset-y-1 start-0 w-0.5 rounded bg-dg-accent" />
    <div :class="`flex min-w-0 flex-1 items-center gap-1 ${justify[headerAlign]}`">
      <RenameInput v-if="renaming" :id="id" @close="renaming = false" />
      <span v-else :class="`truncate ${textAlign[headerAlign]}`">
        <template v-if="renamed && !header.isPlaceholder">{{ label }}</template>
        <FlexRender v-else-if="!header.isPlaceholder" :header="header" />
      </span>
      <SortIndicator :direction="sorted" :index="column.getSortIndex()" :multi="ui.grid.config.sorting.length > 1" />
    </div>
    <span v-if="filtered" class="shrink-0 text-dg-accent" role="img" :aria-label="ui.grid.locale.activeFilters">
      <IconFilter fill="currentColor" :width="12" :height="12" />
    </span>
    <span
      v-if="!renaming && (canFilter || !isSystem)"
      :class="`absolute inset-y-0 end-1.5 flex items-center gap-0.5 bg-dg-header ps-1 opacity-0 group-hover/header:opacity-100 focus-within:opacity-100 ${menuOpen || filterOpen ? 'opacity-100' : ''}`"
      :style="headerBg ? { backgroundColor: headerBg } : undefined"
    >
      <button
        v-if="canFilter"
        ref="filterRef"
        type="button"
        :aria-label="`${ui.grid.locale.filter} ${label}`"
        aria-haspopup="dialog"
        :aria-expanded="filterOpen"
        :class="`rounded p-0.5 hover:bg-dg-hover ${filtered ? 'text-dg-accent' : 'text-dg-muted'}`"
        @pointerdown.stop
        @keydown.stop
        @click.stop="ui.setFilterOpenFor(filterOpen ? null : id)"
      >
        <IconFilter :fill="filtered ? 'currentColor' : 'none'" />
      </button>
      <button
        v-if="!isSystem"
        ref="menuRef"
        type="button"
        :aria-label="ui.grid.locale.columnMenu(label)"
        aria-haspopup="menu"
        :aria-expanded="menuOpen"
        class="rounded p-0.5 text-dg-muted hover:bg-dg-hover"
        @pointerdown.stop
        @keydown.stop
        @click.stop="menuOpen = !menuOpen"
      >
        <IconMenu />
      </button>
    </span>
    <ResizeHandle
      v-if="column.getCanResize() && !isSystem"
      :header="header"
      :label="ui.grid.locale.resizeColumn(label)"
      @autosize="autosizeLeaves"
    />
    <Popover
      v-if="filterOpen"
      open
      :anchor="filterRef"
      :container="ui.portal"
      :label="`${ui.grid.locale.filter} ${label}`"
      @close="ui.setFilterOpenFor(null)"
    >
      <ColumnFilter :column="column" />
    </Popover>
    <HeaderMenu v-if="menuOpen" :column="column" :is-group="isGroup" :anchor="menuRef" open :rename="canRename ? startRename : undefined" @close="menuOpen = false" />
  </div>
</template>
