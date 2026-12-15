<script setup lang="ts">
import { themes, type ThemeName } from '@gridwise/vue';
import { useDocsSettings, type DocsThemeName } from '../docsSettings';

/** Grid theme preset and text direction for every example on the site. */
withDefaults(defineProps<{ showLabel?: boolean }>(), { showLabel: false });
const settings = useDocsSettings();
const names = ['gridwise', ...(Object.keys(themes) as ThemeName[])] as DocsThemeName[];
const label = (t: DocsThemeName) =>
  t === 'gridwise'
    ? 'GridWise'
    : t === 'antd'
      ? 'Ant Design'
      : t === 'shadcn'
        ? 'shadcn/ui'
        : t === 'elementPlus'
          ? 'Element Plus'
          : t[0]!.toUpperCase() + t.slice(1);
const control =
  'h-9 rounded-[var(--radius-control)] border border-line bg-page px-2.5 text-sm text-heading transition-colors hover:bg-hover';
</script>

<template>
  <div class="flex items-center gap-2">
    <label class="flex items-center gap-2 text-sm">
      <span :class="showLabel ? 'text-fg-muted' : 'sr-only'">Grid theme</span>
      <select
        aria-label="Grid theme for examples"
        :value="settings.themeName.value"
        :class="control"
        @change="settings.setThemeName(($event.target as HTMLSelectElement).value as DocsThemeName)"
      >
        <option v-for="t in names" :key="t" :value="t">{{ label(t) }}</option>
      </select>
    </label>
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
