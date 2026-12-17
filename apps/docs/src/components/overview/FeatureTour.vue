<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import Example from '../Example.vue';

const TABS = [
  {
    id: 'everything',
    label: 'Everything',
    example: 'KitchenSink',
    title: 'Everything on',
    features: [
      'Row grouping',
      'Group panel',
      'Grouped columns',
      'Group and footer totals',
      'Pinned rows',
      'Cell editing',
      'Fill handle',
      'Cell ranges',
      'Row selection',
      'Set and floating filters',
      'Cell menu',
      'Column pinning',
      'Toolbar',
      'Sidebar',
      'Saved views',
    ],
  },
  {
    id: 'custom',
    label: 'Custom',
    example: 'TourCustom',
    title: 'Custom controls',
    features: ['Your own toolbar', 'No built-in toolbar', 'Sidebar without buttons', 'Ref API', 'Undo and redo', 'Export'],
  },
  { id: 'tree', label: 'Tree data', example: 'TourTree', title: 'Tree data', features: ['Tree data', 'Row drag', 'Folder totals', 'Row selection'] },
  { id: 'detail', label: 'Master-detail', example: 'MasterDetail', title: 'Master-detail', features: ['Detail panels', 'Nested grids', 'Keyboard into panels'] },
  {
    id: 'server',
    label: 'Server data',
    example: 'KitchenSinkServer',
    title: 'Server data',
    features: ['Infinite scroll', 'Server sorting and filtering', 'Server set-filter options', 'Export all rows'],
  },
] as const;

type TabId = (typeof TABS)[number]['id'];

/** The overview's live demo: one tab per grid, so every feature is a click away. Only the open tab is mounted. */
const uid = useId();
const active = ref<TabId>('everything');
const tabs = ref<(HTMLButtonElement | null)[]>([]);
const current = computed(() => TABS.find((t) => t.id === active.value)!);

const onKeyDown = (e: KeyboardEvent, i: number) => {
  const last = TABS.length - 1;
  const to =
    e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + last) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1;
  if (to < 0) return;
  e.preventDefault();
  active.value = TABS[to]!.id;
  tabs.value[to]?.focus();
};
</script>

<template>
  <div data-feature-tour class="mt-10">
    <div role="tablist" aria-label="Feature tour" class="flex flex-wrap gap-1 rounded-[var(--radius-control)] border border-line bg-surface p-1 sm:inline-flex">
      <button
        v-for="(t, i) in TABS"
        :key="t.id"
        :ref="(el) => (tabs[i] = el as HTMLButtonElement | null)"
        role="tab"
        type="button"
        :id="`${uid}-tab-${t.id}`"
        :aria-selected="active === t.id"
        :aria-controls="`${uid}-panel`"
        :tabindex="active === t.id ? 0 : -1"
        :class="`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${active === t.id ? 'bg-gw-blue-600 text-white' : 'text-fg-muted hover:text-heading'}`"
        @click="active = t.id"
        @keydown="onKeyDown($event, i)"
      >
        {{ t.label }}
      </button>
    </div>
    <div role="tabpanel" :id="`${uid}-panel`" :aria-labelledby="`${uid}-tab-${active}`">
      <ul aria-label="Features in this grid" class="mt-4 flex flex-wrap gap-1.5">
        <li v-for="f in current.features" :key="f" class="rounded-full border border-line px-2.5 py-0.5 text-xs text-fg-muted">{{ f }}</li>
      </ul>
      <!-- Keyed, so switching tabs mounts a fresh grid instead of reusing the last one's state. -->
      <Example :key="current.id" :name="current.example" :title="current.title" />
    </div>
  </div>
</template>
