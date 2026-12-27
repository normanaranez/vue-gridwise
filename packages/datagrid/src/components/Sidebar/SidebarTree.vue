<script lang="ts">
import { computed, defineComponent, h, ref, type Component, type PropType, type VNode } from 'vue';
import { useSortable } from '@dnd-kit/vue/sortable';
import { closestCenter } from '@dnd-kit/collision';
import type { Align, PinSide } from '../../types';
import { useGridUi } from '../GridContext';
import { getLeafIds, toSearchText, type ColumnNode } from '@gridwise/core';
import { SORTABLE_PLUGINS, acceptsSibling } from '../../features/dnd/HeaderDndContext.vue';
import { syncChecked } from '../../features/selection/SelectionColumn';
import { IconAlignCenter, IconAlignLeft, IconAlignRight, IconGrip, IconGroup } from '../Icons';

const TriStateCheckbox = defineComponent({
  name: 'DgTriStateCheckbox',
  props: {
    checked: { type: Boolean, required: true },
    indeterminate: { type: Boolean, required: true },
    label: { type: String, required: true },
    disabled: { type: Boolean, default: false },
  },
  emits: { change: () => true },
  setup(props, { emit }) {
    return () =>
      h('input', {
        type: 'checkbox',
        class: 'size-4 accent-[var(--dg-accent)]',
        'aria-label': props.label,
        checked: props.checked,
        indeterminate: props.indeterminate,
        disabled: props.disabled,
        'aria-checked': props.indeterminate ? 'mixed' : String(props.checked),
        // Controlled like React's: `checked` follows the column visibility (see `syncChecked`).
        onClick: (e: MouseEvent) => {
          emit('change');
          syncChecked(e.target as HTMLInputElement, () => props);
        },
      });
  },
});

const alignIcons: Record<Align, typeof IconAlignLeft> = { left: IconAlignLeft, center: IconAlignCenter, right: IconAlignRight };

