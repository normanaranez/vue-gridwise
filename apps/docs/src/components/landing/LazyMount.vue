<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue';

/**
 * Renders its slot only once it comes near the viewport, so the landing page's
 * many live grids don't all mount (and cost CPU) on first load.
 */
const { height, label } = defineProps<{ height: number; label: string }>();
const root = useTemplateRef<HTMLDivElement>('root');
const mounted = ref(false);
let io: IntersectionObserver | undefined;

onMounted(() => {
  const el = root.value;
  if (!el || typeof IntersectionObserver === 'undefined') {
    mounted.value = true;
    return;
  }
  io = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) {
        mounted.value = true;
        io?.disconnect();
      }
    },
    { rootMargin: '400px 0px' },
  );
  io.observe(el);
});
onBeforeUnmount(() => io?.disconnect());
</script>

<template>
  <div ref="root" :style="{ minHeight: `${height}px` }">
    <slot v-if="mounted" />
    <div v-else class="ov-skeleton" :style="{ height: `${height}px` }" role="status" :aria-label="`Loading ${label}`" />
  </div>
</template>
