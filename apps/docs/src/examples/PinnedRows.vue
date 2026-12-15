<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(300);
const blank: Person = { ...data[0]!, id: '', firstName: '', lastName: '', email: '', title: '', city: '', country: '', department: '' };

// "You" stays on top, the totals stay at the bottom, and both scroll sideways with the columns.
const you: Person = { ...data[42]!, id: 'you', firstName: 'You', lastName: '(signed in)' };
const totals: Person = {
  ...blank,
  id: 'totals',
  firstName: 'Total',
  lastName: `${data.length} people`,
  age: Math.round(data.reduce((sum, p) => sum + p.age, 0) / data.length),
  salary: data.reduce((sum, p) => sum + p.salary, 0),
};
</script>

<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="personColumns" :data="data" :get-row-id="(r) => r.id" :height="460" :pinned-top-rows="[you]" :pinned-bottom-rows="[totals]" />
</template>
