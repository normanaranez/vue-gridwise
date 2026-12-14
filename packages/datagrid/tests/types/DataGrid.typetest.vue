<script setup lang="ts">
// Type test against the *built* declarations (`@gridwise/vue` resolves to
// dist/types through the package's own exports). If the generic is lost in
// the build and `row` becomes `any`, the expected error below goes unused
// and `pnpm --filter @gridwise/vue typecheck:dist` fails.
import { DataGrid } from '@gridwise/vue';

interface Person {
  id: string;
  name: string;
}

const data: Person[] = [{ id: '1', name: 'Ada' }];
</script>

<template>
  <DataGrid :columns="[]" :data="data" :get-row-id="(row) => row.id" />
  <!-- @vue-expect-error `row` is a Person, so a field Person lacks must not compile -->
  <DataGrid :columns="[]" :data="data" :get-row-id="(row) => row.missing" />
</template>
