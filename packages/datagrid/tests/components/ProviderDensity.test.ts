import { render } from '@testing-library/vue';
import { h, nextTick, ref as vueRef } from 'vue';
import { describe, expect, it } from 'vitest';
import { DataGrid, DataGridThemeProvider, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const api = vueRef<DataGridRef<Item> | null>(null);
  render(() =>
    h(DataGridThemeProvider, { density: 'compact' }, () =>
      h(DataGrid<Item>, { ref: api, columns, data: [{ id: 'a', name: 'Ada' }], getRowId: (r: Item) => r.id, height: 300, ...props } as never),
    ),
  );
  return {
    get current() {
      return api.value;
    },
  };
}
const shown = () => document.querySelector('[data-dg-density]')!.getAttribute('data-dg-density');

describe('density on DataGridThemeProvider', () => {
  it('is the density a grid starts with', () => {
    const ref = renderGrid();
    expect(shown()).toBe('compact');
    expect(ref.current!.getConfig().density).toBe('compact');
  });

  it('gives way to the grid’s own initialConfig, which keeps its other settings', () => {
    renderGrid({ initialConfig: { density: 'comfortable' } });
    expect(shown()).toBe('comfortable');
  });

  it('works beside an initialConfig that says nothing about density', () => {
    const ref = renderGrid({ initialConfig: { sorting: [{ id: 'name', desc: true }] } });
    expect(shown()).toBe('compact');
    expect(ref.current!.getConfig().sorting).toEqual([{ id: 'name', desc: true }]);
  });

  it('gives way to the user’s choice, and is what resetting goes back to', async () => {
    const ref = renderGrid();
    ref.current!.setConfig({ density: 'standard' });
    await nextTick();
    expect(shown()).toBe('standard');
    ref.current!.resetConfig();
    await nextTick();
    expect(shown()).toBe('compact');
  });
});
