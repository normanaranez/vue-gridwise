import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef, type GridConfig } from '../../src';

interface Item {
  id: string;
  name: string;
  age: number;
  joined: string;
  city: string;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', age: 10, joined: '2024-01-02', city: 'Lima' },
  { id: 'b', name: 'Bob', age: 20, joined: '2024-02-02', city: 'Paris' },
  { id: 'c', name: 'Cleo', age: 30, joined: '2024-03-02', city: 'Lima' },
  { id: 'd', name: 'Dan', age: 40, joined: '2024-04-02', city: 'Oslo' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
  { accessorKey: 'city', header: 'City', meta: { filterType: 'set' } },
];
type Filters = GridConfig['columnFilters'];
const between: Filters = [{ id: 'age', value: { kind: 'number', op: 'greaterThan', value: 10, join: 'and', more: [{ op: 'lessThan', value: 40 }] } }];
const three: Filters = [{ id: 'age', value: { kind: 'number', op: 'equals', value: 10, join: 'or', more: [{ op: 'equals', value: 20 }, { op: 'equals', value: 40 }] } }];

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
const renderTwo = (props: Partial<DataGridProps<Item>> = {}) => renderGrid({ filterConditions: 2, ...props });

const rows = () => [...document.querySelectorAll('[role="row"][data-row-id]')].map((r) => r.getAttribute('data-row-id'));
const openPopup = async (label: string) => {
  await fireEvent.click(screen.getByRole('button', { name: `Filter ${label}` }));
  await screen.findByRole('dialog', { name: `Filter ${label}` });
};
const field = (name: string) => screen.getByLabelText(name);
const choose = async (name: string, op: string) => {
  await fireEvent.change(field(name), { target: { value: op } });
};
const type = async (name: string, value: string) => {
  await fireEvent.input(field(name), { target: { value } });
};
const pick = async (join: 'And' | 'Or') => {
  await fireEvent.click(screen.getByRole('radio', { name: join }));
};
const second = (label = 'Age') => screen.queryByRole('group', { name: `${label} Condition 2` });
const removeSecond = async () => {
  await fireEvent.click(within(second()!).getByRole('button', { name: 'Remove condition' }));
};
const setFilters = async (columnFilters: Filters) => {
  ref.value!.setConfig({ columnFilters });
  await nextTick();
};
const stored = () => ref.value!.getConfig().columnFilters;

describe('filterConditions', () => {
  it('without it there is one condition and the filter is what it was', async () => {
    renderGrid();
    await openPopup('Age');
    await type('Age Value', '10');
    expect(second()).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(onFilterChange.mock.calls).toEqual([[[{ id: 'age', value: { kind: 'number', op: 'equals', value: 10 } }], '']]);
  });

  it('the second condition appears once the first is complete, without taking the focus', async () => {
    renderTwo();
    await openPopup('Age');
    expect(second()).toBeNull();
    await choose('Age Condition', 'greaterThan');
    expect(second()).toBeNull();
    field('Age Value').focus();
    await type('Age Value', '10');
    expect(second()).toBeInTheDocument();
    expect(field('Age Value')).toHaveFocus();
    expect(screen.getByRole('radiogroup', { name: 'Age Combine conditions' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'And' })).toBeChecked();
    expect(field('Age Condition 2 Condition')).toHaveValue('equals');
    expect(field('Age Condition 2 Value')).toHaveValue(null);
    expect(within(second()!).queryByRole('button', { name: 'Remove condition' })).toBeNull();
  });

  it.each([
    ['Age', 'greaterThan', '10', 'lessThan', '40', { kind: 'number', op: 'greaterThan', value: 10, join: 'and', more: [{ op: 'lessThan', value: 40 }] }, ['b', 'c']],
    ['Name', 'contains', 'a', 'endsWith', 'n', { kind: 'text', op: 'contains', value: 'a', join: 'and', more: [{ op: 'endsWith', value: 'n' }] }, ['d']],
    ['Joined', 'after', '2024-01-02', 'before', '2024-04-02', { kind: 'date', op: 'after', value: '2024-01-02', join: 'and', more: [{ op: 'before', value: '2024-04-02' }] }, ['b', 'c']],
  ])('filters by both conditions: %s', async (label, op1, v1, op2, v2, value, shown) => {
    renderTwo();
    await openPopup(label);
    await choose(`${label} Condition`, op1);
    await type(`${label} Value`, v1);
    onFilterChange.mockClear();
    await choose(`${label} Condition 2 Condition`, op2);
    expect(onFilterChange).not.toHaveBeenCalled();
    expect(field(`${label} Condition 2 Condition`)).toHaveValue(op2);
    await type(`${label} Condition 2 Value`, v2);
    expect(onFilterChange.mock.calls).toEqual([[[{ id: label.toLowerCase(), value }], '']]);
    expect(rows()).toEqual(shown);
  });

  it('or can be chosen before the second value, and switched back', async () => {
    renderTwo();
    await openPopup('Age');
    await type('Age Value', '10');
    onFilterChange.mockClear();
    await pick('Or');
    expect(screen.getByRole('radio', { name: 'Or' })).toBeChecked();
    expect(onFilterChange).not.toHaveBeenCalled();
    await type('Age Condition 2 Value', '40');
    expect(rows()).toEqual(['a', 'd']);
    await pick('And');
    expect(rows()).toEqual([]);
  });

  it('shows one more field for "between" in the second condition', async () => {
    renderTwo();
    await openPopup('Age');
    await type('Age Value', '10');
    await pick('Or');
    await choose('Age Condition 2 Condition', 'between');
    await type('Age Condition 2 Value', '30');
    await type('Age Condition 2 To', '35');
    expect(rows()).toEqual(['a', 'c']);
  });

  it('removing the second condition keeps the first and moves the focus to its menu', async () => {
    renderTwo({ initialConfig: { columnFilters: between } });
    await openPopup('Age');
    await removeSecond();
    expect(stored()).toEqual([{ id: 'age', value: { kind: 'number', op: 'greaterThan', value: 10 } }]);
    expect(rows()).toEqual(['b', 'c', 'd']);
    expect(field('Age Condition')).toHaveFocus();
    expect(field('Age Condition 2 Value')).toHaveValue(null);
  });

  it('emptying the first condition filters by the second and leaves both where they are', async () => {
    renderTwo({ initialConfig: { columnFilters: between } });
    await openPopup('Age');
    await type('Age Value', '');
    expect(stored()).toEqual([{ id: 'age', value: { kind: 'number', op: 'lessThan', value: 40 } }]);
    expect(rows()).toEqual(['a', 'b', 'c']);
    expect(field('Age Condition')).toHaveValue('greaterThan');
    expect(field('Age Condition 2 Value')).toHaveValue(40);
    await type('Age Value', '20');
    expect(rows()).toEqual(['c']);
  });

  it('a date preset changes the first condition and keeps the second, which has its presets in the menu only', async () => {
    renderTwo({ initialConfig: { columnFilters: [{ id: 'joined', value: { kind: 'date', op: 'after', value: '2024-01-02', join: 'or', more: [{ op: 'blank' }] } }] } });
    await openPopup('Joined');
    expect(within(second('Joined')!).queryByRole('button', { name: 'Today' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(stored()).toEqual([{ id: 'joined', value: { kind: 'date', op: 'today', join: 'or', more: [{ op: 'blank' }] } }]);
  });

  it('Clear filter removes both conditions', async () => {
    renderTwo({ initialConfig: { columnFilters: between } });
    await openPopup('Age');
    await fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
    expect(stored()).toEqual([]);
    expect(second()).toBeNull();
  });

  it('shows the filter set from elsewhere while the popup is open', async () => {
    renderTwo();
    await openPopup('Age');
    await type('Age Value', '10');
    await choose('Age Condition 2 Condition', 'blank');
    await setFilters(between);
    expect(field('Age Condition')).toHaveValue('greaterThan');
    expect(field('Age Condition 2 Condition')).toHaveValue('lessThan');
    ref.value!.undo();
    await nextTick();
    expect(field('Age Condition 2 Condition')).toHaveValue('blank');
  });

  it('works in the sidebar, which shares the editor', async () => {
    renderTwo({ sidebar: { columns: false, filters: true }, initialConfig: { sidebarOpen: true, columnFilters: between } });
    expect(second()).toBeInTheDocument();
    await removeSecond();
    expect(rows()).toEqual(['b', 'c', 'd']);
  });

  it('set filters have no second condition', async () => {
    renderTwo({ initialConfig: { columnFilters: [{ id: 'city', value: { kind: 'set', values: ['Lima'] } }] } });
    await fireEvent.click(screen.getByRole('button', { name: 'Filter City' }));
    await screen.findByRole('dialog', { name: 'Filter City' });
    expect(screen.queryByRole('radio')).toBeNull();
  });
});

describe('a filter with several conditions, without filterConditions', () => {
  it('is applied, described and editable', async () => {
    renderGrid({ initialConfig: { columnFilters: between } });
    expect(rows()).toEqual(['b', 'c']);
    expect(screen.getByRole('region', { name: 'Active filters' })).toHaveTextContent(/Age ?> 10 and < 40/);
    await openPopup('Age');
    await type('Age Condition 2 Value', '30');
    expect(rows()).toEqual(['b']);
    await removeSecond();
    expect(second()).toBeNull();
    expect(field('Age Condition')).toHaveFocus();
  });

  it('shows a block for each of three conditions', async () => {
    renderGrid({ initialConfig: { columnFilters: three } });
    expect(rows()).toEqual(['a', 'b', 'd']);
    await openPopup('Age');
    expect(screen.getAllByRole('radiogroup')).toHaveLength(1);
    const third = screen.getByRole('group', { name: 'Age Condition 3' });
    await fireEvent.click(within(third).getByRole('button', { name: 'Remove condition' }));
    expect(rows()).toEqual(['a', 'b']);
    expect(field('Age Condition 2 Condition')).toHaveFocus();
  });

  it('is cleaned up when code sets it', async () => {
    renderGrid();
    await setFilters([{ id: 'age', value: { kind: 'number', op: 'equals', join: 'or', more: [{ op: 'greaterThan', value: 30 }, { op: 'equals' }] } }]);
    expect(stored()).toEqual([{ id: 'age', value: { kind: 'number', op: 'greaterThan', value: 30 } }]);
  });
});

describe('the floating filter row', () => {
  it('shows a filter with several conditions on a button that opens the popup', async () => {
    renderGrid({ floatingFilters: true, initialConfig: { columnFilters: between } });
    const cell = screen.getAllByRole('button', { name: 'Filter Age' }).find((b) => b.textContent !== '')!;
    expect(cell).toHaveTextContent('> 10 and < 40');
    expect(screen.queryByRole('spinbutton', { name: 'Filter Age' })).toBeNull();
    await fireEvent.click(cell);
    await screen.findByRole('dialog', { name: 'Filter Age' });
    await removeSecond();
    expect(screen.getByRole('spinbutton', { name: 'Filter Age' })).toHaveValue(10);
  });

  it('drops text still waiting to be applied when a filter with several conditions arrives', async () => {
    renderGrid({ floatingFilters: true });
    await fireEvent.input(screen.getByRole('spinbutton', { name: 'Filter Age' }), { target: { value: '7' } });
    await setFilters(between);
    await new Promise((r) => setTimeout(r, 400));
    expect(stored()).toEqual(between);
  });
});

describe('the popup', () => {
  it('opens where ResizeObserver is missing', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    try {
      renderGrid();
      await openPopup('Age');
      expect(field('Age Value')).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('stays on its side of the header while it fits there', async () => {
    let height = 300;
    const size = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => height);
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 600, 50, 20));
    try {
      renderGrid();
      await openPopup('Age');
      await new Promise((r) => requestAnimationFrame(r));
      const top = () => screen.getByRole('dialog', { name: 'Filter Age' }).style.top;
      // No room below the header (620 + 300 > 768), so it opens above.
      await waitFor(() => expect(top()).toBe('296px'));
      height = 100;
      await fireEvent(window, new Event('resize'));
      await waitFor(() => expect(top()).toBe('496px'));
    } finally {
      size.mockRestore();
      rect.mockRestore();
    }
  });
});

describe('a column with its own filterFn', () => {
  const custom: GridColumnDef<Item>[] = [{ accessorKey: 'age', header: 'Age', meta: { dataType: 'number' }, filterFn: () => true }];

  it('is not offered a second condition when the grid filters', async () => {
    renderTwo({ columns: custom });
    await openPopup('Age');
    await type('Age Value', '10');
    expect(second()).toBeNull();
  });

  it('is offered one when the server filters', async () => {
    renderTwo({ columns: custom, manualFiltering: true });
    await openPopup('Age');
    await type('Age Value', '10');
    expect(second()).toBeInTheDocument();
  });
});

describe('server data', () => {
  it('fetchPage gets finished conditions only', async () => {
    const seen: Filters[] = [];
    const fetchPage: DataGridProps<Item>['fetchPage'] = async ({ columnFilters }) => {
      seen.push(columnFilters);
      return { rows: data, nextCursor: null };
    };
    renderTwo({ data: undefined, fetchPage });
    await waitFor(() => expect(rows()).toHaveLength(4));
    await openPopup('Age');
    await type('Age Value', '10');
    await pick('Or');
    await choose('Age Condition 2 Condition', 'lessThan');
    await type('Age Condition 2 Value', '40');
    await waitFor(() =>
      expect(seen.at(-1)).toEqual([{ id: 'age', value: { kind: 'number', op: 'equals', value: 10, join: 'or', more: [{ op: 'lessThan', value: 40 }] } }]),
    );
    for (const filters of seen) for (const f of filters) for (const c of 'more' in f.value ? (f.value.more ?? []) : []) expect(c.value).toBeDefined();
  });
});
