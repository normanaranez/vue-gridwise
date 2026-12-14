<script setup lang="ts">
// Type test against the *built* declarations (`@gridwise/vue` resolves to
// dist/types through the package's own exports). If the generic is lost in
// the build and `row` becomes `any`, the expected error below goes unused
// and `pnpm --filter @gridwise/vue typecheck:dist` fails.
import { DataGrid, type DataGridComponentProps } from '@gridwise/vue';

interface Person {
  id: string;
  name: string;
}

const data: Person[] = [{ id: '1', name: 'Ada' }];
// A wrapper's props: the built package exports the component's own prop type.
const wrapperProps: Pick<DataGridComponentProps<Person>, 'data' | 'getRowId'> = { data, getRowId: (row) => row.id };
// @ts-expect-error notification callbacks are events, not component props
const notAProp: DataGridComponentProps<Person>['onSelectionChange'] = undefined;
void wrapperProps;
void notAProp;
</script>

<template>
  <DataGrid :columns="[]" :data="data" :get-row-id="(row) => row.id" />
  <!-- @vue-expect-error `row` is a Person, so a field Person lacks must not compile -->
  <DataGrid :columns="[]" :data="data" :get-row-id="(row) => row.missing" />
</template>
