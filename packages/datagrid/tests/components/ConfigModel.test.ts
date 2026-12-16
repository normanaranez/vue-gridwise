import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue';
import { describe, expect, it } from 'vitest';
import { DataGrid, memoryStorageAdapter, type DataGridRef, type GridColumnDef, type GridConfig, type GridConfigInput, type GridView } from '../../src';

// Vue-only: `v-model:config` is React's `config` + `onConfigChange` pair as one binding.

interface Item {
  id: string;
  name: string;
  age: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', age: 50 },
  { id: 'b', name: 'Bob', age: 30 },
  { id: 'c', name: 'Cy', age: 40 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
];

const header = (name: string) => screen.getByRole('columnheader', { name: new RegExp(`^${name}`) });
const names = () =>
  screen
    .getAllByRole('row')
    .filter((r) => r.hasAttribute('data-row-id'))
    .map((r) => r.querySelector('[data-col-id="name"]')?.textContent);

function renderModel(initialConfig?: Partial<GridConfig>) {
  const config = shallowRef<GridConfigInput | undefined>();
  const api = ref<DataGridRef<Item> | null>(null);
  const Host = defineComponent(() => () =>
    h(DataGrid<Item>, {
      ref: api,
      columns,
      data,
      getRowId: (r: Item) => r.id,
      height: 400,
      initialConfig,
      config: config.value,
      'onUpdate:config': (c: GridConfig) => (config.value = c),
    } as never),
  );
  render(Host);
  return { config, api };
}

describe('v-model:config', () => {
  it('a sort from the header comes back through the model', async () => {
    const { config } = renderModel();
    await fireEvent.click(header('Age'));
    expect((config.value as GridConfig).sorting).toEqual([{ id: 'age', desc: false }]);
    expect(names()).toEqual(['Bob', 'Cy', 'Ada']);
  });

  it('setting the model from outside changes the grid', async () => {
    const { config } = renderModel();
    await fireEvent.click(header('Name'));
    config.value = { ...(config.value as GridConfig), sorting: [{ id: 'age', desc: true }] };
    await nextTick();
    await waitFor(() => expect(header('Age').getAttribute('aria-sort')).toBe('descending'));
    expect(names()).toEqual(['Ada', 'Cy', 'Bob']);
  });

  it('round trip: change, undo and redo all keep the model and the grid in step', async () => {
    const { config, api } = renderModel({ sorting: [{ id: 'name', desc: false }] });
    await fireEvent.click(header('Age'));
    expect((config.value as GridConfig).sorting).toEqual([{ id: 'age', desc: false }]);
    api.value!.undo();
    await nextTick();
    expect((config.value as GridConfig).sorting).toEqual([{ id: 'name', desc: false }]);
    expect(header('Name').getAttribute('aria-sort')).toBe('ascending');
    api.value!.redo();
    await nextTick();
    expect((config.value as GridConfig).sorting).toEqual([{ id: 'age', desc: false }]);
    expect(names()).toEqual(['Bob', 'Cy', 'Ada']);
  });
});

describe('storage', () => {
  it('a remounted grid restores the stored layout', async () => {
    const storage = memoryStorageAdapter();
    const props = { columns, data, getRowId: (r: Item) => r.id, height: 400, storage, storageKey: 'k' };
    const first = render(h(DataGrid<Item>, props as never));
    await fireEvent.click(header('Age'));
    await waitFor(() => expect([...storage.data.values()].join()).toContain('"age"'), { timeout: 2000 });
    first.unmount();
    render(h(DataGrid<Item>, props as never));
    await waitFor(() => expect(header('Age').getAttribute('aria-sort')).toBe('ascending'));
  });
});

// Vue-only: React tests views in `unit/views.test.ts` only; this drives the Views tab.
describe('views tab', () => {
  const builtIn: GridView = {
    id: 'oldest',
    name: 'Oldest first',
    readOnly: true,
    config: { version: 1, columnOrder: ['name', 'age'], columnSizing: {}, columnVisibility: {}, columnPinning: { left: [], right: [] }, sorting: [{ id: 'age', desc: true }], columnFilters: [], alignment: {} },
  };
  const renderViews = () =>
    render(
      h(DataGrid<Item>, {
        columns,
        data,
        getRowId: (r: Item) => r.id,
        height: 400,
        views: [builtIn],
        storage: memoryStorageAdapter(),
        sidebar: { tabs: ['views', 'columns'], defaultTab: 'views' },
        initialConfig: { sidebarOpen: true },
      } as never),
    );
  const list = () => screen.getByRole('list', { name: 'Views' });

  it('applying a built-in view changes the layout', async () => {
    renderViews();
    await fireEvent.click(within(list()).getByRole('button', { name: /^Oldest first/ }));
    await waitFor(() => expect(names()).toEqual(['Ada', 'Cy', 'Bob']));
    expect(within(list()).getByRole('button', { name: /^Oldest first/ }).getAttribute('aria-current')).toBe('true');
  });

  it('saving the layout as a new view adds it, and it can be deleted', async () => {
    renderViews();
    await fireEvent.click(header('Age'));
    await fireEvent.update(screen.getByPlaceholderText('My view'), 'Youngest');
    await fireEvent.click(screen.getByRole('button', { name: 'Save as new view' }));
    const item = within(list()).getByRole('button', { name: /^Youngest/ }).closest('li')!;
    // Delete takes a second click.
    await fireEvent.click(within(item as HTMLElement).getByRole('button', { name: 'Delete Youngest' }));
    await fireEvent.click(within(item as HTMLElement).getByRole('button', { name: 'Delete Youngest' }));
    expect(within(list()).queryByRole('button', { name: /^Youngest/ })).toBeNull();
  });
});
