<script lang="ts">
import { defineComponent, h, onBeforeUnmount, ref, watch, type PropType } from 'vue';
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { currency, fetchOrders, type Order, type Person } from './mockApi';

const usd = currency();

const orderColumns: GridColumnDef<Order>[] = [
  { accessorKey: 'date', header: 'Date', meta: { dataType: 'date' } },
  { accessorKey: 'product', header: 'Product', size: 180 },
  { accessorKey: 'quantity', header: 'Qty', size: 80, meta: { dataType: 'number' } },
  { accessorKey: 'total', header: 'Total', meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
];

/** Loads its own data when it mounts: panels only render while their row is on screen. */
const CustomerDetail = defineComponent({
  props: { person: { type: Object as PropType<Person>, required: true } },
  setup(props) {
    const orders = ref<Order[] | null>(null);
    let live = true;
    onBeforeUnmount(() => (live = false));
    watch(
      () => props.person.id,
      (id) => {
        orders.value = null;
        void fetchOrders(id).then((o) => {
          if (live && id === props.person.id) orders.value = o;
        });
      },
      { immediate: true },
    );
    const field = (label: string, value: string) => [h('dt', { style: { fontWeight: 600 } }, label), h('dd', { style: { margin: 0 } }, value)];
    return () => {
      const p = props.person;
      const list = orders.value;
      return h('div', { style: { display: 'grid', gridTemplateColumns: '220px 1fr', gap: '16px' } }, [
        h('dl', { style: { margin: 0, fontSize: '13px', display: 'grid', gap: '4px' } }, [
          ...field('Email', p.email),
          ...field('Title', p.title),
          ...field('Joined', p.joined),
        ]),
        list === null
          ? h('p', { style: { margin: 0, fontSize: '13px' } }, 'Loading orders…')
          : list.length === 0
            ? h('p', { style: { margin: 0, fontSize: '13px' } }, 'No orders yet.')
            : h(DataGrid<Order>, {
                toolbarControls: allToolbarControls,
                sidebar: allSidebarTabs,
                'aria-label': `Orders of ${p.firstName} ${p.lastName}`,
                columns: orderColumns,
                data: list,
                getRowId: (o: Order) => o.id,
                height: Math.min(220, 40 + list.length * 36),
              }),
      ]);
    };
  },
});
</script>

<script setup lang="ts">
import { people } from './mockApi';

const customers = people(300);

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department' },
  { accessorKey: 'city', header: 'City' },
  { accessorKey: 'status', header: 'Status', size: 120 },
];
</script>

<!--
  Click the arrow, or press Alt+Enter on any cell, to open a row. Tab moves into the open
  panel, and Escape brings you back to the row. The panel can hold anything, here a nested grid.
-->
<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="columns" :data="customers" :get-row-id="(r) => r.id" :height="480">
    <template #detail="{ row }">
      <CustomerDetail :person="row.original" />
    </template>
  </DataGrid>
</template>
