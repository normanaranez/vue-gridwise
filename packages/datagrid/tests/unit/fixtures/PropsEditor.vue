<script setup lang="ts">
import type { CellEditorProps } from '../../../src';

// A custom editor that takes the callbacks as props.
const props = defineProps<CellEditorProps>();
</script>

<template>
  <input :aria-label="props.ariaLabel" :value="String(props.value ?? '')" @input="props.onChange(($event.target as HTMLInputElement).value)" @keydown.enter="props.onCommit()" @keydown.escape="props.onCancel()" />
</template>
