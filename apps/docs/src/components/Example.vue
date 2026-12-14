<script setup lang="ts">
import { computed, defineAsyncComponent, h, type Component } from 'vue';
import LiveExample from './LiveExample.vue';

const modules = import.meta.glob<{ default: Component }>('../examples/*.vue');
const sources = import.meta.glob<string>('../examples/*.vue', { query: '?raw', import: 'default', eager: true });

/** `<Example name="Pinning" title="…" />` renders examples/Pinning.vue with its source. */
const props = defineProps<{ name: string; title?: string }>();
const path = computed(() => `../examples/${props.name}.vue`);

// One stable component per example, so re-renders don't remount the grid.
const loaded = computed(() => {
  const load = modules[path.value];
  return load
    ? defineAsyncComponent({
        loader: load,
        loadingComponent: () =>
          h('div', { class: 'h-40 animate-pulse rounded-xl bg-surface', role: 'status', 'aria-label': 'Loading example' }),
      })
    : null;
});
</script>

<template>
  <LiveExample v-if="loaded" :title="title ?? name" :file="`${name}.vue`" :component="loaded" :source="sources[path] ?? ''" />
  <p v-else class="text-rose-600">Unknown example “{{ name }}”.</p>
</template>
