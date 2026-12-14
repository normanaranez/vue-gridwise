<script setup lang="ts">
import { onMounted, watch } from 'vue';
import { useGridUi } from '../../components/GridContext';
import type { ServerNode } from './serverGroups';

/**
 * The last row of a server group level: loading skeleton, or an error with Retry. When it
 * mounts (it is virtualized, so only near the end of what's loaded) it loads the next page.
 */
const props = defineProps<{ node: Extract<ServerNode, { __dgServer: 'more' }>; index: number; start: number }>();
const ui = useGridUi();

const load = () => {
  const { node } = props;
  if (node.status === 'idle' || node.status === 'success') ui.grid.serverGroups?.loadMore(node);
};
onMounted(load);
watch(() => [props.node.id, props.node.status] as const, load);
</script>

<template>
  <div
    role="row"
    :aria-rowindex="ui.headerRowCount + index + 1"
    :aria-level="node.depth + 1"
    :aria-busy="node.status === 'error' ? undefined : 'true'"
    :data-row-id="node.id"
    class="absolute start-0 top-0 flex items-center border-b border-dg-border"
    :style="{ transform: `translateY(${start}px)`, width: `${ui.layout.totalWidth}px`, height: `${ui.rowHeight}px` }"
  >
    <div
      v-if="node.status === 'error'"
      role="gridcell"
      :aria-colspan="ui.layout.displayColumns.length"
      class="sticky start-0 flex items-center gap-2 px-3 text-dg-danger"
      :style="{ paddingInlineStart: `${12 + node.depth * 16}px` }"
    >
      <span>{{ ui.grid.locale.groupLoadError }}</span>
      <button
        type="button"
        class="rounded-dg border border-dg-border px-2 py-0.5 text-xs text-dg-text hover:bg-dg-hover"
        @click="ui.grid.serverGroups?.retry(node)"
      >
        {{ ui.grid.locale.retry }}
      </button>
    </div>
    <template v-else>
      <div
        v-for="(c, i) in ui.layout.displayColumns.slice(0, 12)"
        :key="c.id"
        role="gridcell"
        class="dg-cell shrink-0"
        :style="{ width: `${c.getSize()}px`, paddingInlineStart: i === 0 ? `${node.depth * 16}px` : undefined }"
      >
        <div class="dg-skeleton h-3 w-3/4 rounded" />
      </div>
    </template>
  </div>
</template>
