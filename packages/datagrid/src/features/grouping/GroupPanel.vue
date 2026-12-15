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
import { computed, ref } from 'vue';
import { useDroppable } from '@dnd-kit/vue';
import { useGridUi } from '../../components/GridContext';
import { IconClose, IconGroup } from '../../components/Icons';

/** "Group by" drop zone: drag a header here, or use the header menu. */
const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const grouping = computed(() => ui.grid.config.grouping ?? []);
const size = computed(() => ui.props.groupPanelSize ?? 'small');
const s = computed(() => SIZES[size.value]);
const el = ref<HTMLElement | null>(null);
const { isDropTarget } = useDroppable({ id: GROUP_PANEL_ID, element: el, data: { target: 'group-panel' } });
</script>

<template>
  <div
    ref="el"
    role="region"
    :aria-label="t.groupBy"
    :data-dg-size="size"
    :style="{ minHeight: `${ui.props.groupPanelHeight ?? 40}px` }"
    :class="`flex flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 ${s.text} ${isDropTarget ? 'bg-dg-range' : ''}`"
  >
    <IconGroup aria-hidden="true" :width="s.lead" :height="s.lead" class="shrink-0 text-dg-muted" />
    <span v-if="grouping.length === 0" class="text-dg-muted">{{ t.groupPanelPlaceholder }}</span>
    <span v-for="(id, i) in grouping" :key="id" :class="`inline-flex items-center rounded-full border border-dg-border bg-dg-header ${s.chip}`">
      <span v-if="i > 0" aria-hidden="true" class="text-dg-muted">›</span>
      {{ ui.grid.getLabel(id) }}
      <button
        type="button"
        :aria-label="`${t.ungroup} ${ui.grid.getLabel(id)}`"
        class="rounded-full hover:text-dg-danger"
        @click="ui.grid.actions.setGrouping(grouping.filter((g) => g !== id))"
      >
        <IconClose :width="s.icon" :height="s.icon" />
      </button>
    </span>
    <span v-if="grouping.length" class="ms-auto flex gap-1">
      <button type="button" :class="`rounded-dg hover:bg-dg-hover ${s.button}`" @click="ui.grid.table.toggleAllRowsExpanded(true)">{{ t.expandAll }}</button>
      <button type="button" :class="`rounded-dg hover:bg-dg-hover ${s.button}`" @click="ui.grid.table.toggleAllRowsExpanded(false)">{{ t.collapseAll }}</button>
    </span>
  </div>
</template>
