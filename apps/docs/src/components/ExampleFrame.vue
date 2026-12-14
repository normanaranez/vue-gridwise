<script setup lang="ts">
import { useDocsSettings } from './docsSettings';

// Applies the docs settings to every example. The grid theme provider wraps this
// once the library's theming is ported.
const { dir } = useDocsSettings();
</script>

<template>
  <div :dir="dir"><slot /></div>
</template>
