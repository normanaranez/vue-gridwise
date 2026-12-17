<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { useDebouncer } from '@tanstack/vue-pacer';
import type { SidebarOptions, SidebarTab } from '../../types';
import { useGridUi } from '../GridContext';
import SidebarTree from './SidebarTree.vue';
import FiltersPanel from './FiltersPanel.vue';
import ViewsPanel from './ViewsPanel.vue';
import RowGroupsSection from './RowGroupsSection.vue';
import { inputClass } from '../../features/filter/filters/shared';
import { IconClose, IconColumns, IconFilter, IconViews } from '../Icons';

const icons = { columns: IconColumns, filters: IconFilter, views: IconViews } satisfies Record<SidebarTab, unknown>;

/**
 * AG Grid-style sidebar: a vertical strip with a button per tool panel (Columns, Filters, Views), always
 * shown, and the open panel beside it. A button opens its panel; the open panel's button closes it.
 * Which panel is open is session state; the config only stores whether the sidebar is open.
 */
const props = defineProps<{
  options: SidebarOptions;
  tabs: SidebarTab[];
  open: boolean;
  /** The panel to show (the grid keeps it, so `ref.openSidebar(tab)` can choose it). */
  tab: SidebarTab;
  /** Where focus goes when the panel closes and there is no button strip to return to. */
  returnFocus: () => HTMLElement | null;
}>();
const emit = defineEmits<{ tabChange: [tab: SidebarTab] }>();
const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const uid = useId();
const tab = computed(() => props.tab);
const buttons = computed(() => props.options.buttons !== false);
const searchInput = ref('');
const search = ref('');
const debounced = useDebouncer(
  (v: string) => {
    search.value = v;
  },
  { wait: 200 },
);
const labels = computed<Record<SidebarTab, string>>(() => ({ columns: t.value.columns, filters: t.value.filters, views: t.value.views }));
const start = computed(() => props.options.position === 'left');
const tabId = (id: SidebarTab) => `${uid}-tab-${id}`;
const panelId = `${uid}-panel`;

// The close button goes away with the panel; hand focus to the panel's button (or, without the strip, the
// control that opened it) rather than <body>.
const closePanel = () => {
  (buttons.value ? document.getElementById(tabId(tab.value)) : props.returnFocus())?.focus();
  ui.grid.actions.toggleSidebar(false);
};
const choose = (id: SidebarTab) => {
  if (props.open && tab.value === id) {
    ui.grid.actions.toggleSidebar(false);
    return;
  }
  emit('tabChange', id);
  if (!props.open) ui.grid.actions.toggleSidebar(true);
};
const onTabKey = (e: KeyboardEvent) => {
  const list = props.tabs;
  const i = list.indexOf(tab.value);
  const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : step ? (i + step + list.length) % list.length : -1;
  if (to < 0) return;
  e.preventDefault();
  const next = list[to] as SidebarTab;
  // Moving selects the panel to show; a closed sidebar stays closed until Enter, Space or a click.
  emit('tabChange', next);
  ((e.currentTarget as HTMLElement).parentElement?.querySelector(`#${CSS.escape(tabId(next))}`) as HTMLElement | null)?.focus();
};
const onSearch = (e: Event) => {
  searchInput.value = (e.target as HTMLInputElement).value;
  debounced.maybeExecute(searchInput.value);
};
</script>

<template>
  <!-- A landmark only while a panel is open: many grids on one page would otherwise each add a "Columns" landmark. -->
  <div
    :role="open ? 'complementary' : undefined"
    :aria-label="open ? t.columns : undefined"
    data-dg-sidebar=""
    :class="`relative flex shrink-0 bg-dg-bg ${ui.classNames.sidebar ?? ''}`"
  >
    <!-- Same DOM order as React: the strip sits on the outer edge, the panel next to the grid. -->
    <template v-for="part in start ? ['strip', 'panel'] : ['panel', 'strip']" :key="part">
      <div
        v-if="part === 'panel' && open"
        :id="panelId"
        :role="buttons ? 'tabpanel' : undefined"
        :aria-labelledby="buttons ? tabId(tab) : `${uid}-title`"
        :class="`relative z-10 flex w-80 min-w-0 flex-col border-dg-border bg-dg-bg shadow-dg-menu ${start ? 'border-e' : 'border-s'}`"
      >
        <div class="flex items-center justify-between gap-2 border-b border-dg-border bg-dg-header px-3 py-2">
          <span :id="`${uid}-title`" data-dg-sidebar-title="" class="truncate text-sm font-semibold text-dg-header-text">{{ labels[tab] }}</span>
          <button
            type="button"
            :aria-label="t.close"
            :title="t.close"
            class="inline-flex size-7 shrink-0 items-center justify-center rounded-dg text-dg-header-text hover:bg-dg-bg hover:text-dg-text"
            @click="closePanel"
          >
            <IconClose />
          </button>
        </div>
        <div class="min-h-0 flex-1 overflow-auto">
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
      </div>
      <div
        v-else-if="part === 'strip' && buttons"
        role="tablist"
        :aria-label="t.columns"
        aria-orientation="vertical"
        data-dg-sidebar-strip=""
        :class="`flex w-9 shrink-0 flex-col gap-1 bg-dg-header py-2 ${start ? 'border-e' : 'border-s'} border-dg-border`"
      >
        <button
          v-for="id in tabs"
          :id="tabId(id)"
          :key="id"
          type="button"
          role="tab"
          :aria-selected="open && tab === id"
          :aria-controls="open && tab === id ? panelId : undefined"
          :tabindex="tab === id ? 0 : -1"
          :title="labels[id]"
          :class="`flex flex-col items-center gap-2 py-3 text-xs ${start ? 'border-e-2' : 'border-s-2'} ${
            open && tab === id ? 'border-dg-accent bg-dg-bg font-semibold text-dg-accent' : 'border-transparent text-dg-header-text hover:bg-dg-bg hover:text-dg-text'
          }`"
          @click="choose(id)"
          @keydown="onTabKey"
        >
          <component :is="icons[id]" />
          <span class="[writing-mode:vertical-rl]">{{ labels[id] }}</span>
        </button>
      </div>
    </template>
  </div>
</template>
