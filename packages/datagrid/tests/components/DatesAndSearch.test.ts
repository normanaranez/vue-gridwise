import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref as vueRef } from 'vue';
import { afterEach, describe, expect, test } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  city: string;
  team: string;
  hired: Date;
  left: string | null;
  score: number;
}
const data: Item[] = [
  { id: 'a', name: 'José', city: 'Málaga', team: 'One', hired: new Date(2026, 2, 15), left: '2026-05-02', score: 5 },
  { id: 'b', name: 'Bob', city: 'Oslo', team: 'One', hired: new Date(2025, 6, 1), left: '2026-04-09', score: 7 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'city', header: 'Població', meta: { filterType: 'set' } },
  { accessorKey: 'hired', header: 'Hired', meta: { dataType: 'date', aggregation: 'min' } },
  { accessorKey: 'left', header: 'Left', meta: { dataType: 'date', aggregation: 'max' } },
  { accessorKey: 'score', header: 'Score', meta: { exportValue: (v) => `${String(v)} pts`, valueFormatter: () => 'formatted' } },
];

/** React's `act(() => …)`: Vue watchers run on the next tick. */
const act = async (fn: () => unknown) => {
  await fn();
  await nextTick();
};
async function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const grid = vueRef<DataGridRef<Item> | null>(null);
  render(defineComponent(() => () => h(DataGrid<Item>, { ref: grid, columns, data, getRowId: (r: Item) => r.id, height: 400, ...props } as never)));
  await nextTick();
  return { ref: { get current() { return grid.value; } } };
}
const names = () => [...document.querySelectorAll('[role="gridcell"][data-col-id="name"]')].map((c) => c.textContent?.trim());
const copyAll = async (ref: { current: { copySelection: () => Promise<string> } | null }) => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => undefined } });
  await act(async () => void fireEvent.click(screen.getByRole('checkbox', { name: 'Select all rows' })));
  let text = '';
  await act(async () => void (text = await ref.current!.copySelection()));
  return text.split('\n').map((l) => l.split('\t'));
};

const original = process.env.TZ;
afterEach(() => {
  if (original === undefined) delete process.env.TZ;
  else process.env.TZ = original;
});

describe('copied values', () => {
  test('a date is the day the grid shows, also east of UTC', async () => {
    process.env.TZ = 'Asia/Manila';
    const { ref } = await renderGrid({ selectionMode: 'multiple', data: [{ ...data[0]!, hired: new Date(2026, 2, 15) }] });
    expect((await copyAll(ref))[0]).toContain('2026-03-15');
  });

  test('exportValue wins over valueFormatter, as in exports', async () => {
    const { ref } = await renderGrid({ selectionMode: 'multiple' });
    expect((await copyAll(ref)).map((r) => r.at(-1))).toEqual(['5 pts', '7 pts']);
  });

  test("a tree row's name is copied without the indentation of exports", async () => {
    const { ref } = await renderGrid({
      selectionMode: 'multiple',
      treeData: { getParentId: (r) => (r.id === 'b' ? 'a' : null), getLabel: (r) => r.name, defaultExpanded: -1 },
    });
    expect((await copyAll(ref)).map((r) => r[0])).toEqual(['José', 'Bob']);
  });
});

describe('min and max of dates', () => {
  test('group rows show the earliest and latest date, from Dates and ISO strings', async () => {
    await renderGrid({ initialConfig: { grouping: ['team'] } });
    const text = document.querySelector('[role="grid"], [role="treegrid"]')!.textContent;
    expect(text).toContain('Jul 1, 2025');
    expect(text).toContain('May 2, 2026');
  });
});

describe('searches ignore accents', () => {
  test('the quick search', async () => {
    await renderGrid({ initialConfig: { globalFilter: 'jose' } });
    expect(names()).toEqual(['José']);
  });

  test("a set filter's list", async () => {
    await renderGrid();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Filter Població' })));
    const box = await screen.findByRole('textbox', { name: /^Població / });
    await act(async () => void fireEvent.input(box, { target: { value: 'malaga' } }));
    expect(screen.getByRole('checkbox', { name: /Málaga/ })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /Oslo/ })).toBeNull();
  });

  test('the column list in the sidebar', async () => {
    await renderGrid({ initialConfig: { sidebarOpen: true } });
    const box = await screen.findByRole('searchbox', { name: 'Search columns…' });
    await act(async () => void fireEvent.input(box, { target: { value: 'poblacio' } }));
    const panel = box.closest<HTMLElement>('[role="tabpanel"], section, aside, [role="region"]') ?? box.parentElement!.parentElement!;
    await waitFor(() => expect(within(panel).queryByText('Hired')).toBeNull());
    expect(within(panel).getByText('Població')).toBeInTheDocument();
  });
});
