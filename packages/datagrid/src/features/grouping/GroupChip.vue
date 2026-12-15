<script setup lang="ts">
import { computed, ref } from 'vue';
import { useSortable } from '@dnd-kit/vue/sortable';
import type { CollisionDetector } from '@dnd-kit/abstract';
import { useGridUi } from '../../components/GridContext';
import { IconClose } from '../../components/Icons';
import { SORTABLE_PLUGINS } from '../dnd/HeaderDndContext.vue';

/**
 * One group panel chip (React's `GroupChip` in `GroupPanel.tsx`; a component of its own here because `useSortable`
 * needs its own setup). The label is the drag handle; the remove button sits beside it, never inside it.
 */
const props = defineProps<{ id: string; index: number; chip: string; iconSize: number; collision: CollisionDetector }>();
const emit = defineEmits<{ remove: [] }>();

const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const label = computed(() => ui.grid.getLabel(props.id));
const el = ref<HTMLElement | null>(null);
const handle = ref<HTMLElement | null>(null);
const sortable = useSortable({
  id: () => props.id,
  index: () => props.index,
  group: 'group-panel',
  element: () => el.value,
  handle: () => handle.value,
  // Keyboard only: the default `OptimisticSortingPlugin` moves DOM nodes Vue renders (DECISIONS: column drag).
  plugins: SORTABLE_PLUGINS,
  // Function options are read as getters by `@dnd-kit/vue`, hence the wrapper.
  collisionDetector: () => props.collision,
});
const isDragging = computed(() => !!sortable.isDragging.value);
const isTarget = computed(() => !!sortable.isDropTarget.value && !isDragging.value);
</script>

<template>
  <span
    ref="el"
    :data-dg-group-chip="id"
    :class="`dg-group-chip inline-flex items-center rounded-full border ${chip} ${isDragging ? 'opacity-40' : ''} ${isTarget ? 'ring-2 ring-dg-accent' : ''}`"
  >
    <span v-if="index > 0" aria-hidden="true" class="text-dg-muted">›</span>
    <span ref="handle" role="button" tabindex="0" :aria-roledescription="t.groupChipRoleDescription" class="cursor-grab touch-none rounded-dg">
      {{ label }}
    </span>
    <button type="button" :aria-label="`${t.ungroup} ${label}`" class="rounded-full hover:text-dg-danger" @click="emit('remove')">
      <IconClose :width="iconSize" :height="iconSize" />
    </button>
  </span>
</template>
