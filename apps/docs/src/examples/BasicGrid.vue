<script setup lang="ts">
import { DataGrid } from '@gridwise/vue'
</script>

<template>
  <DataGrid :columns="[]" :data="[]" :get-row-id="(_row: unknown, index: number) => String(index)" aria-label="Basic grid" />
</template>
