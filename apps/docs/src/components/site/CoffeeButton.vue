<script setup lang="ts">
import { BMC_URL } from '../../brand/links';
import { CoffeeIcon } from './Icons';
import { icon, pill } from './sponsorStyles';
</script>

<!-- Header link to Buy Me a Coffee. The label shows on wide screens; narrower ones keep it for screen readers only. -->
<template>
  <a :href="BMC_URL" target="_blank" rel="noreferrer" :class="pill" title="Buy me a coffee">
    <span :class="icon"><CoffeeIcon /></span>
    <span class="sr-only xl:not-sr-only">Buy me a coffee</span>
  </a>
</template>
