<script setup lang="ts">
/** MDX links: internal paths use the router, links to a heading stay on the page, the rest open in a new tab. */
const { href = '' } = defineProps<{ href?: string }>();
</script>

<template>
  <RouterLink v-if="href.startsWith('/')" :to="href"><slot /></RouterLink>
  <a v-else-if="href.startsWith('#')" :href="href"><slot /></a>
  <a v-else :href="href" target="_blank" rel="noreferrer"><slot /></a>
</template>
