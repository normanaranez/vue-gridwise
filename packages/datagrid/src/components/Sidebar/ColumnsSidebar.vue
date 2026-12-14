<script setup lang="ts">
import { computed, ref } from 'vue';
import { useDebouncer } from '@tanstack/vue-pacer';
import type { SidebarOptions, SidebarTab } from '../../types';
import { useGridUi } from '../GridContext';
import SidebarTree from './SidebarTree.vue';
import FiltersPanel from './FiltersPanel.vue';
import ViewsPanel from './ViewsPanel.vue';
import RowGroupsSection from './RowGroupsSection.vue';
import { inputClass } from '../../features/filter/filters/shared';

/** Tool panel with Columns, Filters and Views tabs. */
const props = defineProps<{ options: SidebarOptions }>();
const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const tabs = computed<SidebarTab[]>(() => props.options.tabs ?? ['columns', 'filters', 'views']);
const tab = ref<SidebarTab>(props.options.defaultTab ?? tabs.value[0] ?? 'columns');
const searchInput = ref('');
const search = ref('');
const debounced = useDebouncer(
  (v: string) => {
    search.value = v;
  },
  { wait: 200 },
);
const labels = computed<Record<SidebarTab, string>>(() => ({ columns: t.value.columns, filters: t.value.filters, views: t.value.views }));

const onTabKey = (e: KeyboardEvent) => {
  const list = tabs.value;
  const i = list.indexOf(tab.value);
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const next = list[(i + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length] as SidebarTab;
    tab.value = next;
    ((e.currentTarget as HTMLElement).parentElement?.querySelector(`#dg-tab-${next}`) as HTMLElement | null)?.focus();
  }
};
const onSearch = (e: Event) => {
  searchInput.value = (e.target as HTMLInputElement).value;
  debounced.maybeExecute(searchInput.value);
};
</script>

<template>
  <aside
    :aria-label="t.columns"
    :class="`flex w-80 shrink-0 flex-col border-dg-border bg-dg-bg ${options.position === 'left' ? 'border-e' : 'border-s'} ${ui.classNames.sidebar ?? ''}`"
  >
    <div role="tablist" :aria-label="t.columns" class="flex border-b border-dg-border">
      <button
        v-for="id in tabs"
        :id="`dg-tab-${id}`"
        :key="id"
        type="button"
        role="tab"
        :aria-selected="tab === id"
        :aria-controls="`dg-panel-${id}`"
        :tabindex="tab === id ? 0 : -1"
        :class="`flex-1 px-3 py-2 ${tab === id ? 'border-b-2 border-dg-accent font-semibold text-dg-accent' : 'text-dg-muted'}`"
        @click="tab = id"
        @keydown="onTabKey"
      >
        {{ labels[id] }}
      </button>
    </div>
    <div :id="`dg-panel-${tab}`" role="tabpanel" :aria-labelledby="`dg-tab-${tab}`" class="min-h-0 flex-1 overflow-auto">
      <div v-if="tab === 'columns'" class="flex flex-col gap-2 p-2">
        <RowGroupsSection v-if="ui.grid.groupingEnabled && ui.props.showGroupPanel" />
        <div class="flex gap-1">
          <input type="search" :class="inputClass" :placeholder="t.searchColumns" :aria-label="t.searchColumns" :value="searchInput" @input="onSearch" />
          <button type="button" class="shrink-0 rounded-dg px-2 text-xs text-dg-accent hover:bg-dg-hover" @click="ui.grid.actions.resetColumns()">
            {{ t.resetColumns }}
          </button>
        </div>
        <SidebarTree :search="search" />
      </div>
      <FiltersPanel v-else-if="tab === 'filters'" />
      <ViewsPanel v-else />
    </div>
  </aside>
</template>
