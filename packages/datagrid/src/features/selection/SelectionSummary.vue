<script setup lang="ts">
import { computed } from 'vue';
import { selectionSummaryTexts, summarizeSelection, type SummaryColumn } from '@gridwise/core';
import { isSystemColumn } from '../../core/columns';
import { useGridUi } from '../../components/GridContext';

/** The average, count, minimum, maximum and sum of the selected cells (`showSelectionSummary`). */
const ui = useGridUi();
const texts = computed(() => {
  const { table, locale } = ui.grid;
  if (table.getSelectedCellCount() <= 1) return [];
  const columns: (SummaryColumn | undefined)[] = [];
  for (const [id, index] of Object.entries(table.getCellSelectionColumnIndexes())) columns[index] = isSystemColumn(id) ? undefined : table.getColumn(id);
  return selectionSummaryTexts(summarizeSelection(table.getCellSelectionBounds(), table.getRowModel().rows, columns), locale);
});
</script>

<template>
  <!-- Not live: it changes with every cell a range grows by. -->
  <span v-if="texts.length" class="dg-selection-summary flex flex-wrap justify-end gap-x-4 px-2" style="margin-inline-start: auto" aria-live="off">
    <span v-for="text in texts" :key="text">{{ text }}</span>
  </span>
</template>
