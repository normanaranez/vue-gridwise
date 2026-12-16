import { render, screen } from '@testing-library/vue';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  dept: string;
  salary: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', dept: 'Sales', salary: 40000 },
  { id: 'b', name: 'Bob', dept: 'Tech', salary: 90000 },
];

/** Vue: props live in a shallowRef read by the host's render, so `rerender` replaces them like React's. */
const renderGrid = (columns: GridColumnDef<Item>[], extra: Partial<DataGridProps<Item>> = {}) => {
  const current = shallowRef<Partial<DataGridProps<Item>>>({ columns, data, ...extra });
  const Host = defineComponent(() => () => h(DataGrid<Item>, { getRowId: (r: Item) => r.id, height: 400, ...current.value } as never));
  const utils = render(Host);
  const rerender = async (next: Partial<DataGridProps<Item>>) => {
    current.value = next;
    await nextTick();
  };
  return { ...utils, rerender };
};
const cell = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const bg = (el: HTMLElement) => el.style.getPropertyValue('--dg-cell-bg');
const header = (name: string) => screen.getAllByRole('columnheader').find((h) => h.textContent?.includes(name))!;

describe('column colours', () => {
  it('a static cellBgColor colours every cell of the column and no other', () => {
    renderGrid([
      { accessorKey: 'name', header: 'Name', meta: { cellBgColor: '#eef2ff' } },
      { accessorKey: 'salary', header: 'Salary' },
    ]);
    expect(bg(cell('a', 'name'))).toBe('#eef2ff');
    expect(bg(cell('b', 'name'))).toBe('#eef2ff');
    expect(cell('a', 'name').hasAttribute('data-bg')).toBe(true);
    expect(bg(cell('a', 'salary'))).toBe('');
    expect(cell('a', 'salary').hasAttribute('data-bg')).toBe(false);
  });

  it('a cellBgColor function gets the value and source row, and null leaves the cell uncoloured', () => {
    const color = vi.fn((value: unknown) => (Number(value) < 50000 ? '#fee2e2' : null));
    renderGrid([
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'salary', header: 'Salary', meta: { cellBgColor: color } },
    ]);
    expect(bg(cell('a', 'salary'))).toBe('#fee2e2');
    expect(bg(cell('b', 'salary'))).toBe('');
    expect(cell('b', 'salary').hasAttribute('data-bg')).toBe(false);
    expect(color).toHaveBeenCalledWith(40000, data[0]);
  });

  it('cell colours follow new data', async () => {
    const columns: GridColumnDef<Item>[] = [
      { accessorKey: 'salary', header: 'Salary', meta: { cellBgColor: (v) => (Number(v) < 50000 ? '#fee2e2' : null) } },
    ];
    const { rerender } = renderGrid(columns);
    expect(bg(cell('b', 'salary'))).toBe('');
    await rerender({ columns, data: [data[0]!, { ...data[1]!, salary: 10 }] });
    expect(bg(cell('b', 'salary'))).toBe('#fee2e2');
  });

  it('group rows and footer totals are not coloured', () => {
    renderGrid(
      [
        { accessorKey: 'dept', header: 'Dept' },
        { accessorKey: 'salary', header: 'Salary', meta: { aggregation: 'sum', cellBgColor: '#fee2e2' } },
      ],
      { initialConfig: { grouping: ['dept'] }, showFooterTotals: true },
    );
    expect(document.querySelectorAll('[data-bg]')).toHaveLength(0);
  });

  it('headerBgColor colours the header cell', () => {
    renderGrid([
      { accessorKey: 'name', header: 'Name', meta: { headerBgColor: 'rgb(238, 242, 255)' } },
      { accessorKey: 'salary', header: 'Salary' },
    ]);
    expect(header('Name').style.backgroundColor).toBe('rgb(238, 242, 255)');
    expect(header('Salary').style.backgroundColor).toBe('');
  });
});
