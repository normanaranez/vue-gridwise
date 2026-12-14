<script setup lang="ts">
/** MDX links: internal paths use the router, everything else opens in a new tab (as React's docs do). */
const { href = '' } = defineProps<{ href?: string }>();
</script>

<template>
  <RouterLink v-if="href.startsWith('/')" :to="href"><slot /></RouterLink>
  <a v-else :href="href" target="_blank" rel="noreferrer"><slot /></a>
</template>
