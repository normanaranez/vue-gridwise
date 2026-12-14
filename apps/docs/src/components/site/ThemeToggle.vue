<script setup lang="ts">
import { computed } from 'vue';
import { useDocsSettings, type ColorPreference } from '../docsSettings';
import { MonitorIcon, MoonIcon, SunIcon } from './Icons';

const NEXT: Record<ColorPreference, ColorPreference> = { system: 'light', light: 'dark', dark: 'system' };
const ICON = { system: MonitorIcon, light: SunIcon, dark: MoonIcon };

/** Cycles system → light → dark. The name says the current choice, so screen readers hear the state. */
const { colorPreference, setColorPreference } = useDocsSettings();
const icon = computed(() => ICON[colorPreference.value]);
</script>

<template>
  <button
    type="button"
    :aria-label="`Color theme: ${colorPreference}`"
    :title="`Theme: ${colorPreference} (click for ${NEXT[colorPreference]})`"
    class="flex size-9 items-center justify-center rounded-[var(--radius-control)] border border-line text-heading transition-colors hover:bg-hover"
    @click="setColorPreference(NEXT[colorPreference])"
  >
    <component :is="icon" />
  </button>
</template>
