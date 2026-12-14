import { fireEvent, render, screen, within } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  amount: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', amount: 10 },
  { id: 'b', name: 'Bob', amount: 20 },
  { id: 'c', name: 'Cy', amount: 30 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', cell: ({ getValue }) => h('b', String(getValue())) },
  { accessorKey: 'amount', header: 'Amount', meta: { valueFormatter: (v) => `$${String(v)}` } },
];
const top: Item[] = [{ id: 'mine', name: 'Me', amount: 99 }];
const bottom: Item[] = [{ id: 'total', name: 'Total', amount: 60 }];

const pinned = (side: 'top' | 'bottom') => Array.from(document.querySelectorAll<HTMLElement>(`[data-pinned="${side}"]`));
const dataRowTexts = () =>
  screen
    .getAllByRole('row')
    .filter((r) => r.hasAttribute('data-row-id') && !r.hasAttribute('data-pinned'))
    .map((r) => r.textContent);

type Props = Partial<DataGridProps<Item>> & Record<string, unknown>;

/**
 * Vue: props live in a shallowRef read by the host's render, so `rerender` replaces them like React's.
 * React's `ref` prop becomes a Vue template ref passed as `ref` (`renderGrid({ ref })`).
 */
function renderGrid(extra: Props = {}) {
  const current = shallowRef<Props>({ pinnedTopRows: top, pinnedBottomRows: bottom, ...extra });
  const Host = defineComponent(
    () => () => h(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 400, ...current.value } as never),
  );
  const utils = render(Host);
  const rerender = async (next: Props) => {
    current.value = next;
    await nextTick();
  };
  return { ...utils, rerender };
}

/** React's `act(() => …)`: await what it returns, then let Vue watchers run on the next tick. */
const act = async (fn: () => unknown) => {
  await fn();
  await nextTick();
};

describe('pinned rows', () => {
  it('pinned top and bottom rows render with the column renderers', async () => {
    renderGrid();
    expect(pinned('top')).toHaveLength(1);
    expect(pinned('bottom')).toHaveLength(1);
    expect(within(pinned('top')[0]!).getByText('Me').tagName).toBe('B');
    expect(pinned('top')[0]!.textContent).toContain('$99');
    expect(pinned('bottom')[0]!.textContent).toContain('$60');
  });

  it('pinned rows are not sorted or filtered with the data', async () => {
    renderGrid();
    await fireEvent.click(screen.getByRole('columnheader', { name: /Amount/ }));
    await fireEvent.click(screen.getByRole('columnheader', { name: /Amount/ }));
    expect(dataRowTexts()[0]).toContain('Cy');
    expect(pinned('top')[0]!.textContent).toContain('Me');
    // React's `fireEvent.change` on an input is its `onChange` (the `input` event); Vue's `update` sets the value and fires it.
    await fireEvent.update(screen.getByRole('searchbox'), 'zzz');
    expect(pinned('top')).toHaveLength(1);
    expect(pinned('bottom')).toHaveLength(1);
  });

  it('pinned rows are not selectable and not in export', async () => {
    const blobs: Blob[] = [];
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: (b: Blob) => (blobs.push(b), 'blob:test') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: () => undefined });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const gridRef = ref<DataGridRef<Item> | null>(null);
    renderGrid({ ref: gridRef, selectionMode: 'multiple' });
    expect(within(pinned('top')[0]!).queryByRole('checkbox')).toBeNull();
    await act(() => gridRef.value!.exportData({ format: 'csv' }));
    const csv = new TextDecoder().decode(new Uint8Array(await blobs.at(-1)!.arrayBuffer()));
    expect(csv).toContain('Ada');
    expect(csv).not.toContain('Me');
    expect(csv).not.toContain('Total');
    vi.restoreAllMocks();
  });

  it('a pinned row id equal to a data row id renders both', async () => {
    renderGrid({ pinnedTopRows: [{ id: 'a', name: 'Pinned Ada', amount: 1 }] });
    expect(pinned('top')[0]!.textContent).toContain('Pinned Ada');
    expect(dataRowTexts().some((t) => t?.includes('Ada') && !t.includes('Pinned'))).toBe(true);
  });

  it('classNames.pinnedRow styles pinned rows', async () => {
    renderGrid({ classNames: { pinnedRow: 'my-pin' } });
    expect(pinned('top')[0]!.className).toContain('my-pin');
    expect(pinned('bottom')[0]!.className).toContain('my-pin');
  });

  it('aria-rowcount counts pinned rows', async () => {
    renderGrid();
    // One header row, three data rows, two pinned rows.
    expect(screen.getByRole('grid').getAttribute('aria-rowcount')).toBe('6');
  });

  it('without pinned rows nothing extra renders', async () => {
    render(() => h(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 400 }));
    expect(document.querySelectorAll('[data-pinned]')).toHaveLength(0);
  });
});
