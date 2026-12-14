<script setup lang="ts">
import { computed, ref, type Component } from 'vue';
import CodeBlock from './CodeBlock.vue';
import ExampleFrame from './ExampleFrame.vue';

/** A runnable example with its exact source code (imported with `?raw`). */
const props = defineProps<{ component: Component; source: string; title?: string; file?: string }>();
const tab = ref<'preview' | 'code'>('preview');
const id = computed(() => props.title?.toLowerCase().replace(/\W+/g, '-'));
</script>

<template>
  <section class="not-prose gw-card my-8 overflow-hidden" :aria-labelledby="id">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
      <div class="flex items-baseline gap-2">
        <h3 :id="id" class="text-sm font-bold text-heading">{{ title ?? 'Example' }}</h3>
        <span v-if="file" class="font-mono text-xs text-fg-muted">{{ file }}</span>
      </div>
      <div role="tablist" aria-label="Example view" class="flex gap-1 rounded-[var(--radius-control)] border border-line p-0.5 text-xs">
        <button
          v-for="t in ['preview', 'code'] as const"
          :key="t"
          role="tab"
          type="button"
          :aria-selected="tab === t"
          :class="`rounded-md px-3 py-1 font-medium capitalize transition-colors ${tab === t ? 'bg-gw-blue-600 text-white' : 'text-fg-muted hover:text-heading'}`"
          @click="tab = t"
        >
          {{ t }}
        </button>
      </div>
    </div>
    <div v-if="tab === 'preview'" class="bg-page p-3 sm:p-4">
      <ExampleFrame><component :is="component" /></ExampleFrame>
    </div>
    <div v-else class="px-4">
      <CodeBlock :code="source" />
    </div>
  </section>
</template>
