<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useFormatForDisplay } from '@tanstack/vue-hotkeys';
import { useGridUi } from '../GridContext';
import { resolveHotkeys } from '../../features/hotkeys/useGridHotkeys';
import { IconClose } from '../Icons';
import type { EditingInternal } from '../../features/editing/useCellEditing';
import type { GridHotkeyAction } from '../../types';

/** The "?" dialog listing every keyboard shortcut. Traps focus and restores it on close. */
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();
const ui = useGridUi();
const format = useFormatForDisplay();
const el = ref<HTMLDivElement | null>(null);
const t = computed(() => ui.grid.locale);

let previous: HTMLElement | null = null;
watch(
  () => props.open,
  async (open) => {
    if (open) {
      previous = document.activeElement as HTMLElement | null;
      await nextTick();
      el.value?.querySelector<HTMLElement>('button')?.focus();
    } else {
      previous?.focus();
      previous = null;
    }
  },
);

const rows = computed(() => {
  const labels = t.value.shortcutLabels;
  const bindings = resolveHotkeys(ui.props.hotkeys);
  const out: [string, string][] = [
    [labels.navigate ?? '', '↑ ↓ ← → · Home · End · PgUp · PgDn'],
    [labels.extend ?? '', `${format('Shift')} + ↑ ↓ ← →`],
    [labels.sortHeader ?? '', format('Enter')],
    [labels.multiSort ?? '', format('Shift+Enter')],
  ];
  const editable = (ui.grid.editing as EditingInternal<Record<string, unknown>>).hasEditableColumns;
  if (editable) {
    out.push([labels.edit ?? '', `${format('Enter')} · F2`], [labels.cancelEdit ?? '', format('Escape')], [labels.nextCell ?? '', format('Tab')]);
  }
  for (const [action, hotkey] of Object.entries(bindings)) {
    // Paste and clear only do something when a column is editable.
    if (!editable && (action === 'paste' || action === 'clearCells')) continue;
    if (action === 'fillDown' && !(editable && ui.props.fillHandle)) continue;
    if (hotkey) out.push([labels[action as GridHotkeyAction] ?? action, format(hotkey as Parameters<typeof format>[0])]);
  }
  return out;
});

const onKeyDown = (e: KeyboardEvent) => {
  e.stopPropagation();
  if (e.key === 'Escape') emit('close');
  if (e.key === 'Tab') {
    e.preventDefault();
    el.value?.querySelector<HTMLElement>('button')?.focus();
  }
};
</script>

<template>
  <Teleport v-if="open && ui.portal" :to="ui.portal">
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-dg-overlay" @mousedown="emit('close')">
      <div
        ref="el"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dg-shortcuts-title"
        class="max-h-[80vh] w-[28rem] max-w-[90vw] overflow-auto rounded-dg bg-dg-menu p-4 text-dg-text shadow-dg-menu"
        @mousedown.stop
        @keydown="onKeyDown"
      >
        <div class="mb-3 flex items-center justify-between">
          <h2 id="dg-shortcuts-title" class="text-base font-semibold">{{ t.shortcutsTitle }}</h2>
          <button type="button" :aria-label="t.close" class="rounded p-1 hover:bg-dg-hover" @click="emit('close')">
            <IconClose />
          </button>
        </div>
        <table class="w-full text-sm">
          <tbody>
            <tr v-for="[label, keys] in rows" :key="label" class="border-b border-dg-border last:border-0">
              <td class="py-1.5 pe-4">{{ label }}</td>
              <td class="py-1.5 text-end">
                <kbd class="rounded border border-dg-border bg-dg-header px-1.5 py-0.5 font-dg text-xs">{{ keys }}</kbd>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </Teleport>
</template>
