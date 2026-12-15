<script setup lang="ts">
import { ref } from 'vue';
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { currency, ordersFor, people, type Person } from './mockApi';

const usd = currency();
type Row = Person & { orderCount: number };
const rows: Row[] = people(100).map((p) => ({ ...p, orderCount: ordersFor(p.id).length }));

const columns: GridColumnDef<Row>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'orderCount', header: 'Orders', size: 100, meta: { dataType: 'number' } },
];

const last = ref('');
const onChange = (r: Row, open: boolean) => (last.value = `${open ? 'Opened' : 'Closed'} ${r.firstName} ${r.lastName}`);
</script>

<!-- One panel at a time, only for people with orders, at a fixed height that scrolls inside. -->
<template>
  <div style="display: grid; gap: 8px">
    <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
      :columns="columns"
      :data="rows"
      :get-row-id="(r) => r.id"
      :height="400"
      detail-expand-mode="single"
      :detail-height="140"
      :has-detail="(r) => r.orderCount > 0"
      @detail-expanded-change="onChange"
    >
      <template #detail="{ row }">
        <ul style="margin: 0; padding-inline-start: 18px; font-size: 13px">
          <li v-for="o in ordersFor(row.original.id)" :key="o.id">{{ o.date }}: {{ o.quantity }} × {{ o.product }} ({{ usd.format(o.total) }})</li>
        </ul>
      </template>
    </DataGrid>
    <p style="margin: 0; font-size: 13px" aria-live="polite">{{ last || 'Rows without orders have no arrow.' }}</p>
  </div>
</template>
