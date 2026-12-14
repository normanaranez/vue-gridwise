<script setup lang="ts">
import { onErrorCaptured, shallowRef, watch } from 'vue';

/** Catches errors thrown by a custom cell renderer so one cell can't crash the grid. */
const props = defineProps<{
  /** Changing the key (e.g. the cell value) retries rendering. */
  resetKey?: unknown;
}>();
const emit = defineEmits<{ error: [error: unknown] }>();
defineSlots<{ default(): unknown; fallback(): unknown }>();

// `failed` and `error` apart: a thrown `null` is still a failure.
const failed = shallowRef(false);
watch(
  () => props.resetKey,
  () => {
    failed.value = false;
  },
);
onErrorCaptured((error) => {
  failed.value = true;
  emit('error', error ?? new Error('Unknown render error'));
  // Handled here: don't pass it up to the app's error handler.
  return false;
});
</script>

<template>
  <slot v-if="failed" name="fallback" />
  <slot v-else />
</template>
