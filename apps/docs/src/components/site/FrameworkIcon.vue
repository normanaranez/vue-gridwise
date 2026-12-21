<script setup lang="ts">
import { computed, h, type VNode } from 'vue';
import type { FrameworkId } from '../../brand/frameworks';

/**
 * Simplified framework marks in their brand colours. Keyed by `FrameworkId`, so
 * adding a framework to `FRAMEWORKS` fails to compile until it has a mark here.
 */
const MARKS: Record<FrameworkId, { viewBox: string; body: () => VNode[] }> = {
  react: {
    viewBox: '-12 -12 24 24',
    body: () => [
      h('g', { fill: 'none', stroke: '#149ECA', 'stroke-width': '1.3' }, [
        h('circle', { r: '2', fill: '#149ECA', stroke: 'none' }),
        h('ellipse', { rx: '10.5', ry: '4.2' }),
        h('ellipse', { rx: '10.5', ry: '4.2', transform: 'rotate(60)' }),
        h('ellipse', { rx: '10.5', ry: '4.2', transform: 'rotate(120)' }),
      ]),
    ],
  },
  vue: {
    viewBox: '0 0 24 21',
    body: () => [
      h('path', { fill: '#41B883', d: 'M14.8 0 12 4.8 9.2 0H0l12 20.8L24 0z' }),
      h('path', { fill: '#35495E', d: 'M14.8 0 12 4.8 9.2 0H4.8L12 12.5 19.2 0z' }),
    ],
  },
  angular: {
    viewBox: '0 0 24 24',
    body: () => [
      h('path', { fill: '#DD0031', d: 'M12 1 2 4.6l1.5 13.2L12 22.5l8.5-4.7L22 4.6z' }),
      h('path', { fill: '#fff', d: 'M12 3.6 5.8 17.4h2.3l1.2-3.1h5.4l1.2 3.1h2.3zm-1.8 8.9L12 8.2l1.8 4.3z' }),
    ],
  },
};

const { id, size = 16 } = defineProps<{ id: FrameworkId; size?: number }>();
const mark = computed(() => MARKS[id]);
const Body = () => mark.value.body();
</script>

<template>
  <svg :viewBox="mark.viewBox" :width="size" :height="size" aria-hidden="true" focusable="false" class="shrink-0"><Body /></svg>
</template>
