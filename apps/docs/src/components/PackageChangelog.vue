<script setup lang="ts">
import type { Component } from 'vue';

// Changesets writes the package's CHANGELOG.md on each release; MDX renders it as markdown. A glob, not an import, so
// the docs still build before the first release that creates the file.
const files = import.meta.glob<{ default: Component }>('../../../../packages/datagrid/CHANGELOG.md', { eager: true });
const changelog = Object.values(files)[0]?.default;
// The file's own title (`# @gridwise/vue`) would be a second h1 under the page's.
const components = { h1: () => null };
</script>

<template>
  <component :is="changelog" v-if="changelog" :components="components" />
</template>
