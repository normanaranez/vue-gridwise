<script lang="ts">
import { SortableKeyboardPlugin } from '@dnd-kit/dom/sortable';

/** Where a dragged item was let go, for drop zones that care where (the group panel). */
export interface DropRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ColumnDragData {
  parentId: string | null;
  kind: 'header' | 'sidebar';
}

/** The drag data of a column (header or sidebar item); `null` for other draggables and drop targets (the group-by panel). */
export function getDragData(data: unknown): ColumnDragData | null {
  if (typeof data !== 'object' || data === null || !('parentId' in data)) return null;
  return data as ColumnDragData;
}

/** Same-parent rule: a column is a drop target only for its siblings, so a wide group header snaps to a sibling. */
export function acceptsSibling(parentId: string | null) {
  return (source: { data: unknown }) => {
    const d = getDragData(source.data);
    return d !== null && d.parentId === parentId;
  };
}

/**
 * Each sortable's plugins. Its default adds `OptimisticSortingPlugin`, which moves DOM nodes that Vue renders (even
 * into another header row) and retargets the drop at the dragged column. React drops on the hovered column, so only
 * the keyboard plugin is kept (DECISIONS: column drag).
 */
export const SORTABLE_PLUGINS = [SortableKeyboardPlugin];
</script>

<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { DragDropProvider, DragOverlay, KeyboardSensor, PointerSensor } from '@dnd-kit/vue';
import { Accessibility, PointerActivationConstraints, defaultPreset, type DragDropManager } from '@dnd-kit/dom';
import { RestrictToHorizontalAxis, RestrictToVerticalAxis } from '@dnd-kit/abstract/modifiers';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/dom';
import { useGridUi } from '../../components/GridContext';
import { useDndInstructions } from './dndInstructions';

/**
 * dnd-kit context for reordering columns. `onMove` applies the move rules and returns false when a drop is not
 * allowed; the screen-reader announcement then says the move was cancelled.
 */
const props = defineProps<{
  onMove: (activeId: string, overId: string, dropRect?: DropRect | null) => boolean;
  getLabel: (id: string) => string;
  axis: 'horizontal' | 'vertical' | 'free';
}>();

const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const instructions = useDndInstructions(() => t.value.columnDragInstructions);
const activeId = shallowRef<string | null>(null);
const label = (id: unknown) => props.getLabel(String(id));

const sensors = [
  PointerSensor.configure({ activationConstraints: [new PointerActivationConstraints.Distance({ value: 6 })] }),
  // Enter is reserved for sorting on headers; Space picks a column up.
  KeyboardSensor.configure({
    keyboardCodes: {
      start: ['Space'],
      cancel: ['Escape'],
      end: ['Space', 'Enter'],
      up: ['ArrowUp'],
      down: ['ArrowDown'],
      left: ['ArrowLeft'],
      right: ['ArrowRight'],
    },
  }),
];

type OperationEvent = { operation: DragDropManager['dragOperation'] };
const sameParent = (a: unknown, b: unknown) => {
  const da = getDragData(a);
  const db = getDragData(b);
  return !!da && !!db && da.parentId === db.parentId;
};

const plugins = [
  ...defaultPreset.plugins.filter((p) => p !== Accessibility),
  Accessibility.configure({
    announcements: {
      dragstart: ({ operation }: OperationEvent) => t.value.columnDragPickedUp(label(operation.source?.id)),
      dragover: ({ operation }: OperationEvent) => {
        const { source, target } = operation;
        const name = label(source?.id);
        if (!target) return t.value.columnDragNoTarget(name);
        if (getDragData(target.data) === null) return t.value.columnDragOverGroupPanel(name);
        return sameParent(source?.data, target.data)
          ? t.value.columnDragOver(name, label(target.id))
          : t.value.columnDragOutsideGroup(name);
      },
      dragend: ({ operation, canceled }: OperationEvent & { canceled: boolean }) => {
        const name = label(operation.source?.id);
        if (canceled) return t.value.columnDragCancelled(name);
        if (!operation.target) return t.value.columnDropCancelled;
        if (getDragData(operation.target.data) === null) return t.value.columnDroppedOnGroupPanel(name);
        return t.value.columnDropped(name, label(operation.target.id));
      },
    },
    ...instructions,
  }),
];


const modifiers = computed(() =>
  props.axis === 'free' ? [] : [props.axis === 'horizontal' ? RestrictToHorizontalAxis : RestrictToVerticalAxis],
);

const onDragStart = (e: DragStartEvent) => {
  activeId.value = e.operation.source ? String(e.operation.source.id) : null;
};
const onDragEnd = (e: DragEndEvent) => {
  activeId.value = null;
  const { source, target } = e.operation;
  if (e.canceled || !source || !target || source.id === target.id) return;
  props.onMove(String(source.id), String(target.id), e.operation.shape?.current.boundingRectangle ?? null);
};
</script>

<template>
  <DragDropProvider :sensors="sensors" :plugins="plugins" :modifiers="modifiers" @drag-start="onDragStart" @drag-end="onDragEnd">
    <slot />
    <DragOverlay :drop-animation="null">
      <div v-if="activeId" class="rounded-dg bg-dg-menu px-3 py-1.5 font-semibold text-dg-text shadow-dg-menu">
        {{ getLabel(activeId) }}
      </div>
    </DragOverlay>
  </DragDropProvider>
</template>
