<script lang="ts">
export const LOADING_MORE_ROWS = 3;
</script>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { useThrottler } from '@tanstack/vue-pacer';
import { useGridUi } from '../GridContext';
import Row, { SkeletonRow } from './Row.vue';
import GroupRow from '../../features/grouping/GroupRow.vue';
import GroupStatusRow from '../../features/grouping/GroupStatusRow.vue';
import DetailRow from '../../features/detail/DetailRow.vue';
import { isNearEnd } from '../../features/infinite/useInfiniteRows';
import { isServerNode } from '../../features/grouping/serverGroups';

/** The virtualized body. Triggers the next page when the user scrolls near the end. */
const props = defineProps<{ threshold: number }>();
const ui = useGridUi();

const items = computed(() => ui.rowVirtualizer.getVirtualItems());
const lastIndex = computed(() => items.value[items.value.length - 1]?.index ?? -1);
let endFired = false;

// Throttled "near the bottom" check (scroll fires far more often than needed).
const throttler = useThrottler(
  (last: number) => {
    const { rows, data } = ui.grid;
    if (!isNearEnd(last, rows.length, props.threshold)) return;
    if (data.hasNextPage && !data.isFetching && data.status !== 'error') data.fetchNextPage();
    if (!data.hasNextPage && rows.length > 0 && last >= rows.length - 1 && !endFired) {
      endFired = true;
      ui.emit('scroll-end');
    }
  },
  { wait: 100, leading: true, trailing: true },
);

watch(
  () => [lastIndex.value, ui.grid.rows.length, ui.grid.data.hasNextPage, ui.grid.data.isFetching] as const,
  ([last, count]) => {
    if (last >= 0 || count === 0) throttler.maybeExecute(last);
  },
  { immediate: true, flush: 'post' },
);

watch(
  () => ui.grid.data.hasNextPage,
  (next) => {
    if (next) endFired = false;
  },
);

// Server groups page through "more" rows, which load when they mount. Start the ones within `threshold` rows below
// the window too, like the top-level infinite scroll does.
watch(
  () => [ui.grid.serverGroups, ui.grid.rows, lastIndex.value, props.threshold] as const,
  ([serverGroups, rows, last, threshold]) => {
    if (!serverGroups || last < 0) return;
    const end = Math.min(rows.length - 1, last + threshold);
    for (let i = last + 1; i <= end; i++) {
      const node = rows[i]?.original;
      if (isServerNode(node) && node.__dgServer === 'more' && (node.status === 'idle' || node.status === 'success')) {
        serverGroups.loadMore(node);
      }
    }
  },
  { immediate: true, flush: 'post' },
);

/** The row's server "more" node (a level's loading or error row), if it is one. */
const moreNode = (index: number) => {
  const original = ui.grid.rows[index]?.original;
  return isServerNode(original) && original.__dgServer === 'more' ? original : null;
};

/** The row shows its detail panel under its cells (master-detail, expanded). */
const hasDetail = (index: number) => {
  const row = ui.grid.rows[index];
  return !!ui.grid.options.renderDetail && !!row && row.getCanExpand() && row.getIsExpanded();
};

const showEnd = computed(() => {
  const { data, rows } = ui.grid;
  return data.isServer && !data.hasNextPage && rows.length > 0 && data.status === 'success';
});
</script>

<template>
  <div
    role="rowgroup"
    :class="`relative ${ui.classNames.body ?? ''}`"
    :style="{ height: `${ui.rowVirtualizer.getTotalSize() + (showEnd ? 32 : 0)}px`, width: `${ui.layout.totalWidth}px` }"
  >
    <template v-for="item in items" :key="String(item.key)">
      <SkeletonRow v-if="!ui.grid.rows[item.index]" :start="item.start" :index="item.index" />
      <GroupStatusRow
        v-else-if="moreNode(item.index)"
        :node="moreNode(item.index)!"
        :start="item.start"
        :index="item.index"
      />
      <GroupRow v-else-if="ui.grid.isGroupRow(ui.grid.rows[item.index]!)" :row="ui.grid.rows[item.index]!" :index="item.index" :start="item.start" />
      <Row
        v-else
        :row="ui.grid.rows[item.index]!"
        :index="item.index"
        :start="item.start"
        :selected="ui.grid.selection.isSelected(ui.grid.rows[item.index]!.id)"
        :has-detail="hasDetail(item.index)"
      >
        <template v-if="hasDetail(item.index)" #detail>
          <DetailRow :row="ui.grid.rows[item.index]!" :index="item.index" />
        </template>
      </Row>
    </template>
    <div
      v-if="showEnd"
      class="absolute start-0 flex h-8 items-center justify-center text-xs text-dg-muted"
      :style="{
        top: `${ui.rowVirtualizer.getTotalSize()}px`,
        width: `${Math.min(ui.layout.totalWidth, ui.scrollRef.value?.clientWidth ?? ui.layout.totalWidth)}px`,
      }"
    >
      {{ ui.grid.locale.endOfData }}
    </div>
  </div>
</template>
