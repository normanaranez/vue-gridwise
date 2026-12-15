import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { h, nextTick, ref, defineComponent } from 'vue';
import { DataGrid, type GridColumnDef, type GridConfig, type ConfigChangeMeta } from '../../src';
import CellErrorBoundary from '../../src/components/Body/CellErrorBoundary.vue';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

/* --------------------------------- helpers -------------------------------- */

const renderGrid = (props: Record<string, unknown>) =>
  render(h(DataGrid<Person>, { getRowId: (r: Person) => r.id, ...props } as never));

const headerOf = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`);
  if (!el) throw new Error(`no header for ${id}`);
  return el;
};

const justifyOf = (el: Element | null | undefined): string | undefined => el?.className.match(/justify-(start|center|end)/)?.[1];

/** Alignment of the header label (its content wrapper). */
const headerAlign = (id: string) => justifyOf(headerOf(id).querySelector(':scope > div'));

/** Alignments of every rendered body cell of a column (deduplicated). */
const cellAligns = (id: string) => {
  const cells = Array.from(document.querySelectorAll(`[role="gridcell"][data-col-id="${id}"]`));
  expect(cells.length).toBeGreaterThan(0);
  return [...new Set(cells.map(justifyOf))];
};

const openColumnMenu = async (label: string) => {
  await userEvent.click(screen.getByRole('button', { name: `${label} column menu` }));
  return screen.findByRole('menu');
};

const bodyRowCount = () => document.querySelectorAll('[data-row-id]').length;

/** Text of one column's cells, in row order. */
const columnText = (id: string) =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-row-id]'))
    .sort((a, b) => Number(a.getAttribute('aria-rowindex')) - Number(b.getAttribute('aria-rowindex')))
    .map((row) => row.querySelector(`[role="gridcell"][data-col-id="${id}"]`)?.textContent ?? '');

/* -------------------------------- alignment ------------------------------- */

describe('alignment independence', () => {
  it('defaults: numbers right (header follows), text left', () => {
    renderGrid({ columns: flatColumns, data: makePeople(5) });
    expect(headerAlign('age')).toBe('end');
    expect(cellAligns('age')).toEqual(['end']);
    expect(headerAlign('firstName')).toBe('start');
    expect(cellAligns('firstName')).toEqual(['start']);
  });

  it('changing cell alignment from the header menu does not move the header label', async () => {
    const changes: ConfigChangeMeta[] = [];
    let last: GridConfig | undefined;
    renderGrid({
      columns: flatColumns,
      data: makePeople(5),
      onConfigChange: (c: GridConfig, change: ConfigChangeMeta) => {
        last = c;
        changes.push(change);
      },
    });
    const menu = await openColumnMenu('Age');
    await userEvent.click(within(menu).getByRole('menuitemcheckbox', { name: /Align left/ }));

    expect(cellAligns('age')).toEqual(['start']);
    expect(headerAlign('age')).toBe('end');
    expect(changes.find((c) => c.type === 'align')).toEqual({ type: 'align', columnId: 'age', target: 'cell', from: 'right', to: 'left' });
    expect(last?.alignment).toEqual({ age: { align: 'left' } });
  });

  it('a header alignment in config does not change the cells, and vice versa', () => {
    renderGrid({
      columns: flatColumns,
      data: makePeople(5),
      initialConfig: { alignment: { firstName: { headerAlign: 'right' }, lastName: { align: 'center' } } },
    });
    expect(headerAlign('firstName')).toBe('end');
    expect(cellAligns('firstName')).toEqual(['start']);
    expect(cellAligns('lastName')).toEqual(['center']);
    expect(headerAlign('lastName')).toBe('start');
  });

  it('meta.headerAlign and meta.align are independent', () => {
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name', meta: { align: 'right', headerAlign: 'center' } },
    ];
    renderGrid({ columns, data: makePeople(3) });
    expect(headerAlign('firstName')).toBe('center');
    expect(cellAligns('firstName')).toEqual(['end']);
  });

  it('aligning a group header from its menu changes only that group header', async () => {
    renderGrid({ columns: groupedColumns, data: makePeople(5) });
    expect(headerAlign('name')).toBe('center');
    const menu = await openColumnMenu('Name');
    // Group menus have no sort/filter entries and align the header itself.
    expect(within(menu).queryByRole('menuitemcheckbox', { name: /Sort ascending/ })).toBeNull();
    await userEvent.click(within(menu).getByRole('menuitemcheckbox', { name: /Align right/ }));

    expect(headerAlign('name')).toBe('end');
    expect(headerAlign('firstName')).toBe('start');
    expect(headerAlign('lastName')).toBe('start');
    expect(cellAligns('firstName')).toEqual(['start']);
    expect(cellAligns('lastName')).toEqual(['start']);
  });

  it('undo restores the previous alignment', async () => {
    // sortable: false isolates this from the menu-click-sorts bug below.
    const columns: GridColumnDef<Person>[] = [{ accessorKey: 'firstName', header: 'First name', meta: { sortable: false } }];
    renderGrid({ columns, data: makePeople(5), toolbarControls: { undoRedo: true } });
    const menu = await openColumnMenu('First name');
    await userEvent.click(within(menu).getByRole('menuitemcheckbox', { name: /Align center/ }));
    expect(cellAligns('firstName')).toEqual(['center']);
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(cellAligns('firstName')).toEqual(['start']);
    expect(headerAlign('firstName')).toBe('start');
  });
});

/* ------------------------- header popover click-through ------------------------ */

describe('header popovers', () => {
  it('choosing a header menu item does not sort the column', async () => {
    const onSortChange = vi.fn();
    renderGrid({ columns: flatColumns, data: makePeople(5), onSortChange });
    const menu = await openColumnMenu('First name');
    await userEvent.click(within(menu).getByRole('menuitemcheckbox', { name: /Align center/ }));
    expect(onSortChange).not.toHaveBeenCalled();
    expect(headerOf('firstName')).toHaveAttribute('aria-sort', 'none');
  });

  it('clicking inside the column filter popover does not sort the column', async () => {
    const onSortChange = vi.fn();
    renderGrid({ columns: flatColumns, data: makePeople(5), onSortChange });
    await userEvent.click(screen.getByRole('button', { name: 'Filter First name' }));
    const dialog = await screen.findByRole('dialog', { name: 'Filter First name' });
    await userEvent.click(dialog);
    expect(onSortChange).not.toHaveBeenCalled();
  });

  it('the menu sort items sort as labelled', async () => {
    const onSortChange = vi.fn();
    const columns: GridColumnDef<Person>[] = [{ accessorKey: 'lastName', header: 'Last name' }];
    renderGrid({ columns, data: makePeople(3), onSortChange });
    const menu = await openColumnMenu('Last name');
    await userEvent.click(within(menu).getByRole('menuitemcheckbox', { name: /Sort descending/ }));
    expect(onSortChange.mock.calls[0]?.[0]).toEqual([{ id: 'lastName', desc: true }]);
  });
});

/* ------------------------------ global search ----------------------------- */

describe('global search', () => {
  it('filters rows across columns after the debounce, and Escape clears it', async () => {
    const onFilterChange = vi.fn();
    renderGrid({ columns: flatColumns, data: makePeople(8), onFilterChange });
    expect(bodyRowCount()).toBe(8);
    const search = screen.getByRole('searchbox', { name: 'Search' });

    await userEvent.type(search, 'berlin');
    await waitFor(() => expect(bodyRowCount()).toBe(2));
    expect(columnText('city')).toEqual(['Berlin', 'Berlin']);
    expect(screen.getByText('2 of 8 rows')).toBeInTheDocument();
    expect(onFilterChange).toHaveBeenLastCalledWith([], 'berlin');

    await userEvent.type(search, '{Escape}');
    expect(search).toHaveValue('');
    await waitFor(() => expect(bodyRowCount()).toBe(8));
  });

  it('matches any column, e.g. a number', async () => {
    renderGrid({ columns: flatColumns, data: makePeople(8) });
    await userEvent.type(screen.getByRole('searchbox'), '27');
    await waitFor(() => expect(bodyRowCount()).toBe(1));
    expect(columnText('firstName')).toEqual(['First8']);
  });

  it('shows the empty state when nothing matches', async () => {
    renderGrid({ columns: flatColumns, data: makePeople(8), emptyState: h('span', 'nothing here') });
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(await screen.findByText('nothing here')).toBeInTheDocument();
    expect(bodyRowCount()).toBe(0);
  });

  it('the clear button resets the search', async () => {
    renderGrid({ columns: flatColumns, data: makePeople(8), initialConfig: { globalFilter: 'tokyo' } });
    expect(bodyRowCount()).toBe(2);
    expect(screen.getByRole('searchbox')).toHaveValue('tokyo');
    await userEvent.click(within(screen.getByRole('toolbar')).getByRole('button', { name: 'Clear search' }));
    expect(bodyRowCount()).toBe(8);
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('Escape right after typing is not undone by the pending debounced commit', async () => {
    renderGrid({ columns: flatColumns, data: makePeople(8) });
    const search = screen.getByRole('searchbox');
    await fireEvent.update(search, 'berlin');
    await fireEvent.keyDown(search, { key: 'Escape' });
    expect(search).toHaveValue('');
    await new Promise((r) => setTimeout(r, 400));
    await nextTick();
    expect(search).toHaveValue('');
    expect(bodyRowCount()).toBe(8);
  });
});

/* ---------------------------- CellErrorBoundary ---------------------------- */

describe('CellErrorBoundary', () => {
  let consoleWarn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    // Vue warns about errors caught in render; keep the test output clean.
    consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    consoleWarn.mockRestore();
  });

  // Vue swaps in the fallback on the next tick (React re-renders synchronously), so each test awaits it.
  it('renders the fallback for a throwing cell while the rest of the grid renders', async () => {
    const onRenderError = vi.fn<(e: unknown, info: { rowId: string; columnId: string }) => void>();
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name' },
      {
        accessorKey: 'city',
        header: 'City',
        cell: (ctx) => {
          if (ctx.row.original.id === '2') throw new Error('bad cell');
          return h('b', String(ctx.getValue()));
        },
      },
    ];
    renderGrid({ columns, data: makePeople(4), onRenderError });
    await nextTick();

    const grid = screen.getByRole('grid');
    expect(within(grid).getAllByRole('img', { name: 'Error' })).toHaveLength(1);
    const badRow = grid.querySelector('[data-row-id="2"]') as HTMLElement;
    expect(within(badRow).getByRole('img', { name: 'Error' })).toBeInTheDocument();
    expect(within(badRow).getByText('First2')).toBeInTheDocument();
    // Every other row and cell still renders.
    expect(within(grid).getByText('First1')).toBeInTheDocument();
    expect(within(grid).getByText('Paris')).toBeInTheDocument();
    expect(within(grid).getByText('Tokyo')).toBeInTheDocument();
    expect(within(grid).getByText('Lima')).toBeInTheDocument();
    expect(onRenderError).toHaveBeenCalledWith(expect.any(Error), { rowId: '2', columnId: 'city' });
  });

  it('retries rendering when resetKey changes', async () => {
    const Boom = defineComponent({
      props: { fail: Boolean },
      setup: (props) => () => {
        if (props.fail) throw new Error('x');
        return h('span', 'ok');
      },
    });
    const fail = ref(true);
    const { rerender } = render(CellErrorBoundary, {
      props: { resetKey: 1 },
      slots: { default: () => h(Boom, { fail: fail.value }), fallback: () => h('span', 'fallback') },
    });
    await nextTick();
    expect(screen.getByText('fallback')).toBeInTheDocument();
    fail.value = false;
    await nextTick();
    expect(screen.getByText('fallback')).toBeInTheDocument();
    await rerender({ resetKey: 2 });
    await nextTick();
    expect(screen.getByText('ok')).toBeInTheDocument();
  });

  it('catches non-Error throws (e.g. a thrown null)', async () => {
    const ThrowsNull = defineComponent({
      setup: () => () => {
        throw null;
      },
    });
    render(CellErrorBoundary, {
      slots: { default: () => h(ThrowsNull), fallback: () => h('span', 'fallback') },
    });
    await nextTick();
    expect(screen.getByText('fallback')).toBeInTheDocument();
  });
});

/* ----------------------------------- RTL ---------------------------------- */

describe('RTL', () => {
  it('sets dir="rtl" on the grid root', () => {
    renderGrid({ columns: flatColumns, data: makePeople(3), dir: 'rtl' });
    const root = screen.getByRole('grid').closest('.dg-root');
    expect(root).toHaveAttribute('dir', 'rtl');
    expect(screen.getByText('First1')).toBeInTheDocument();
  });

  it('leaves dir unset by default and sets ltr when asked', () => {
    const { unmount } = renderGrid({ columns: flatColumns, data: makePeople(3) });
    expect(screen.getByRole('grid').closest('.dg-root')).not.toHaveAttribute('dir');
    unmount();
    renderGrid({ columns: flatColumns, data: makePeople(3), dir: 'ltr' });
    expect(screen.getByRole('grid').closest('.dg-root')).toHaveAttribute('dir', 'ltr');
  });

  it('uses logical alignment classes, so "left" means start in RTL', () => {
    renderGrid({ columns: flatColumns, data: makePeople(3), dir: 'rtl' });
    const content = document.querySelector('[role="gridcell"][data-col-id="firstName"] .dg-cell-content');
    expect(content?.className).toContain('text-start');
  });
});

/* --------------------------------- sorting -------------------------------- */

describe('sorting from the header', () => {
  // Ages 24, 23, 22, 21, 20 in data order.
  const data = makePeople(5).reverse();

  it('click on a text column toggles ascending, then descending, then unsorted', async () => {
    const onSortChange = vi.fn();
    renderGrid({ columns: flatColumns, data, onSortChange });
    expect(headerOf('lastName')).toHaveAttribute('aria-sort', 'none');
    expect(columnText('lastName')).toEqual(['Last5', 'Last4', 'Last3', 'Last2', 'Last1']);

    await fireEvent.click(headerOf('lastName'));
    expect(headerOf('lastName')).toHaveAttribute('aria-sort', 'ascending');
    expect(columnText('lastName')).toEqual(['Last1', 'Last2', 'Last3', 'Last4', 'Last5']);
    expect(onSortChange).toHaveBeenLastCalledWith([{ id: 'lastName', desc: false }]);

    await fireEvent.click(headerOf('lastName'));
    expect(headerOf('lastName')).toHaveAttribute('aria-sort', 'descending');
    expect(columnText('lastName')).toEqual(['Last5', 'Last4', 'Last3', 'Last2', 'Last1']);

    await fireEvent.click(headerOf('lastName'));
    expect(headerOf('lastName')).toHaveAttribute('aria-sort', 'none');
    expect(columnText('lastName')).toEqual(['Last5', 'Last4', 'Last3', 'Last2', 'Last1']);
  });

  it('a numeric column also sorts ascending first (no TanStack auto desc-first)', async () => {
    renderGrid({ columns: flatColumns, data });
    await fireEvent.click(headerOf('age'));
    expect(headerOf('age')).toHaveAttribute('aria-sort', 'ascending');
    expect(columnText('age')).toEqual(['20', '21', '22', '23', '24']);
    await fireEvent.click(headerOf('age'));
    expect(headerOf('age')).toHaveAttribute('aria-sort', 'descending');
    expect(columnText('age')).toEqual(['24', '23', '22', '21', '20']);
  });

  it('Enter on a focused header sorts it', async () => {
    renderGrid({ columns: flatColumns, data });
    const header = headerOf('firstName');
    header.focus();
    await fireEvent.keyDown(header, { key: 'Enter', code: 'Enter' });
    expect(headerOf('firstName')).toHaveAttribute('aria-sort', 'ascending');
    expect(columnText('firstName')).toEqual(['First1', 'First2', 'First3', 'First4', 'First5']);
    await fireEvent.keyDown(headerOf('firstName'), { key: 'Enter', code: 'Enter' });
    expect(headerOf('firstName')).toHaveAttribute('aria-sort', 'descending');
  });

  it('Shift+Enter adds a column to a multi-sort', async () => {
    const onSortChange = vi.fn();
    renderGrid({ columns: flatColumns, data, onSortChange });
    await fireEvent.keyDown(headerOf('city'), { key: 'Enter', code: 'Enter' });
    await fireEvent.keyDown(headerOf('lastName'), { key: 'Enter', code: 'Enter', shiftKey: true });
    expect(onSortChange).toHaveBeenLastCalledWith([
      { id: 'city', desc: false },
      { id: 'lastName', desc: false },
    ]);
    expect(headerOf('city')).toHaveAttribute('aria-sort', 'ascending');
    expect(headerOf('lastName')).toHaveAttribute('aria-sort', 'ascending');
    // Plain Enter replaces the multi-sort.
    await fireEvent.keyDown(headerOf('firstName'), { key: 'Enter', code: 'Enter' });
    expect(onSortChange).toHaveBeenLastCalledWith([{ id: 'firstName', desc: false }]);
  });

  it('does not sort a column with sortable: false, or a group header', async () => {
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'age', header: 'Age', meta: { sortable: false } },
      ...groupedColumns.slice(0, 1),
    ];
    const onSortChange = vi.fn();
    renderGrid({ columns, data, onSortChange });
    await fireEvent.click(headerOf('age'));
    await fireEvent.keyDown(headerOf('age'), { key: 'Enter', code: 'Enter' });
    await fireEvent.click(headerOf('name'));
    expect(onSortChange).not.toHaveBeenCalled();
    expect(headerOf('age')).not.toHaveAttribute('aria-sort');
  });
});
