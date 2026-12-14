<script setup lang="ts">
import { computed } from 'vue';
import { useGridUi } from '../../components/GridContext';
import { IconGrip } from '../../components/Icons';

/** Offset from the pointer, so the preview never sits under it (and never hides the row being pointed at). */
const OFFSET = 12;

/**
 * Follows the pointer during a pointer drag: which row is held, and where it will land. Screen readers get the same
 * through announcements, so it's hidden from them.
 */
const ui = useGridUi();
const s = computed(() => {
  const st = ui.rowDrag.state;
  return st && st.mode === 'pointer' && st.x !== undefined && st.y !== undefined && ui.rowDrag.previewText && ui.portal ? st : null;
});
</script>

<template>
  <Teleport v-if="s && ui.portal" :to="ui.portal">
    <div
      aria-hidden="true"
      data-dg-drag-preview=""
      :data-drop="s.target?.position"
      class="dg-drag-preview pointer-events-none fixed z-50 flex max-w-72 items-center gap-2 rounded-md border border-dg-border bg-dg-menu px-2.5 py-1.5 text-sm text-dg-text shadow-lg"
      :style="{ left: 0, top: 0, transform: `translate(${s.x! + OFFSET}px, ${s.y! + OFFSET}px)` }"
    >
      <IconGrip aria-hidden="true" class="size-3.5 shrink-0 text-dg-muted" />
      <span class="truncate">{{ ui.rowDrag.previewText }}</span>
    </div>
  </Teleport>
</template>
