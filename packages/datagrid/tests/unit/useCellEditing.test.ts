// Vue-only: React tests this hook through <DataGrid> (CellEditing, EditingCore, EditUndo, ported in Phase 4); these
// pin the composable on its own, with rows faked over the overlay store as useDataGrid wires them.
import { computed, shallowRef } from 'vue';
import { act, renderHook, waitFor } from '../renderHook';
import { useCellEditing, type UseCellEditingArgs } from '../../src/features/editing/useCellEditing';
import { createOverlayStore } from '../../src/features/editing/overlay';
import { en } from '../../src/features/i18n/locales/en';
import type { ColumnInfo } from '../../src/core/columns';
import type { CellEditParams, GridColumnMeta, GridRow } from '../../src';

interface Person {
  id: string;
  name: string;
  age: number;
}

const metas: Record<string, GridColumnMeta> = {
  name: { editable: true, validate: (v) => (String(v).length > 10 ? 'Too long' : undefined) },
  age: { editable: true, editor: 'number' },
  id: {},
};
const info = (id: string): ColumnInfo | undefined =>
  metas[id] ? { id, label: id, meta: metas[id]!, isGroup: false, parentId: null, def: { id } } : undefined;

function setup(extra: Partial<UseCellEditingArgs<Person>> = {}) {
  const store = createOverlayStore();
  const data = shallowRef<Person[]>([
    { id: 'a', name: 'Ada', age: 36 },
    { id: 'b', name: 'Bob', age: 41 },
  ]);
  for (const c of ['name', 'age']) store.readers.set(c, (row) => (row as Record<string, unknown>)[c]);
  const rowOf = (original: Person, index: number) =>
    ({
      id: original.id,
      index,
      original,
      subRows: [],
      getValue: (c: string) => store.get(original.id, c)?.value ?? (original as unknown as Record<string, unknown>)[c],
    }) as unknown as GridRow<Person>;
  const getRow = (id: string) => {
    const i = data.value.findIndex((r) => r.id === id);
    return i < 0 ? undefined : rowOf(data.value[i]!, i);
  };
  let seq = 0;
  const onCellEdit = vi.fn<(p: CellEditParams<Person>) => Promise<void> | void>();
  const hook = renderHook(() =>
    useCellEditing<Person>(() => ({
      store,
      getColumnInfo: info,
      columnIds: ['id', 'name', 'age'],
      getRow,
      isGroupRow: () => false,
      isFiller: () => false,
      isServerNode: () => false,
      mode: 'cell',
      onCellEdit,
      onCellsEdit: undefined,
      locale: en,
      nextSeq: () => ++seq,
      ...extra,
    })),
  );
  return { ...hook, store, data, onCellEdit, getRow };
}

test('start, setDraft and commit save through onCellEdit and show the value from the overlay', async () => {
  const { result, onCellEdit, getRow } = setup();
  act(() => result.current.start('a', 'name'));
  expect(result.current.active).toEqual({ rowId: 'a', columnId: 'name' });
  expect(result.current.getDraft('a', 'name')).toBe('Ada');
  act(() => result.current.setDraft('a', 'name', 'Zed'));
  act(() => result.current.commit());
  expect(result.current.active).toBeNull();
  expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ rowId: 'a', columnId: 'name', oldValue: 'Ada', newValue: 'Zed', source: 'editor' }));
  expect(getRow('a')!.getValue('name')).toBe('Zed');
  await waitFor(() => expect(result.current.getStatus('a', 'name')).toBe('saved'));
});

test('a column that is not editable never opens an editor', () => {
  const { result } = setup();
  act(() => result.current.start('a', 'id'));
  expect(result.current.active).toBeNull();
});

test('an invalid draft keeps the editor open with the error, and setDraft clears it', () => {
  const { result, onCellEdit } = setup();
  act(() => result.current.start('a', 'name'));
  act(() => result.current.setDraft('a', 'name', 'A name far too long'));
  act(() => result.current.commit());
  expect(result.current.active).not.toBeNull();
  expect(result.current.getError('a', 'name')).toBe('Too long');
  expect(onCellEdit).not.toHaveBeenCalled();
  act(() => result.current.setDraft('a', 'name', 'Ok'));
  expect(result.current.getError('a', 'name')).toBeUndefined();
});

