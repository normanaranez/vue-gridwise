<script setup lang="ts">
import { computed } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { GridHeader } from '../../types';

/** Drag handle on a header's trailing edge. Double-click auto-sizes the column(s). */
const props = defineProps<{ header: GridHeader<RowData>; label: string }>();
const emit = defineEmits<{ autosize: [] }>();

const resizing = computed(() => props.header.column.getIsResizing());
const start = (e: MouseEvent | TouchEvent) => {
  e.stopPropagation();
  props.header.getResizeHandler()(e);
};
</script>

<template>
  <div
    role="separator"
    aria-orientation="vertical"
    :aria-label="label"
    :aria-valuenow="header.getSize()"
    tabindex="-1"
    :data-resizing="resizing || undefined"
    :class="`absolute inset-y-0 end-0 z-10 w-1.5 cursor-col-resize touch-none select-none hover:bg-dg-accent ${resizing ? 'bg-dg-accent' : ''}`"
    @pointerdown.stop
    @mousedown="start"
    @touchstart="start"
    @click.stop
    @dblclick.stop="emit('autosize')"
  />
</template>
