import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef, type RowDropEvent } from '../../src';

interface Item {
  id: string;
  name: string;
  parentId?: string | null;
}

const items: Item[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' },
  { id: 'c', name: 'Cy' },
  { id: 'd', name: 'Di' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];

/**
 * Vue: props live in a shallowRef read by the host's render, so `rerender` replaces them like React's.
 * `onRowDrop` is the `row-drop` emit, bound as a listener prop with React's exact argument.
 */
function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const onRowDrop = vi.fn<(e: RowDropEvent<Item>) => void>();
  const current = shallowRef<Partial<DataGridProps<Item>>>({ rowDrag: true, onRowDrop, ...props });
  const Host = defineComponent(() => () =>
    h(DataGrid<Item>, { columns, data: items, getRowId: (r: Item) => r.id, height: 400, ...current.value } as never),
  );
  const utils = render(Host);
  const rerender = async (next: Partial<DataGridProps<Item>>) => {
    current.value = next;
    await nextTick();
  };
  return { onRowDrop, ...utils, rerender };
}

/** React's `act(() => …)`: Vue watchers run on the next tick. */
const act = async (fn: () => unknown) => {
  fn();
  await nextTick();
};

const rowEl = (id: string) => document.querySelector<HTMLElement>(`[data-row-id="${id}"]`)!;
const handleOf = (id: string) => rowEl(id).querySelector<HTMLButtonElement>('[data-dg-drag-handle]')!;
const announcer = () => document.querySelector('.dg-sr[role="status"]');
const key = (k: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key: k });
const dropOf = (fn: ReturnType<typeof renderGrid>['onRowDrop']) => {
  const e = fn.mock.calls.at(-1)?.[0];
  return e && `${e.rowId} ${e.position} ${e.targetRowId}`;
};
const lift = async (id: string) => {
  await act(() => handleOf(id).focus());
  await key(' ');
};
/** Vue's `fireEvent` returns a promise, so a "was the default allowed" check dispatches the event itself. */
const keyDownAllowed = (el: HTMLElement, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

describe('row drag', () => {
  test('without rowDrag there are no grips', async () => {
    renderGrid({ rowDrag: false });
    expect(document.querySelector('[data-dg-drag-handle]')).toBeNull();
  });

  test('each row has a grip named for screen readers', async () => {
    renderGrid();
    expect(screen.getAllByRole('button', { name: 'Drag to move row' })).toHaveLength(4);
  });

  test('keyboard: pick up, move down, drop', async () => {
    const { onRowDrop } = renderGrid();
    await lift('b');
    await key('ArrowDown');
    await key(' ');
    expect(onRowDrop).toHaveBeenCalledTimes(1);
    expect(dropOf(onRowDrop)).toBe('b after c');
    expect(onRowDrop.mock.calls[0]![0].row).toBe(items[1]);
    expect(onRowDrop.mock.calls[0]![0].targetRow).toBe(items[2]);
  });

  test('keyboard: moving up past the first row drops before it', async () => {
    const { onRowDrop } = renderGrid();
    await lift('b');
    await key('ArrowUp');
    await key('ArrowUp');
    await key('Enter');
    expect(dropOf(onRowDrop)).toBe('b before a');
  });

  test('each step is announced', async () => {
    renderGrid();
    await lift('b');
    await waitFor(() => expect(announcer()).toHaveTextContent('Picked up Bob.'));
    await key('ArrowDown');
    await waitFor(() => expect(announcer()).toHaveTextContent('Bob: after Cy'));
    await key(' ');
    await waitFor(() => expect(announcer()).toHaveTextContent('Moved Bob after Cy'));
  });

  test('the drop position is shown on the target row', async () => {
    renderGrid();
    await lift('b');
    await key('ArrowDown');
    expect(rowEl('c')).toHaveAttribute('data-drop', 'after');
    expect(rowEl('b')).toHaveAttribute('data-dragging');
  });

  test('Escape cancels', async () => {
    const { onRowDrop } = renderGrid();
    await lift('b');
    await key('ArrowDown');
    await key('Escape');
    expect(onRowDrop).not.toHaveBeenCalled();
    expect(rowEl('c')).not.toHaveAttribute('data-drop');
    await waitFor(() => expect(announcer()).toHaveTextContent('Move of Bob cancelled'));
  });

  test('dropping without moving changes nothing', async () => {
    const { onRowDrop } = renderGrid();
    await lift('b');
    await key(' ');
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('while a row is lifted, Space and the arrows do not select rows or move cell focus', async () => {
    const onSelectionChange = vi.fn();
    const { onRowDrop } = renderGrid({ selectionMode: 'multiple', onSelectionChange });
    const cell = rowEl('a').querySelector<HTMLElement>('[data-col-id="name"]')!;
    await fireEvent.mouseDown(cell);
    await fireEvent.mouseUp(cell);
    onSelectionChange.mockClear();
    await lift('b');
    await key('ArrowDown');
    await key('ArrowDown');
    await key(' ');
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(rowEl('a').querySelector('[data-col-id="name"]')).toHaveAttribute('data-focused', 'true');
    expect(dropOf(onRowDrop)).toBe('b after d');
  });

  test('canDropRow removes positions', async () => {
    const { onRowDrop } = renderGrid({ canDropRow: (e) => e.targetRowId !== 'c' });
    await lift('b');
    await key('ArrowDown');
    await key(' ');
    expect(dropOf(onRowDrop)).toBe('b after d');
  });

  test('grips are disabled while the grid is sorted', async () => {
    const { onRowDrop } = renderGrid({ initialConfig: { sorting: [{ id: 'name', desc: true }] } });
    expect(handleOf('b')).toHaveAttribute('aria-disabled', 'true');
    await lift('b');
    await key('ArrowDown');
    await key(' ');
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('only the focused row\'s grip is in the tab order', async () => {
    renderGrid();
    const cell = rowEl('c').querySelector<HTMLElement>('[data-col-id="name"]')!;
    await fireEvent.mouseDown(cell);
    await fireEvent.mouseUp(cell);
    expect(handleOf('c').tabIndex).toBe(0);
    expect(handleOf('b').tabIndex).toBe(-1);
  });

  test('pointer: drag a grip over the lower half of a row to drop after it', async () => {
    const { onRowDrop } = renderGrid();
    const target = rowEl('c');
    target.getBoundingClientRect = () => ({ top: 100, bottom: 140, height: 40, left: 0, right: 300, width: 300, x: 0, y: 100, toJSON: () => ({}) });
    const original = document.elementFromPoint;
    document.elementFromPoint = () => target;
    try {
      await fireEvent.mouseDown(handleOf('a'), { button: 0, clientX: 10, clientY: 20 });
      await fireEvent.mouseMove(document, { clientX: 10, clientY: 135 });
      expect(rowEl('c')).toHaveAttribute('data-drop', 'after');
      await fireEvent.mouseUp(document, { clientX: 10, clientY: 135 });
    } finally {
      document.elementFromPoint = original;
    }
    expect(dropOf(onRowDrop)).toBe('a after c');
  });

  test('pointer: a click on the grip without moving does not drop', async () => {
    const { onRowDrop } = renderGrid();
    await fireEvent.mouseDown(handleOf('a'), { button: 0, clientX: 10, clientY: 20 });
    await fireEvent.mouseUp(document, { clientX: 10, clientY: 20 });
    expect(onRowDrop).not.toHaveBeenCalled();
  });
});

describe('row drag: review fixes', () => {
  test('Escape cancels a pointer drag even when the mouse moves before release', async () => {
    const { onRowDrop } = renderGrid();
    const target = rowEl('c');
    target.getBoundingClientRect = () => ({ top: 100, bottom: 140, height: 40, left: 0, right: 300, width: 300, x: 0, y: 100, toJSON: () => ({}) });
    const original = document.elementFromPoint;
    document.elementFromPoint = () => target;
    try {
      await fireEvent.mouseDown(handleOf('a'), { button: 0, clientX: 10, clientY: 20 });
      await fireEvent.mouseMove(document, { clientX: 10, clientY: 135 });
      await fireEvent.keyDown(document.body, { key: 'Escape' });
      await fireEvent.mouseMove(document, { clientX: 11, clientY: 136 });
      expect(rowEl('c')).not.toHaveAttribute('data-drop');
      await fireEvent.mouseUp(document, { clientX: 11, clientY: 136 });
    } finally {
      document.elementFromPoint = original;
    }
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('a click anywhere cancels a keyboard drag', async () => {
    const { onRowDrop } = renderGrid();
    await lift('b');
    await key('ArrowDown');
    await fireEvent.pointerDown(document.body);
    expect(rowEl('c')).not.toHaveAttribute('data-drop');
    await key(' ');
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('focus leaving the grid cancels a keyboard drag, and keys outside it are left alone', async () => {
    const { onRowDrop } = renderGrid();
    const input = document.createElement('input');
    document.body.appendChild(input);
    try {
      await lift('b');
      await key('ArrowDown');
      await act(() => input.focus());
      const typed = keyDownAllowed(input, 'x');
      expect(typed).toBe(true);
      await fireEvent.keyDown(input, { key: 'Enter' });
      expect(onRowDrop).not.toHaveBeenCalled();
    } finally {
      input.remove();
    }
  });

  test('lifting a row in a large grid stays fast', async () => {
    const many = Array.from({ length: 40000 }, (_, i) => ({ id: `r${i}`, name: `Row ${i}` }));
    renderGrid({ data: many });
    const started = performance.now();
    await lift('r0');
    expect(performance.now() - started).toBeLessThan(400);
  });
});

describe('row drag preview', () => {
  test('while dragging, a preview follows the pointer and says where the row will land', async () => {
    renderGrid();
    const target = rowEl('c');
    target.getBoundingClientRect = () => ({ top: 100, bottom: 140, height: 40, left: 0, right: 300, width: 300, x: 0, y: 100, toJSON: () => ({}) });
    const original = document.elementFromPoint;
    const preview = () => document.querySelector<HTMLElement>('[data-dg-drag-preview]');
    try {
      document.elementFromPoint = () => null;
      await fireEvent.mouseDown(handleOf('a'), { button: 0, clientX: 10, clientY: 20 });
      expect(preview()).toBeNull();
      await fireEvent.mouseMove(document, { clientX: 50, clientY: 60 });
      expect(preview()).toHaveTextContent('Ada');
      expect(preview()!.style.transform).toBe('translate(62px, 72px)');
      expect(document.body.style.cursor).toBe('grabbing');
      document.elementFromPoint = () => target;
      await fireEvent.mouseMove(document, { clientX: 10, clientY: 135 });
      expect(preview()).toHaveTextContent('Ada: after Cy');
      expect(preview()!.style.transform).toBe('translate(22px, 147px)');
      await fireEvent.mouseUp(document, { clientX: 10, clientY: 135 });
    } finally {
      document.elementFromPoint = original;
    }
    expect(preview()).toBeNull();
    expect(document.body.style.cursor).toBe('');
  });

  test('the preview is hidden from screen readers (announcements cover the keyboard)', async () => {
    renderGrid();
    await fireEvent.mouseDown(handleOf('a'), { button: 0, clientX: 10, clientY: 20 });
    await fireEvent.mouseMove(document, { clientX: 50, clientY: 60 });
    expect(document.querySelector('[data-dg-drag-preview]')).toHaveAttribute('aria-hidden', 'true');
    await fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(document.querySelector('[data-dg-drag-preview]')).toBeNull();
  });
});

describe('row drag with tree data', () => {
  const tree: Item[] = [
    { id: 'docs', name: 'Docs', parentId: null },
    { id: 'a', name: 'Ada', parentId: 'docs' },
    { id: 'b', name: 'Bob', parentId: null },
  ];
  const treeProps = { data: tree, treeData: { getParentId: (r: Item) => r.parentId ?? null, getLabel: (r: Item) => r.name, defaultExpanded: -1 } } as Partial<DataGridProps<Item>>;

  test('a row can be dropped inside another', async () => {
    const { onRowDrop } = renderGrid(treeProps);
    await lift('b');
    // Up from Bob: after Ada (last child of Docs), inside Ada, inside Docs.
    await key('ArrowUp');
    await key('ArrowUp');
    await key('ArrowUp');
    await key(' ');
    expect(dropOf(onRowDrop)).toBe('b inside docs');
  });

  test('a parent is never offered its own children', async () => {
    renderGrid(treeProps);
    await lift('docs');
    const heard: string[] = [];
    for (let i = 0; i < 5; i++) {
      await key('ArrowDown');
      await waitFor(() => expect(announcer()?.textContent).toMatch(/Docs: /));
      heard.push(announcer()!.textContent!);
    }
    expect(heard.some((t) => t.includes('Ada'))).toBe(false);
    expect(heard).toContain('Docs: inside Bob');
  });
});

test("a nested grid's row with an outer row's id is no drop target", async () => {
  const { onRowDrop } = renderGrid({
    renderDetail: () =>
      h(DataGrid<Item>, { 'aria-label': 'Nested', columns, data: items, getRowId: (r: Item) => r.id, height: 200, rowDrag: true }),
  });
  await fireEvent.click(rowEl('b').querySelector('button[aria-label="Expand row"]')!);
  const nested = await screen.findByRole('grid', { name: 'Nested' });
  const inner = await waitFor(() => {
    const el = nested.querySelector<HTMLElement>('[role="row"][data-row-id="c"]');
    expect(el).not.toBeNull();
    return el!;
  });
  inner.getBoundingClientRect = () => ({ top: 100, bottom: 140, height: 40, left: 0, right: 300, width: 300, x: 0, y: 100, toJSON: () => ({}) });
  const original = document.elementFromPoint;
  document.elementFromPoint = () => inner;
  try {
    await fireEvent.mouseDown(handleOf('a'), { button: 0, clientX: 10, clientY: 20 });
    await fireEvent.mouseMove(document, { clientX: 10, clientY: 135 });
    await fireEvent.mouseUp(document, { clientX: 10, clientY: 135 });
  } finally {
    document.elementFromPoint = original;
  }
  expect(onRowDrop).not.toHaveBeenCalled();
});

test("a keyboard drop puts focus on the outer row's grip, not a nested one", async () => {
  renderGrid({
    renderDetail: () =>
      h(DataGrid<Item>, { 'aria-label': 'Nested', columns, data: items, getRowId: (r: Item) => r.id, height: 200, rowDrag: true }),
  });
  await fireEvent.click(rowEl('a').querySelector('button[aria-label="Expand row"]')!);
  const nested = await screen.findByRole('grid', { name: 'Nested' });
  // The panel of row a comes before row b, so its rows are found first.
  const grip = [...document.querySelectorAll<HTMLElement>('[data-row-id="b"] [data-dg-drag-handle]')].find((g) => !nested.contains(g))!;
  grip.focus();
  await key(' ');
  await key('Escape');
  grip.blur();
  await waitFor(() => expect(grip).toHaveFocus());
});

test('turning rowDrag off mid keyboard drag releases the keys', async () => {
  const { rerender } = renderGrid();
  await lift('a');
  await rerender({ rowDrag: false });
  expect(keyDownAllowed(document.body, 'ArrowDown')).toBe(true);
});
