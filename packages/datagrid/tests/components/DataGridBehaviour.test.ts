import { fireEvent, render, screen, within } from '@testing-library/vue';
import { h, nextTick, ref, defineComponent } from 'vue';
import { DataGrid, type GridColumnDef } from '../../src';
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

/** Text of one column's cells, in row order. */
const columnText = (id: string) =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-row-id]'))
    .sort((a, b) => Number(a.getAttribute('aria-rowindex')) - Number(b.getAttribute('aria-rowindex')))
    .map((row) => row.querySelector(`[role="gridcell"][data-col-id="${id}"]`)?.textContent ?? '');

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
