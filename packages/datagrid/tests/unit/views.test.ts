import { act, renderHook, waitFor } from '../renderHook';
import { createDefaultConfig, memoryStorageAdapter } from '@gridwise/core';
import { useViews } from '../../src/features/persistence/views';
import type { GridConfig, GridConfigInput, ViewsState } from '../../src';
import { makeDefaults } from '../fixtures';

const base: GridConfig = createDefaultConfig(makeDefaults());
const compact: GridConfig = { ...base, density: 'compact' };

describe('useViews', () => {
  const setup = (storage = memoryStorageAdapter(), config: GridConfig = base) => {
    const applyConfig = vi.fn<(c: GridConfigInput) => void>();
    const hook = renderHook(
      (props: { config: GridConfig }) =>
        useViews(() => ({ builtIn: [{ id: 'b', name: 'B', config: compact }], storage, storageKey: 'grid', config: props.config, applyConfig, copySuffix: 'copy' })),
      { initialProps: { config } },
    );
    return { ...hook, storage, applyConfig };
  };

  it('lists built-in views as read-only and persists only user views', async () => {
    const { result, storage } = setup();
    expect(result.current.state.views).toEqual([{ id: 'b', name: 'B', config: compact, readOnly: true }]);
    act(() => result.current.saveAsNew('Mine'));
    await waitFor(() => expect(storage.data.get('grid:views')).toBeDefined());
    const stored = JSON.parse(storage.data.get('grid:views') ?? '{}') as ViewsState;
    expect(stored.views.map((v) => v.name)).toEqual(['Mine']);
    expect(stored.activeViewId).toBe(result.current.state.activeViewId);
  });

  it('applies a view and reports modifications against the current config', () => {
    const { result, applyConfig, rerender } = setup();
    act(() => result.current.apply('b'));
    expect(applyConfig).toHaveBeenCalledWith(compact);
    expect(result.current.activeView?.id).toBe('b');
    expect(result.current.modified).toBe(true);
    rerender({ config: compact });
    expect(result.current.modified).toBe(false);
  });

  it('loads stored user views', async () => {
    const storage = memoryStorageAdapter({
      'grid:views': JSON.stringify({ views: [{ id: 'u', name: 'Stored', config: base }, { bad: true }], activeViewId: 'u', defaultViewId: 'u' }),
    });
    const { result } = setup(storage);
    await waitFor(() => expect(result.current.state.views.map((v) => v.id)).toEqual(['b', 'u']));
    expect(result.current.state.defaultViewId).toBe('u');
  });

  it('cannot remove a built-in view through the hook', () => {
    const { result } = setup();
    act(() => result.current.remove('b'));
    expect(result.current.state.views.map((v) => v.id)).toEqual(['b']);
  });
});
