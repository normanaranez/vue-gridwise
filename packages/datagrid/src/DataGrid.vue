<script setup lang="ts" generic="TData">
/**
 * GridWise data grid for Vue. Phase 1 scaffold: renders the grid root only; the base-grid slice of Phase 4 replaces
 * this with the full port of React's `DataGrid.tsx`.
 */
const { height = 480 } = defineProps<{
  /** Column definitions. */
  columns: ReadonlyArray<unknown>;
  /** Client-side rows. */
  data?: ReadonlyArray<TData>;
  /** Returns a stable, unique id for a row. */
  getRowId: (row: TData, index: number) => string;
  /** Grid height: a number in pixels or any CSS length. @default 480 */
  height?: number | string;
}>();
</script>

<template>
  <div class="dg-root relative flex flex-col overflow-hidden border border-dg-border" role="grid" :style="{ height: typeof height === 'number' ? `${height}px` : height }" />
</template>