// The item and level components render each other, so their types are written out (TS can't infer a cycle).
const TreeItem: Component = defineComponent({
  name: 'DgSidebarTreeItem',
  props: {
    node: { type: Object as PropType<ColumnNode>, required: true },
    index: { type: Number, required: true },
    dragDisabled: { type: Boolean, required: true },
  },
  setup(props): () => VNode {
    const ui = useGridUi();
    const el = ref<HTMLElement | null>(null);
    const grip = ref<HTMLElement | null>(null);
    const disabled = computed(() => props.dragDisabled || !ui.grid.actions.canMoveColumn(props.node.id));
    const sortable = useSortable({
      id: () => props.node.id,
      index: () => props.index,
      group: () => `sidebar:${props.node.parentId ?? 'root'}`,
      element: el,
      handle: grip,
      disabled,
      data: () => ({ parentId: props.node.parentId, kind: 'sidebar' as const }),
      accept: () => acceptsSibling(props.node.parentId),
      collisionDetector: () => closestCenter,
      plugins: SORTABLE_PLUGINS,
    });

    return (): VNode => {
      const { grid } = ui;
      const node = props.node;
      const t = grid.locale;
      const meta = grid.getColumnInfo(node.id)?.meta ?? {};
      const label = grid.getLabel(node.id);
      const leaves = getLeafIds(node);
      const visibleCount = leaves.filter((id) => grid.config.columnVisibility[id] !== false).length;
      const isGroup = node.children.length > 0;
      const pinSide = grid.actions.getPinSide(node.id);
      const align = grid.actions.getAlign(node.id);
      const alignTarget = isGroup ? 'header' : 'cell';
      const currentAlign = isGroup ? align.headerAlign : align.align;
      const grouping = grid.config.grouping ?? [];
      const groupedIndex = grouping.indexOf(node.id);
      const isDragging = !!sortable.isDragging.value;
      const isOver = !!sortable.isDropTarget.value && !isDragging;
      const groupLabel = groupedIndex >= 0 ? `${t.ungroup} ${label}` : t.groupByColumn(label);

      return h('li', { ref: el, style: { opacity: isDragging ? 0.5 : 1 }, class: 'flex flex-col', 'aria-label': label }, [
        h('div', { class: `flex items-center gap-1.5 rounded-dg px-1 py-1 hover:bg-dg-hover ${isOver ? 'ring-1 ring-dg-accent' : ''}` }, [
          h(
            'button',
            {
              ref: grip,
              type: 'button',
              class: 'cursor-grab rounded p-0.5 text-dg-muted disabled:cursor-default disabled:opacity-30',
              'aria-label': t.dragColumn(label),
              'aria-roledescription': t.columnItemRoleDescription,
              disabled: disabled.value,
            },
            [h(IconGrip)],
          ),
          h(TriStateCheckbox, {
            label: t.showColumn(label),
            checked: visibleCount === leaves.length,
            indeterminate: visibleCount > 0 && visibleCount < leaves.length,
            disabled: meta.hideable === false,
            onChange: () => grid.actions.setVisibility([node.id], visibleCount !== leaves.length),
          }),
          h('span', { class: `flex-1 truncate ${isGroup ? 'font-semibold' : ''}` }, label),
          node.parentId === null && meta.pinnable !== false
            ? h(
                'select',
                {
                  'aria-label': `${t.pin} ${label}`,
                  class: 'h-6 rounded-dg border border-dg-input-border bg-dg-input px-1 text-xs',
                  // Longer texts in other languages would squeeze the column's name out.
                  style: { maxWidth: '96px' },
                  value: pinSide || '',
                  onChange: (e: Event) => grid.actions.pinColumn(node.id, ((e.target as HTMLSelectElement).value || false) as PinSide | false),
                },
                [h('option', { value: '' }, t.unpin), h('option', { value: 'left' }, t.pinLeft), h('option', { value: 'right' }, t.pinRight)],
              )
            : null,
          !isGroup && grid.groupingEnabled && ui.props.showGroupPanel
            ? h(
                'button',
                {
                  type: 'button',
                  'aria-label': groupLabel,
                  'aria-pressed': groupedIndex >= 0,
                  title: groupLabel,
                  onClick: () => grid.actions.setGrouping(groupedIndex >= 0 ? grouping.filter((g) => g !== node.id) : [...grouping, node.id]),
                  class: `rounded p-0.5 ${groupedIndex >= 0 ? 'text-dg-accent' : 'text-dg-muted'}`,
                },
                [h(IconGroup)],
              )
            : null,
          h(
            'div',
            { role: 'radiogroup', 'aria-label': `${isGroup ? t.headerAlignment : t.cellAlignment} ${label}`, class: 'flex' },
            (['left', 'center', 'right'] as const).map((a) =>
              h(
                'button',
                {
                  key: a,
                  type: 'button',
                  role: 'radio',
                  'aria-checked': currentAlign === a,
                  'aria-label': a === 'left' ? t.alignLeft : a === 'center' ? t.alignCenter : t.alignRight,
                  onClick: () => grid.actions.setAlign(node.id, alignTarget, a),
                  class: `rounded p-0.5 ${currentAlign === a ? 'text-dg-accent' : 'text-dg-muted'}`,
                },
                [h(alignIcons[a])],
              ),
            ),
          ),
        ]),
        isGroup ? h(TreeLevel, { nodes: node.children, parentId: node.id, dragDisabled: props.dragDisabled }) : null,
      ]);
    };
  },
});

const TreeLevel: Component = defineComponent({
  name: 'DgSidebarTreeLevel',
  props: {
    nodes: { type: Array as PropType<ColumnNode[]>, required: true },
    parentId: { type: String as PropType<string | null>, default: null },
    dragDisabled: { type: Boolean, required: true },
  },
  setup(props): () => VNode {
    return (): VNode =>
      h(
        'ul',
        { class: props.parentId ? 'ms-5 border-s border-dg-border ps-1' : '', role: 'group' },
        props.nodes.map((n, i) => h(TreeItem, { key: n.id, node: n, index: i, dragDisabled: props.dragDisabled })),
      );
  },
});

export function filterTree(nodes: ColumnNode[], match: (id: string) => boolean): ColumnNode[] {
  return nodes.flatMap((n) => {
    const children = filterTree(n.children, match);
    return match(n.id) || children.length ? [{ ...n, children: match(n.id) ? n.children : children }] : [];
  });
}
</script>

<script setup lang="ts">
import ColumnDndContext from '../../features/dnd/HeaderDndContext.vue';

/** Column tree with visibility, pinning, alignment and drag-to-reorder (same rules as the header). */
const props = defineProps<{ search: string }>();
const ui = useGridUi();
const q = computed(() => toSearchText(props.search.trim()));
const nodes = computed(() =>
  q.value ? filterTree(ui.grid.columnTree, (id) => toSearchText(ui.grid.getLabel(id)).includes(q.value)) : ui.grid.columnTree,
);
</script>

<template>
  <ColumnDndContext axis="vertical" :on-move="ui.grid.actions.moveColumn" :get-label="ui.grid.getLabel">
    <TreeLevel :nodes="nodes" :parent-id="null" :drag-disabled="!!q" />
  </ColumnDndContext>
</template>
