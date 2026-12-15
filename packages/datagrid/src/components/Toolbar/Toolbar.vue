<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Density, ToolbarControls } from '../../types';
import { useGridUi } from '../GridContext';
import type { EditingInternal } from '../../features/editing/useCellEditing';
import GlobalSearch from '../../features/filter/GlobalSearch.vue';
import ExportMenu from '../../features/export/ExportMenu.vue';
import Popover from '../Menu/Popover.vue';
import ViewsPanel from '../Sidebar/ViewsPanel.vue';
import { IconColumns, IconDownload, IconKeyboard, IconRedo, IconUndo, IconViews } from '../Icons';

const iconBtn =
  'inline-flex h-8 items-center gap-1.5 rounded-dg px-2 text-dg-text hover:bg-dg-hover disabled:opacity-40 aria-pressed:bg-dg-hover aria-expanded:bg-dg-hover';

const DEFAULT_CONTROLS: Required<ToolbarControls> = {
  search: true,
  undoRedo: false,
  density: false,
  export: false,
  shortcuts: false,
  sidebarToggle: false,
};

/** Search, views, undo/redo, density, export, shortcuts and the sidebar toggle. */
const props = defineProps<{ controls?: ToolbarControls; sidebarEnabled: boolean; viewsEnabled: boolean }>();
const ui = useGridUi();
const controls = computed(() => ({ ...DEFAULT_CONTROLS, ...props.controls }));
// Undo and redo cover edits and layout changes on one timeline.
const editing = computed(() => ui.grid.editing as EditingInternal<Record<string, unknown>>);
const t = computed(() => ui.grid.locale);
const toolbarRef = ref<HTMLDivElement | null>(null);
const exportRef = ref<HTMLButtonElement | null>(null);
const viewsRef = ref<HTMLButtonElement | null>(null);
const viewsOpen = ref(false);
const title = (label: string, action: string) => {
  const k = ui.formatHotkey(action);
  return k ? `${label} (${k})` : label;
};
const active = computed(() => ui.grid.views.activeView);
</script>

<template>
  <div ref="toolbarRef" role="toolbar" :aria-label="t.grid" :class="`flex flex-wrap items-center gap-1 border-b border-dg-border p-2 ${ui.classNames.toolbar ?? ''}`">
    <GlobalSearch v-if="controls.search" />
    <div class="flex-1" />
    <template v-if="viewsEnabled">
      <button ref="viewsRef" type="button" :class="iconBtn" aria-haspopup="dialog" :aria-expanded="viewsOpen" @click="viewsOpen = !viewsOpen">
        <IconViews />
        <span class="max-w-40 truncate">{{ active?.name ?? t.views }}</span>
        <span v-if="active && ui.grid.views.modified" class="size-2 rounded-full bg-dg-accent" :aria-label="t.viewModified" />
      </button>
      <Popover :open="viewsOpen" :anchor="viewsRef" :container="ui.portal" :label="t.views" placement="bottom-end" @close="viewsOpen = false">
        <div class="w-80">
          <ViewsPanel @applied="viewsOpen = false" />
        </div>
      </Popover>
    </template>
    <template v-if="controls.undoRedo">
      <button type="button" :class="iconBtn" :aria-label="t.undo" :title="title(t.undo, 'undo')" :disabled="!editing.canUndo" @click="editing.undo()">
        <IconUndo />
      </button>
      <button type="button" :class="iconBtn" :aria-label="t.redo" :title="title(t.redo, 'redo')" :disabled="!editing.canRedo" @click="editing.redo()">
        <IconRedo />
      </button>
    </template>
    <select
      v-if="controls.density"
      :aria-label="t.density"
      class="h-8 rounded-dg border border-dg-input-border bg-dg-input px-2"
      :value="ui.grid.config.density ?? 'standard'"
      @change="ui.grid.actions.setDensity(($event.target as HTMLSelectElement).value as Density)"
    >
      <option value="compact">{{ t.densityCompact }}</option>
      <option value="standard">{{ t.densityStandard }}</option>
      <option value="comfortable">{{ t.densityComfortable }}</option>
    </select>
    <button
      v-if="controls.export"
      ref="exportRef"
      type="button"
      :class="iconBtn"
      aria-haspopup="dialog"
      :aria-expanded="ui.exportMenuOpen"
      :title="title(t.export, 'export')"
      @click="ui.setExportMenuOpen(!ui.exportMenuOpen)"
    >
      <IconDownload />
      <span>{{ t.export }}</span>
    </button>
    <!-- The export shortcut opens the menu even when its button is hidden; it then hangs off the toolbar. -->
    <ExportMenu :anchor="exportRef ?? toolbarRef" :open="ui.exportMenuOpen" @close="ui.setExportMenuOpen(false)" />
    <button v-if="controls.shortcuts" type="button" :class="iconBtn" :aria-label="t.shortcuts" :title="title(t.shortcuts, 'help')" @click="ui.openShortcuts()">
      <IconKeyboard />
    </button>
    <button
      v-if="sidebarEnabled && controls.sidebarToggle"
      type="button"
      :class="iconBtn"
      :aria-label="t.toggleSidebar"
      :title="title(t.toggleSidebar, 'toggleSidebar')"
      :aria-pressed="!!ui.grid.config.sidebarOpen"
      @click="ui.grid.actions.toggleSidebar()"
    >
      <IconColumns />
    </button>
  </div>
</template>
