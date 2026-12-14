<script setup lang="ts">
/** Callout box for tips and pitfalls. */
const { type = 'note' } = defineProps<{ type?: 'note' | 'warning' | 'pitfall' }>();
const styles = {
  note: 'border-blue-300 bg-blue-50 text-blue-950 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100',
  warning: 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100',
  pitfall: 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100',
};
</script>

<template>
  <div role="note" :class="`my-4 rounded-lg border px-4 py-3 text-sm ${styles[type]}`"><slot /></div>
</template>
