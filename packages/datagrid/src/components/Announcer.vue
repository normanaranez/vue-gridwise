<script lang="ts">
export interface AnnouncerHandle {
  announce: (text: string) => void;
}
</script>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';

/**
 * A visually hidden live region. Each message is cleared first and set on the next frame,
 * so the same message twice in a row is read again.
 */
const text = ref('');
let frame = 0;
const announce = (next: string) => {
  text.value = '';
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    text.value = next;
  });
};
onBeforeUnmount(() => cancelAnimationFrame(frame));
defineExpose<AnnouncerHandle>({ announce });
</script>

<template>
  <div class="dg-sr" role="status" aria-live="polite" aria-atomic="true">{{ text }}</div>
</template>
