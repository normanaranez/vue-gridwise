<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ExportFormat, ExportScope } from '../../types';
import { useGridUi } from '../../components/GridContext';
import Popover from '../../components/Menu/Popover.vue';

/** Export options: format and row scope, with a progress bar and cancel for server-wide exports. */
defineProps<{ anchor: HTMLElement | null; open: boolean }>();
const emit = defineEmits<{ close: [] }>();
const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const pickedFormat = ref<ExportFormat>();
const format = computed(() => pickedFormat.value ?? ui.props.exportDefaults?.format ?? 'csv');
const pickedScope = ref<ExportScope>();
const scopes = computed(() => {
  const sel = ui.grid.selection.state;
  const hasSelection = sel.mode === 'all' || sel.selectedIds.length > 0;
  const canAll = !ui.grid.data.isServer || !!ui.grid.options.fetchAllForExport;
  return (
    [
      ['selected', t.value.exportScopeSelected, hasSelection],
      ['loaded', t.value.exportScopeLoaded, ui.grid.data.isServer],
      ['all', t.value.exportScopeAll, canAll],
    ] as const
  ).filter(([, , show]) => show);
});
// What the user picked, else `exportDefaults`, else the usual rows, as long as the menu offers it.
const scope = computed<ExportScope>(
  () =>
    [pickedScope.value, ui.props.exportDefaults?.scope].find((s) => scopes.value.some(([id]) => id === s)) ??
    (ui.grid.data.isServer ? 'loaded' : 'all'),
);
const run = () => {
  const close = () => emit('close');
  void ui.exportData({ format: format.value, scope: scope.value }).then(close, close);
};
</script>

<template>
  <Popover :open="open" :anchor="anchor" :container="ui.portal" :label="t.export" placement="bottom-end" @close="emit('close')">
    <div class="flex w-64 flex-col gap-3 p-2">
      <fieldset class="flex flex-col gap-1">
        <legend class="mb-1 text-xs text-dg-muted">{{ t.export }}</legend>
        <label v-for="f in ['csv', 'xlsx'] as const" :key="f" class="flex items-center gap-2">
          <input type="radio" name="dg-export-format" :checked="format === f" @change="pickedFormat = f" />
          {{ f === 'csv' ? t.exportCsv : t.exportExcel }}
        </label>
      </fieldset>
      <fieldset class="flex flex-col gap-1">
        <legend class="mb-1 text-xs text-dg-muted">{{ t.exportScope }}</legend>
        <label v-for="[s, label] in scopes" :key="s" class="flex items-center gap-2">
          <input type="radio" name="dg-export-scope" :checked="scope === s" @change="pickedScope = s" />
          {{ label }}
        </label>
      </fieldset>
      <div v-if="ui.exportProgress" class="flex flex-col gap-1" role="status" aria-live="polite">
        <span class="text-xs">{{ t.exportProgress(ui.exportProgress.loaded, ui.exportProgress.total) }}</span>
        <progress
          class="w-full accent-[var(--dg-accent)]"
          :max="ui.exportProgress.total ?? undefined"
          :value="ui.exportProgress.total ? ui.exportProgress.loaded : undefined"
        />
        <button type="button" class="self-end rounded-dg px-2 py-1 text-xs hover:bg-dg-hover" @click="ui.cancelExport()">{{ t.cancel }}</button>
      </div>
      <button v-else type="button" class="rounded-dg bg-dg-accent px-3 py-1.5 text-dg-accent-text" @click="run">{{ t.export }}</button>
    </div>
  </Popover>
</template>
