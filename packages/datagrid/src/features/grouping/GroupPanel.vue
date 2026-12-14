<script lang="ts">
export const GROUP_PANEL_ID = '__group_panel__';
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useDroppable } from '@dnd-kit/vue';
import { useGridUi } from '../../components/GridContext';
import { IconClose } from '../../components/Icons';

/** "Group by" drop zone: drag a header here, or use the header menu. */
const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const grouping = computed(() => ui.grid.config.grouping ?? []);
const el = ref<HTMLElement | null>(null);
const { isDropTarget } = useDroppable({ id: GROUP_PANEL_ID, element: el, data: { target: 'group-panel' } });
</script>

<template>
  <div
    ref="el"
    role="region"
    :aria-label="t.groupBy"
    :class="`flex min-h-10 flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 text-xs ${isDropTarget ? 'bg-dg-range' : ''}`"
  >
    <span v-if="grouping.length === 0" class="text-dg-muted">{{ t.groupPanelPlaceholder }}</span>
    <span v-for="(id, i) in grouping" :key="id" class="inline-flex items-center gap-1 rounded-full border border-dg-border bg-dg-header px-2 py-0.5">
      <span v-if="i > 0" aria-hidden="true" class="text-dg-muted">›</span>
      {{ ui.grid.getLabel(id) }}
      <button
        type="button"
        :aria-label="`${t.ungroup} ${ui.grid.getLabel(id)}`"
        class="rounded-full hover:text-dg-danger"
        @click="ui.grid.actions.setGrouping(grouping.filter((g) => g !== id))"
      >
        <IconClose :width="12" :height="12" />
      </button>
    </span>
    <span v-if="grouping.length" class="ms-auto flex gap-1">
      <button type="button" class="rounded-dg px-1.5 py-0.5 hover:bg-dg-hover" @click="ui.grid.table.toggleAllRowsExpanded(true)">{{ t.expandAll }}</button>
      <button type="button" class="rounded-dg px-1.5 py-0.5 hover:bg-dg-hover" @click="ui.grid.table.toggleAllRowsExpanded(false)">{{ t.collapseAll }}</button>
    </span>
  </div>
</template>
