<script setup lang="ts">
import { computed } from 'vue';
import { useGridUi } from '../GridContext';
import { IconArrowDown, IconArrowUp, IconClose } from '../Icons';

const iconButton = 'rounded p-0.5 text-dg-muted hover:bg-dg-hover hover:text-dg-text disabled:opacity-30 disabled:hover:bg-transparent';

/** Grouped columns in order, with keyboard-friendly reorder and remove buttons. */
const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const grouping = computed(() => ui.grid.config.grouping ?? []);
const move = (i: number, delta: -1 | 1) => {
  const next = [...grouping.value];
  const j = i + delta;
  [next[i], next[j]] = [next[j]!, next[i]!];
  ui.grid.actions.setGrouping(next);
};
</script>

<template>
  <section role="region" :aria-label="t.rowGroups" class="rounded-dg border border-dg-border p-2 text-xs">
    <h3 class="mb-1.5 font-semibold">{{ t.rowGroups }}</h3>
    <p v-if="grouping.length === 0" class="text-dg-muted">{{ t.rowGroupsEmpty }}</p>
    <ol v-else class="flex flex-col gap-1">
      <li v-for="(id, i) in grouping" :key="id" class="flex items-center gap-1 rounded-dg border border-dg-border bg-dg-header px-2 py-1">
        <span class="text-dg-muted tabular-nums">{{ i + 1 }}.</span>
        <span class="flex-1 truncate">{{ ui.grid.getLabel(id) }}</span>
        <button type="button" :aria-label="t.moveGroupUp" :class="iconButton" :disabled="i === 0" @click="move(i, -1)">
          <IconArrowUp :width="12" :height="12" />
        </button>
        <button type="button" :aria-label="t.moveGroupDown" :class="iconButton" :disabled="i === grouping.length - 1" @click="move(i, 1)">
          <IconArrowDown :width="12" :height="12" />
        </button>
        <button
          type="button"
          :aria-label="`${t.ungroup} ${ui.grid.getLabel(id)}`"
          :class="`${iconButton} hover:text-dg-danger`"
          @click="ui.grid.actions.setGrouping(grouping.filter((g) => g !== id))"
        >
          <IconClose :width="12" :height="12" />
        </button>
      </li>
    </ol>
  </section>
</template>
