<script setup lang="ts">
import { computed } from 'vue';
import { DataGridThemeProvider } from '@gridwise/vue';
import { gridThemeFor } from '../brand/gridTheme';
import { useDocsSettings } from './docsSettings';

/** Applies the docs theme switcher to every grid inside. */
const { themeName, colorMode, dir } = useDocsSettings();
const theme = computed(() => gridThemeFor(themeName.value));
</script>

<template>
  <DataGridThemeProvider :theme="theme" :color-mode="colorMode">
    <div :dir="dir"><slot /></div>
  </DataGridThemeProvider>
</template>
