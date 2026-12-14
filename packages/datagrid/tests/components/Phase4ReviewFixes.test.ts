import { defineComponent, h, nextTick, reactive, ref } from 'vue';
import { fireEvent, render, screen } from '@testing-library/vue';
import { describe, expect, test } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

// Vue-only: fixes from the Phase 4 review. Each test failed before its fix.
interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
const data: Item[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' },
];
const base = { columns, getRowId: (r: Item) => r.id, height: 400 };
const expandButtons = () => screen.queryAllByRole('button', { name: 'Expand row' });
const settle = async () => {
  await nextTick();
  await nextTick();
};

describe('slots added or removed after mount', () => {
  test('a #detail slot added later turns master-detail on', async () => {
    const on = ref(false);
    render(defineComponent(() => () => h(DataGrid<Item>, { ...base, data }, on.value ? { detail: ({ row }: { row: { original: Item } }) => h('p', `Detail ${row.original.name}`) } : {})));
    expect(expandButtons()).toHaveLength(0);
    on.value = true;
    await settle();
    expect(expandButtons()).toHaveLength(2);
    await fireEvent.click(expandButtons()[0]!);
    expect(screen.getByText('Detail Ada')).toBeInTheDocument();
  });

  test('removing the #detail slot removes the expand column', async () => {
    const on = ref(true);
    render(defineComponent(() => () => h(DataGrid<Item>, { ...base, data }, on.value ? { detail: () => h('p', 'Detail') } : {})));
    expect(expandButtons()).toHaveLength(2);
    on.value = false;
    await settle();
    expect(expandButtons()).toHaveLength(0);
  });

  test('a #toolbar slot added later replaces the toolbar', async () => {
    const on = ref(false);
    render(defineComponent(() => () => h(DataGrid<Item>, { ...base, data }, on.value ? { toolbar: () => h('div', 'My toolbar') } : {})));
    expect(screen.queryByText('My toolbar')).toBeNull();
    on.value = true;
    await settle();
    expect(screen.getByText('My toolbar')).toBeInTheDocument();
  });

  test('an #empty slot added later replaces the empty text', async () => {
    const on = ref(false);
    render(defineComponent(() => () => h(DataGrid<Item>, { ...base, data: [] }, on.value ? { empty: () => h('p', 'Nothing here') } : {})));
    expect(screen.getByText('No rows to show')).toBeInTheDocument();
    on.value = true;
    await settle();
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });
});

describe('pinned rows changed in place', () => {
  test('push, splice and index assignment on pinnedTopRows render', async () => {
    const pinned = reactive<Item[]>([{ id: 'p1', name: 'Pin1' }]);
    render(defineComponent(() => () => h(DataGrid<Item>, { ...base, data, pinnedTopRows: pinned })));
    const pinnedRows = () => [...document.querySelectorAll('[data-pinned="top"]')].map((r) => r.textContent);
    expect(pinnedRows()).toEqual(['Pin1']);
    pinned.push({ id: 'p2', name: 'Pin2' });
    await settle();
    expect(pinnedRows()).toEqual(['Pin1', 'Pin2']);
    pinned.splice(0, 1, { id: 'p3', name: 'Pin3' });
    await settle();
    expect(pinnedRows()).toEqual(['Pin3', 'Pin2']);
    pinned[1] = { id: 'p4', name: 'Pin4' };
    await settle();
    expect(pinnedRows()).toEqual(['Pin3', 'Pin4']);
  });
});

describe('render props that are set but empty', () => {
  test('emptyState: null shows the built-in empty text, as in React', () => {
    render(h(DataGrid<Item>, { ...base, data: [], emptyState: null }));
    expect(screen.getByText('No rows to show')).toBeInTheDocument();
  });
});

describe('row drag turned off while a row is lifted', () => {
  test('keys are no longer swallowed', async () => {
    const on = ref(true);
    render(defineComponent(() => () => h(DataGrid<Item>, { ...base, data, rowDrag: on.value })));
    const grip = document.querySelector<HTMLElement>('[data-row-id="a"] [data-dg-drag-handle]')!;
    grip.focus();
    await fireEvent.keyDown(grip, { key: ' ' });
    on.value = false;
    await settle();
    const event = new KeyboardEvent('keydown', { key: 'x', bubbles: true, cancelable: true });
    expect(document.body.dispatchEvent(event)).toBe(true);
  });
});
