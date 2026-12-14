<script setup lang="ts">
import { SPONSOR_URL } from '../../brand/links';
import { HeartIcon } from './Icons';
import { icon, pill } from './sponsorStyles';
</script>

<!-- Header link to GitHub Sponsors. The heart is mint (the logo's growth colour) in dark mode and blue in light mode. -->
<template>
  <a :href="SPONSOR_URL" target="_blank" rel="noreferrer" :class="pill">
    <span :class="icon"><HeartIcon /></span>
    Sponsor
  </a>
</template>
