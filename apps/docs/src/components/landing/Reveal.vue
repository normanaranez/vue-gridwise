<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef, type Component } from 'vue';

/**
 * Fades and lifts its content in the first time it scrolls into view. `delay` staggers siblings.
 * `class` and any other attributes (`aria-labelledby`, `id`…) fall through to the root element,
 * after `gw-reveal`, as React's `className` and `...rest` do.
 */
const { as = 'div', delay = 0 } = defineProps<{ as?: string | Component; delay?: number }>();
const root = useTemplateRef<HTMLElement | { $el: HTMLElement }>('root');
const shown = ref(false);
let io: IntersectionObserver | undefined;

onMounted(() => {
  const r = root.value;
  const el = r instanceof HTMLElement ? r : r?.$el;
  if (!el || typeof IntersectionObserver === 'undefined') {
    shown.value = true;
    return;
  }
  io = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) {
        shown.value = true;
        io?.disconnect();
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  io.observe(el);
});
onBeforeUnmount(() => io?.disconnect());
</script>

<template>
  <component :is="as" ref="root" :class="['gw-reveal', { 'is-visible': shown }]" :style="{ '--d': delay }">
    <slot />
  </component>
</template>
