import { computed, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { useClientReady } from '../../core/ssr';
import type { GridConfig, GridConfigInput, GridView, StorageAdapter, ViewsState } from '../../types';
import {
  addView,
  deleteView,
  duplicateView,
  isViewModified,
  parseViews,
  renameView,
  saveView,
  serializeViews,
  setDefaultView,
  VIEWS_KEY,
} from '@gridwise/core';

export interface ViewsApi {
  state: ViewsState;
  activeView: GridView | undefined;
  modified: boolean;
  apply: (id: string) => void;
  saveAsNew: (name: string) => void;
  saveActive: () => void;
  rename: (id: string, name: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  setDefault: (id: string | null) => void;
  clearActive: () => void;
}

export interface UseViewsOptions {
  builtIn?: GridView[];
  storage?: StorageAdapter;
  storageKey?: string;
  config: GridConfig;
  applyConfig: (config: GridConfigInput) => void;
  copySuffix: string;
  /** What applying a config does to it beyond merging (sanitizing against the current columns). */
  normalize?: (config: GridConfig) => GridConfig;
}

export function useViews(options: MaybeRefOrGetter<UseViewsOptions>): ViewsApi {
  // Options are read when used, so a new config or adapter is always current.
  const opts = () => toValue(options);
  const key = () => {
    const { storageKey } = opts();
    return storageKey ? `${storageKey}:${VIEWS_KEY}` : VIEWS_KEY;
  };
  // Read through its own computed, which only notifies when the array itself changes: `opts()` reads every grid
  // option, so deriving the list from it directly made `state` a new array whenever any option did (a parent
  // rendering `ref.views` with inline props then re-rendered forever).
  const builtInSource = computed(() => opts().builtIn);
  const builtInViews = computed(() => (builtInSource.value ?? []).map((v) => ({ ...v, readOnly: true })));
  const userState = shallowRef<ViewsState>({ views: [], activeViewId: null, defaultViewId: null });
  let loaded = !opts().storage;

  const state = computed<ViewsState>(() => ({
    ...userState.value,
    views: [...builtInViews.value, ...userState.value.views.filter((v) => !v.readOnly)],
  }));

  const ready = useClientReady();
  watch(
    () => [opts().storage, key(), ready.value] as const,
    ([storage, storageKey, isReady], _old, onCleanup) => {
      // Storage is the browser's: React reads it in an effect, which runs neither on the server nor before hydration.
      if (!storage || !isReady) return;
      let cancelled = false;
      onCleanup(() => {
        cancelled = true;
      });
      const apply = (json: string | null) => {
        if (cancelled) return;
        const parsed = parseViews(json);
        userState.value = { ...userState.value, ...parsed, views: parsed.views ?? userState.value.views };
        loaded = true;
      };
      const result = storage.get(storageKey);
      if (result instanceof Promise) result.then(apply, () => apply(null));
      else apply(result);
    },
    { immediate: true },
  );

  const change = (fn: (s: ViewsState) => ViewsState) => {
    const prev = userState.value;
    const next = fn({ ...prev, views: [...builtInViews.value, ...prev.views] });
    const { storage } = opts();
    if (storage && loaded) void storage.set(key(), serializeViews(next));
    userState.value = { ...next, views: next.views.filter((v) => !v.readOnly) };
  };

  const apply = (id: string) => {
    const view = state.value.views.find((v) => v.id === id);
    if (!view) return;
    opts().applyConfig(view.config);
    change((s) => ({ ...s, activeViewId: id }));
  };

  // Sanitizing and comparing configs isn't free: only when the views or the config change.
  const modified = computed(() => isViewModified(state.value, opts().config, opts().normalize));

  return {
    get state() {
      return state.value;
    },
    get activeView() {
      return state.value.views.find((v) => v.id === state.value.activeViewId);
    },
    get modified() {
      return modified.value;
    },
    apply,
    saveAsNew: (name) => change((s) => addView(s, name, opts().config)),
    saveActive: () => {
      if (state.value.activeViewId) change((s) => saveView(s, s.activeViewId as string, opts().config));
    },
    rename: (id, name) => change((s) => renameView(s, id, name)),
    duplicate: (id) => change((s) => duplicateView(s, id, opts().copySuffix)),
    remove: (id) => change((s) => deleteView(s, id)),
    setDefault: (id) => change((s) => setDefaultView(s, id)),
    clearActive: () => change((s) => ({ ...s, activeViewId: null })),
  };
}
