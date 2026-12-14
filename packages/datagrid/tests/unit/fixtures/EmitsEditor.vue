<script setup lang="ts">
import type { EditMove } from '../../../src';

// A custom editor that emits change/commit/cancel (the grid passes onChange/onCommit/onCancel).
defineProps<{
  value: unknown;
  row: unknown;
  columnId: string;
  ariaLabel: string;
  error?: string;
  options?: ReadonlyArray<{ label: string; value: unknown }>;
  initialText?: string;
}>();
const emit = defineEmits<{ change: [value: unknown]; commit: [move?: EditMove]; cancel: [] }>();
</script>

<template>
  <input :aria-label="ariaLabel" :value="String(value ?? '')" @input="emit('change', ($event.target as HTMLInputElement).value)" @keydown.enter="emit('commit')" @keydown.escape="emit('cancel')" />
</template>
