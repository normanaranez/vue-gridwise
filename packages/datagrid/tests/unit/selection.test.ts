import { act, renderHook } from '../renderHook';
import { emptySelection } from '@gridwise/core';
import { useRowSelection } from '../../src/features/selection/useRowSelection';
import type { SelectionMode, SelectionState } from '../../src';

const some = (...ids: string[]): SelectionState => ({ mode: 'some', selectedIds: ids });
const all = (...excluded: string[]): SelectionState => ({ mode: 'all', excludedIds: excluded });

describe('useRowSelection', () => {
  const ids = ['r0', 'r1', 'r2', 'r3', 'r4'];
  const setup = (mode: SelectionMode, isSelectable: (id: string) => boolean = () => true) => {
    const onChange = vi.fn<(s: SelectionState) => void>();
    const hook = renderHook(() =>
      useRowSelection({ mode, getRowIdsAt: (i) => (ids[i] === undefined ? [] : [ids[i]]), isSelectable, onChange }),
    );
    return { ...hook, onChange };
  };
  const click = { shiftKey: false, metaKey: false, ctrlKey: false };

  it('plain click selects only that row; ctrl-click toggles; shift-click selects a range', () => {
    const { result, onChange } = setup('multiple');
    act(() => result.current.handleRowClick('r1', 1, click));
    expect(result.current.state).toEqual(some('r1'));
    act(() => result.current.handleRowClick('r3', 3, { ...click, ctrlKey: true }));
    expect(result.current.state).toEqual(some('r1', 'r3'));
    act(() => result.current.handleRowClick('r1', 1, { ...click, metaKey: true }));
    expect(result.current.state).toEqual(some('r3'));
    act(() => result.current.handleRowClick('r0', 0, { ...click, shiftKey: true }));
    expect(result.current.state).toEqual(some('r0', 'r1'));
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('shift-range skips rows that are not selectable', () => {
    const { result } = setup('multiple', (id) => id !== 'r2');
    act(() => result.current.handleRowClick('r1', 1, click));
    act(() => result.current.handleRowClick('r3', 3, { ...click, shiftKey: true }));
    expect(result.current.state).toEqual(some('r1', 'r3'));
  });

  it('ignores clicks in "none" mode and on unselectable rows', () => {
    const { result, onChange } = setup('none');
    act(() => result.current.handleRowClick('r1', 1, click));
    expect(result.current.state).toEqual(emptySelection);
    const other = setup('multiple', () => false);
    act(() => other.result.current.toggle('r1', 1));
    expect(other.result.current.state).toEqual(emptySelection);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('toggle with shift extends from the last anchor', () => {
    const { result } = setup('multiple');
    act(() => result.current.toggle('r1', 1));
    act(() => result.current.toggle('r3', 3, true));
    expect(result.current.state).toEqual(some('r1', 'r2', 'r3'));
  });

  it('selectAllAcrossPages / setRows / clear', () => {
    const { result } = setup('multiple', (id) => id !== 'r4');
    act(() => result.current.selectAllAcrossPages());
    expect(result.current.isSelected('anything')).toBe(true);
    act(() => result.current.setRows(['r0'], false));
    expect(result.current.state).toEqual(all('r0'));
    expect(result.current.isSelected('r0')).toBe(false);
    act(() => result.current.clear());
    act(() => result.current.setRows(['r3', 'r4'], true));
    expect(result.current.state).toEqual(some('r3'));
  });
});
