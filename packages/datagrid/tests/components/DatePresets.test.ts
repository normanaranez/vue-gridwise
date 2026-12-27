import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { defineComponent, h, shallowRef } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  joined: string;
}
const now = new Date();
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const data: Item[] = [
  { id: 'today', name: 'Ada', joined: dayKey(now) },
  { id: 'lastMonth', name: 'Bob', joined: dayKey(new Date(now.getFullYear(), now.getMonth() - 1, 15)) },
  { id: 'old', name: 'Cleo', joined: '2001-02-03' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];
const DATES = ['On', 'Before', 'After', 'Between'];
const BLANKS = ['Blank', 'Not blank'];

const ref = shallowRef<DataGridRef<Item> | null>(null);
const onFilterChange = vi.fn();
beforeEach(() => onFilterChange.mockClear());
/** Renders the grid through a parent so the exposed API lands in `ref` (React's `createRef`). */
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) =>
  render(
    defineComponent({
      setup: () => () => h(DataGrid<Item>, { ref, columns, data, getRowId: (r: Item) => r.id, height: 300, onFilterChange, ...props } as never),
    }),
  );

const rows = () => [...document.querySelectorAll('[role="row"][data-row-id]')].map((r) => r.getAttribute('data-row-id'));
const openPopup = async () => {
  await fireEvent.click(screen.getByRole('button', { name: 'Filter Joined' }));
  await screen.findByRole('dialog', { name: 'Filter Joined' });
};
const menu = () => [...(screen.getByLabelText('Joined Condition') as HTMLSelectElement).options].map((o) => o.text);
const buttons = () => {
  const group = screen.queryByRole('group', { name: 'Joined' });
  return group && within(group).getAllByRole('button').map((b) => b.textContent!.trim());
};

describe('dateFilterPresets', () => {
  it('offers the usual three without it', async () => {
    renderGrid();
    await openPopup();
    expect(buttons()).toEqual(['Today', 'Last 7 days', 'This month']);
    expect(menu()).toEqual([...DATES, 'Today', 'Last 7 days', 'This month', ...BLANKS]);
  });

  it('offers the chosen ones, in their order, and they filter', async () => {
    renderGrid({ dateFilterPresets: ['lastYear', 'lastMonth', 'today'] });
    await openPopup();
    expect(buttons()).toEqual(['Last year', 'Last month', 'Today']);
    expect(menu()).toEqual([...DATES, 'Last year', 'Last month', 'Today', ...BLANKS]);
    await fireEvent.click(screen.getByRole('button', { name: 'Last month' }));
    expect(screen.getByRole('button', { name: 'Last month' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByLabelText('Joined Value')).toBeNull();
    expect(rows()).toEqual(['lastMonth']);
    expect(onFilterChange.mock.calls).toEqual([[[{ id: 'joined', value: { kind: 'date', op: 'lastMonth' } }], '']]);
  });

  it('an empty list leaves the presets out', async () => {
    renderGrid({ dateFilterPresets: [] });
    await openPopup();
    expect(buttons()).toBeNull();
    expect(menu()).toEqual([...DATES, ...BLANKS]);
  });

  it('a stored preset that is not offered still filters, shows its name and is in the menu', async () => {
    renderGrid({ dateFilterPresets: ['today'], initialConfig: { columnFilters: [{ id: 'joined', value: { kind: 'date', op: 'lastMonth' } }] } });
    expect(rows()).toEqual(['lastMonth']);
    expect(screen.getByRole('region', { name: 'Active filters' })).toHaveTextContent('Last month');
    await openPopup();
    expect(buttons()).toEqual(['Today']);
    expect(screen.getByLabelText('Joined Condition')).toHaveValue('lastMonth');
    expect(menu()).toEqual([...DATES, 'Today', 'Last month', ...BLANKS]);
  });

  it('a preset chosen after a date does not show that date in the chip', async () => {
    renderGrid();
    await openPopup();
    await fireEvent.input(screen.getByLabelText('Joined Value'), { target: { value: '2001-02-03' } });
    await fireEvent.change(screen.getByLabelText('Joined Condition'), { target: { value: 'today' } });
    expect(rows()).toEqual(['today']);
    const chips = screen.getByRole('region', { name: 'Active filters' });
    expect(chips).toHaveTextContent('Today');
    expect(chips).not.toHaveTextContent('2001');
  });

  it('the floating row does not show the date of a preset', async () => {
    renderGrid({ floatingFilters: true, initialConfig: { columnFilters: [{ id: 'joined', value: { kind: 'date', op: 'today', value: '2001-02-03' } }] } });
    expect(rows()).toEqual(['today']);
    expect(document.querySelector('[role="gridcell"] input[type="date"]')).toHaveValue('');
  });

  it('a date typed in the floating row takes the place of a preset', async () => {
    renderGrid({ floatingFilters: true, initialConfig: { columnFilters: [{ id: 'joined', value: { kind: 'date', op: 'today' } }] } });
    const input = document.querySelector('[role="gridcell"] input[type="date"]')!;
    await fireEvent.input(input, { target: { value: '2001-02-03' } });
    await waitFor(() => expect(rows()).toEqual(['old']));
  });
});