test('a number draft is parsed before it is saved', () => {
  const { result, onCellEdit } = setup();
  act(() => result.current.start('a', 'age'));
  expect(result.current.getDraft('a', 'age')).toBe('36');
  act(() => result.current.setDraft('a', 'age', '40'));
  act(() => result.current.commit());
  expect(onCellEdit.mock.calls[0]![0].newValue).toBe(40);
});

test('a rejected save rolls the cell back and shows the error message', async () => {
  const { result, onCellEdit, getRow } = setup();
  onCellEdit.mockRejectedValueOnce(new Error('Server said no'));
  act(() => result.current.start('a', 'name'));
  act(() => result.current.setDraft('a', 'name', 'Zed'));
  act(() => result.current.commit());
  expect(result.current.getStatus('a', 'name')).toBe('saving');
  await waitFor(() => expect(result.current.getError('a', 'name')).toBe('Server said no'));
  expect(getRow('a')!.getValue('name')).toBe('Ada');
  expect(result.current.canUndo).toBe(false);
});

test('undo and redo replay the edit, and canUndo/canRedo follow', async () => {
  const { result, onCellEdit, getRow } = setup();
  expect(result.current.canUndo).toBe(false);
  act(() => result.current.start('a', 'name'));
  act(() => result.current.setDraft('a', 'name', 'Zed'));
  act(() => result.current.commit());
  expect(result.current.canUndo).toBe(true);
  act(() => result.current.undo());
  expect(onCellEdit.mock.calls.at(-1)![0]).toMatchObject({ oldValue: 'Zed', newValue: 'Ada', source: 'undo' });
  expect(getRow('a')!.getValue('name')).toBe('Ada');
  expect(result.current.canUndo).toBe(false);
  expect(result.current.canRedo).toBe(true);
  act(() => result.current.redo());
  expect(getRow('a')!.getValue('name')).toBe('Zed');
  await waitFor(() => expect(result.current.canRedo).toBe(false));
});

test('row mode opens every editable cell of the row and commits them together', () => {
  const { result, onCellEdit } = setup({ mode: 'row' });
  act(() => result.current.start('b', 'name'));
  expect(result.current.activeRowId).toBe('b');
  expect(result.current.hasDraft('b', 'age')).toBe(true);
  act(() => result.current.setDraft('b', 'name', 'Bo'));
  act(() => result.current.setDraft('b', 'age', '42'));
  act(() => result.current.commit());
  expect(onCellEdit).toHaveBeenCalledTimes(2);
  expect(onCellEdit.mock.calls.map((c) => c[0].source)).toEqual(['row', 'row']);
});

test('the editor closes when its row disappears from the data', async () => {
  const { result, data } = setup();
  act(() => result.current.start('a', 'name'));
  data.value = data.value.filter((r) => r.id !== 'a');
  await waitFor(() => expect(result.current.active).toBeNull());
});

test('hasEditableColumns reports whether any column is editable', () => {
  expect(setup().result.current.hasEditableColumns).toBe(true);
});

test('getStatus is reactive: a save that finishes later updates a computed over it', async () => {
  const { result, onCellEdit } = setup();
  let finish = () => {};
  onCellEdit.mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)));
  const status = computed(() => result.current.getStatus('a', 'name'));
  act(() => result.current.start('a', 'name'));
  act(() => result.current.setDraft('a', 'name', 'Zed'));
  act(() => result.current.commit());
  expect(status.value).toBe('saving');
  // Only the overlay store changes from here on.
  await act(async () => finish());
  await waitFor(() => expect(status.value).toBe('saved'));
});

test('canRedo is reactive: clearing the redo steps updates a computed over it', async () => {
  const { result } = setup();
  act(() => result.current.start('a', 'name'));
  act(() => result.current.setDraft('a', 'name', 'Zed'));
  act(() => result.current.commit());
  act(() => result.current.undo());
  await waitFor(() => expect(result.current.canRedo).toBe(true));
  const canRedo = computed(() => result.current.canRedo);
  expect(canRedo.value).toBe(true);
  // Only the history changes.
  act(() => result.current.clearRedo());
  expect(canRedo.value).toBe(false);
});
