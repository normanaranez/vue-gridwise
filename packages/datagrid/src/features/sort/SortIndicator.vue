<script setup lang="ts">
import { IconArrowDown, IconArrowUp } from '../../components/Icons';

defineProps<{ direction: false | 'asc' | 'desc'; index: number; multi: boolean }>();
</script>

<template>
  <span v-if="direction" class="inline-flex items-center gap-0.5 text-dg-accent" aria-hidden="true">
    <IconArrowUp v-if="direction === 'asc'" />
    <IconArrowDown v-else />
    <span v-if="multi" class="min-w-3.5 rounded-full bg-dg-accent px-1 text-center text-[10px] leading-3.5 text-dg-accent-text">
      {{ index + 1 }}
    </span>
  </span>
</template>
