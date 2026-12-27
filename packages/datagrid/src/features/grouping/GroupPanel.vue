<script lang="ts">
export const GROUP_PANEL_ID = '__group_panel__';

/** Class strings and icon sizes for each `groupPanelSize`; `small` is the original look. */
const SIZES = {
  small: { text: 'text-xs', chip: 'gap-1 px-2 py-0.5', button: 'px-1.5 py-0.5', icon: 12, lead: 14 },
  medium: { text: 'text-sm', chip: 'gap-1.5 px-2.5 py-1', button: 'px-2 py-1', icon: 14, lead: 16 },
  large: { text: 'text-base', chip: 'gap-1.5 px-3 py-1.5', button: 'px-2.5 py-1.5', icon: 16, lead: 18 },
} as const;
</script>

<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import { DragDropProvider, DragOverlay, KeyboardSensor, PointerSensor, useDroppable } from '@dnd-kit/vue';
import { Accessibility, PointerActivationConstraints, defaultPreset, type DragDropManager, type DragEndEvent } from '@dnd-kit/dom';
import { closestCenter } from '@dnd-kit/collision';
import type { CollisionDetector } from '@dnd-kit/abstract';
import { useGridUi } from '../../components/GridContext';
import { IconClose, IconGroup } from '../../components/Icons';
import GroupChip from './GroupChip.vue';
import { useDndInstructions } from '../dnd/dndInstructions';

/**
 * "Group by" drop zone: drag a header here (it lands where it's dropped among the chips), or use the header menu.
 * Chips are sortable in their own drag context, by pointer or keyboard; one let go outside the panel is ungrouped.
 */
const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const grouping = computed(() => ui.grid.config.grouping ?? []);
const size = computed(() => ui.props.groupPanelSize ?? 'small');
const s = computed(() => SIZES[size.value]);
const el = ref<HTMLElement | null>(null);
// Registers with the header drag context: this component's setup runs outside the chips' own provider.
const { isDropTarget } = useDroppable({ id: GROUP_PANEL_ID, element: el, data: { target: 'group-panel' } });

const activeId = shallowRef<string | null>(null);
const outside = shallowRef(false);

type Operation = DragDropManager['dragOperation'];
const centre = (op: Pick<Operation, 'shape' | 'position'>) => op.shape?.current.center ?? op.position.current;
function inside(point: { x: number; y: number }) {
  const box = el.value?.getBoundingClientRect();
  return !box || (point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom);
}
const isOutside = (op: Pick<Operation, 'shape' | 'position'>) => !inside(centre(op));
// Outside the panel nothing is under the chip, so letting go removes it.
const collision: CollisionDetector = (input) => (isOutside(input.dragOperation) ? null : closestCenter(input));

const remove = (id: string) => ui.grid.actions.setGrouping(grouping.value.filter((g) => g !== id));
const label = (id: unknown) => ui.grid.getLabel(String(id));
const position = (id: unknown) => grouping.value.indexOf(String(id)) + 1;

const sensors = [
  PointerSensor.configure({ activationConstraints: [new PointerActivationConstraints.Distance({ value: 6 })] }),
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

const instructions = useDndInstructions(() => t.value.groupChipInstructions);
type OperationEvent = { operation: Operation };
const plugins = [
  ...defaultPreset.plugins.filter((p) => p !== Accessibility),
  Accessibility.configure({
    announcements: {
      dragstart: ({ operation }: OperationEvent) => t.value.groupChipPickedUp(label(operation.source?.id)),
      dragmove: ({ operation }: OperationEvent) => (isOutside(operation) ? t.value.groupChipOutside(label(operation.source?.id)) : undefined),
      dragover: ({ operation }: OperationEvent) =>
        operation.target ? t.value.groupChipMoved(label(operation.source?.id), position(operation.target.id), grouping.value.length) : undefined,
      dragend: ({ operation, canceled }: OperationEvent & { canceled: boolean }) => {
        const name = label(operation.source?.id);
        if (canceled) return t.value.groupChipCancelled(name);
        if (isOutside(operation)) return t.value.groupChipRemoved(name);
        return operation.target ? t.value.groupChipDropped(name, position(operation.target.id), grouping.value.length) : t.value.groupChipCancelled(name);
      },
    },
    ...instructions,
  }),
];

const onDragEnd = (e: DragEndEvent) => {
  activeId.value = null;
  outside.value = false;
  const { source, target } = e.operation;
  if (e.canceled || !source) return;
  const id = String(source.id);
  if (isOutside(e.operation)) return remove(id);
  if (!target || target.id === source.id) return;
  const next = grouping.value.filter((g) => g !== id);
  next.splice(grouping.value.indexOf(String(target.id)), 0, id);
  ui.grid.actions.setGrouping(next);
};
</script>

<template>
  <div
    ref="el"
    role="region"
    :aria-label="t.groupBy"
    data-dg-group-panel=""
    :data-dg-size="size"
    :style="{ minHeight: `${ui.props.groupPanelHeight ?? 40}px` }"
    :class="`flex flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 ${s.text} ${isDropTarget ? 'bg-dg-range' : ''}`"
  >
    <IconGroup aria-hidden="true" :width="s.lead" :height="s.lead" class="shrink-0 text-dg-muted" />
    <span v-if="grouping.length === 0" class="text-dg-muted">{{ t.groupPanelPlaceholder }}</span>
    <DragDropProvider
      :sensors="sensors"
      :plugins="plugins"
      @drag-start="(e) => (activeId = e.operation.source ? String(e.operation.source.id) : null)"
      @drag-move="(e) => (outside = isOutside(e.operation))"
      @drag-end="onDragEnd"
    >
      <GroupChip
        v-for="(id, i) in grouping"
        :key="id"
        :id="id"
        :index="i"
        :chip="s.chip"
        :icon-size="s.icon"
        :collision="collision"
        @remove="remove(id)"
      />
      <DragOverlay :drop-animation="null">
        <span
          v-if="activeId"
          data-dg-group-chip-preview=""
          :class="`inline-flex items-center rounded-full border bg-dg-menu shadow-dg-menu ${s.chip} ${s.text} ${outside ? 'border-dg-danger text-dg-danger' : 'border-dg-border text-dg-text'}`"
        >
          <IconClose v-if="outside" aria-hidden="true" :width="s.icon" :height="s.icon" />
          {{ ui.grid.getLabel(activeId) }}
        </span>
      </DragOverlay>
    </DragDropProvider>
    <span v-if="grouping.length" class="ms-auto flex gap-1">
      <button type="button" :class="`rounded-dg hover:bg-dg-hover ${s.button}`" @click="ui.grid.table.toggleAllRowsExpanded(true)">{{ t.expandAll }}</button>
      <button type="button" :class="`rounded-dg hover:bg-dg-hover ${s.button}`" @click="ui.grid.table.toggleAllRowsExpanded(false)">{{ t.collapseAll }}</button>
    </span>
  </div>
</template>
