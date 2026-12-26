<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import { useGridUi } from '../GridContext';

/** Text box in place of a header's title. Enter or leaving it saves, Escape cancels, an empty name restores the original. */
const props = defineProps<{ id: string }>();
const emit = defineEmits<{ close: [] }>();
const ui = useGridUi();
const label = ui.grid.getLabel(props.id);
const el = ref<HTMLInputElement | null>(null);
let done = false;

// After the next tick: a closing menu gives focus back to its button first, which would blur the text box.
onMounted(async () => {
  await nextTick();
  el.value?.focus();
  el.value?.select();
});

const finish = (save: boolean, refocus: boolean) => {
  if (done) return;
  done = true;
  const input = el.value;
  if (save && input) ui.grid.actions.renameColumn(props.id, input.value);
  if (refocus) input?.closest<HTMLElement>('[role="columnheader"]')?.focus();
  emit('close');
};
const onKeyDown = (e: KeyboardEvent) => {
  // Enter that picks an IME suggestion belongs to the text.
  if (e.isComposing) return;
  if (e.key !== 'Enter' && e.key !== 'Escape') return;
  e.preventDefault();
  finish(e.key === 'Enter', true);
};
</script>

<template>
  <!-- The header sorts on click, drags on press and has its own context menu. -->
  <input
    ref="el"
    type="text"
    :value="label"
    :aria-label="ui.grid.locale.columnName(label)"
    class="w-full min-w-0 cursor-text rounded border border-dg-accent bg-dg-bg px-1 py-0.5 text-dg-text outline-none select-text"
    style="font: inherit"
    @click.stop
    @pointerdown.stop
    @contextmenu.stop
    @keydown.stop="onKeyDown"
    @blur="finish(true, false)"
  />
</template>
