<script setup lang="ts">
import { useDocsSettings } from '../docsSettings';

/** Text direction for every example on the site. The grid theme picker joins it with the theming slice. */
const settings = useDocsSettings();
const control =
  'h-9 rounded-[var(--radius-control)] border border-line bg-page px-2.5 text-sm text-heading transition-colors hover:bg-hover';
</script>

<template>
  <div class="flex items-center gap-2">
    <button
      type="button"
      :aria-pressed="settings.dir.value === 'rtl'"
      aria-label="Right-to-left examples"
      title="Show examples right-to-left"
      :class="`${control} font-mono text-xs`"
      @click="settings.setDir(settings.dir.value === 'rtl' ? 'ltr' : 'rtl')"
    >
      {{ settings.dir.value.toUpperCase() }}
    </button>
  </div>
</template>
