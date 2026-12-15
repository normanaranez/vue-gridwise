<script lang="ts">
import { defineComponent, h, ref, type PropType } from 'vue';
import type { Person } from './mockApi';

const inputStyle = { padding: '4px 6px', border: '1px solid #94a3b8', borderRadius: '4px' };

const EditPanel = defineComponent({
  props: { person: { type: Object as PropType<Person>, required: true } },
  emits: { save: (_next: Person) => true },
  setup(props, { emit }) {
    const title = ref(props.person.title);
    const status = ref(props.person.status);
    return () =>
      h(
        'form',
        {
          style: { display: 'flex', gap: '12px', alignItems: 'end', flexWrap: 'wrap', fontSize: '13px' },
          onSubmit: (e: Event) => {
            e.preventDefault();
            emit('save', { ...props.person, title: title.value, status: status.value });
          },
        },
        [
          h('label', { style: { display: 'grid', gap: '4px' } }, [
            'Title',
            h('input', {
              value: title.value,
              style: inputStyle,
              onInput: (e: Event) => (title.value = (e.target as HTMLInputElement).value),
            }),
          ]),
          h('label', { style: { display: 'grid', gap: '4px' } }, [
            'Status',
            h(
              'select',
              {
                value: status.value,
                style: { padding: '4px 6px' },
                onChange: (e: Event) => (status.value = (e.target as HTMLSelectElement).value as Person['status']),
              },
              [h('option', { value: 'active' }, 'Active'), h('option', { value: 'on-leave' }, 'On leave'), h('option', { value: 'inactive' }, 'Inactive')],
            ),
          ]),
          h('button', { type: 'submit', style: { padding: '4px 12px', border: '1px solid #94a3b8', borderRadius: '4px' } }, 'Save'),
        ],
      );
  },
});
</script>

<script setup lang="ts">
import { shallowRef } from 'vue';
import { DataGrid, type GridColumnDef } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { people } from './mockApi';

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'title', header: 'Title' },
  { accessorKey: 'status', header: 'Status', size: 120 },
];

const rows = shallowRef(people(100));
const save = (next: Person) => (rows.value = rows.value.map((r) => (r.id === next.id ? next : r)));
</script>

<!-- A form in the panel. Typing here never triggers grid shortcuts, and Escape returns to the row. -->
<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs" :columns="columns" :data="rows" :get-row-id="(r) => r.id" :height="420">
    <template #detail="{ row }">
      <EditPanel :person="row.original" @save="save" />
    </template>
  </DataGrid>
</template>
