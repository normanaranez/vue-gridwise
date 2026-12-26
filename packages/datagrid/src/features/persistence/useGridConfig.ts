import { useDebouncer } from '@tanstack/vue-pacer';
import { useClientReady } from '../../core/ssr';
import { computed, ref, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue';
import type { ConfigChangeMeta, GridConfig, GridConfigInput, StorageAdapter } from '../../types';
import { latest } from '../../core/latest';
import {
  createDefaultConfig,
  migrateConfig,
  parseConfig,
  sanitizeConfig,
  stableStringify,
  upgradeSchema,
  type ConfigDefaults,
  type MigrateFn,
} from '@gridwise/core';

export interface UseGridConfigOptions {
  defaults: ConfigDefaults;
  initialConfig?: Partial<GridConfig>;
  /** Controlled config. When set, the grid never stores config itself. */
  config?: GridConfigInput;
  onConfigChange?: (config: GridConfig, change: ConfigChangeMeta) => void;
  storage?: StorageAdapter;
  storageKey?: string;
  migrate?: MigrateFn;
  historyLimit?: number;
  persistWait?: number;
  /** Shared counter that orders layout and edit history on one timeline. */
  nextSeq?: () => number;
  /** Called when a new layout step is recorded (edit redo is cleared then too). */
  onPush?: () => void;
}

export interface UpdateOptions {
  /** Skip the undo history (e.g. transient state). */
  history?: boolean;
  /** Consecutive updates with the same key within 1s form one undo step (e.g. a resize drag). */
  coalesceKey?: string;
}

/** The grid's layout state (`grid.configApi`). Undo and redo live in `grid.history`, which also covers edits. */
export interface GridConfigApi {
  /** The current layout: column order, sizes, visibility, pinning, sorting, filters and more. */
  config: GridConfig;
  /** The layout `reset` returns to. */
  defaultConfig: GridConfig;
  /** Changes the layout and records an undo step (unless `options.history` is false). */
  update: (updater: (config: GridConfig) => GridConfig, change: ConfigChangeMeta, options?: UpdateOptions) => void;
  /** Replaces part of the layout; the result is checked against the current columns. */
  setConfig: (config: Partial<GridConfig>, source?: 'api' | 'view' | 'import' | 'storage') => void;
  /** Returns to `defaultConfig` (keeps the sidebar open or closed). */
  reset: () => void;
  /** False until the stored config has been read (async adapters). */
  hydrated: boolean;
}

/** @internal The config API plus its own layout timeline, which the grid merges with edits into `history`. */
export interface GridConfigInternal extends GridConfigApi {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** @internal Timeline position of the next undo step, if any. */
  peekUndoSeq: () => number | undefined;
  /** @internal Timeline position of the next redo step, if any. */
  peekRedoSeq: () => number | undefined;
  /** @internal Drops the redo steps (a newer edit happened). */
  clearRedo: () => void;
}

const CONFIG_KEY = 'config';
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function useGridConfig(options: MaybeRefOrGetter<UseGridConfigOptions>): GridConfigInternal {
  // Options are read when used, so a controlled config or a new storage adapter is always current.
  const opts = () => toValue(options);
  const historyLimit = () => opts().historyLimit ?? 50;
  const key = () => {
    const { storageKey } = opts();
    return storageKey ? `${storageKey}:${CONFIG_KEY}` : CONFIG_KEY;
  };

  // Re-derive defaults only when the column structure itself changes (same identity otherwise).
  const treeSignature = computed(() => stableStringify(opts().defaults.tree));
  let defaultsFor: string | undefined;
  let defaultsMemo: GridConfig | undefined;
  const defaultConfig = computed(() => {
    const signature = treeSignature.value;
    if (signature !== defaultsFor || !defaultsMemo) {
      defaultsFor = signature;
      defaultsMemo = createDefaultConfig(opts().defaults, opts().initialConfig);
    }
    return defaultsMemo;
  });

  const internal = shallowRef<GridConfig>(defaultConfig.value);
  const hydrated = ref(!opts().storage);
  // As React's memo: only the controlled config, the internal one and the tree signature count; defaults are read
  // as they are now. Reading the whole options would give a new config on any option change.
  const controlled = computed(() => opts().config);
  const defaultsNow = latest(() => opts().defaults);
  const current = computed(() => {
    void treeSignature.value;
    return sanitizeConfig(controlled.value ?? internal.value, defaultsNow.current);
  });
  // The latest config, including one committed in this tick that a controlled parent hasn't passed back yet.
  let currentRef = current.value;
  watch(current, (value) => (currentRef = value), { flush: 'sync' });

  let past: GridConfig[] = [];
  let future: GridConfig[] = [];
  // Timeline positions, parallel to past/future.
  let pastSeq: number[] = [];
  let futureSeq: number[] = [];
  let localSeq = 0;
  const seq = () => opts().nextSeq?.() ?? ++localSeq;
  let lastCoalesce: { key: string; at: number } | null = null;
  // past/future are plain arrays; this makes canUndo/canRedo reactive.
  const historyVersion = ref(0);

  const persister = useDebouncer(
    (next: GridConfig) => {
      const { storage } = opts();
      if (!storage) return;
      void storage.set(key(), JSON.stringify(next));
    },
    {
      wait: opts().persistWait ?? 300,
      // A change made just before the grid goes away is saved then, not dropped with the timer.
      onUnmount: (debouncer) => debouncer.flush(),
    },
  );

  const commit = (next: GridConfig, change: ConfigChangeMeta) => {
    if (opts().config === undefined) internal.value = next;
    currentRef = next;
    persister.maybeExecute(next);
    opts().onConfigChange?.(next, change);
  };

  const pushHistory = (prev: GridConfig, updateOptions?: UpdateOptions) => {
    if (updateOptions?.history === false) return;
    const now = Date.now();
    const last = lastCoalesce;
    if (updateOptions?.coalesceKey && last && last.key === updateOptions.coalesceKey && now - last.at < 1000) {
      lastCoalesce = { key: updateOptions.coalesceKey, at: now };
      return;
    }
    lastCoalesce = updateOptions?.coalesceKey ? { key: updateOptions.coalesceKey, at: now } : null;
    past = [...past, prev].slice(-historyLimit());
    pastSeq = [...pastSeq, seq()].slice(-historyLimit());
    future = [];
    futureSeq = [];
    opts().onPush?.();
    historyVersion.value++;
  };

  const update: GridConfigApi['update'] = (updater, change, updateOptions) => {
    const prev = currentRef;
    const next = updater(prev);
    if (next === prev) return;
    pushHistory(prev, updateOptions);
    commit(next, change);
  };

  const setConfig: GridConfigApi['setConfig'] = (partial, source = 'api') => {
    const prev = currentRef;
    // Any config may be in an older grid format (a view, an import, or one an app saved and passes back through
    // ref.setConfig): upgrade it before merging, or it would take the current schemaVersion and skip its migrations.
    // Migrations are no-ops on configs already in the current format.
    const input = upgradeSchema(partial as Record<string, unknown>);
    const next = sanitizeConfig({ ...prev, ...input }, opts().defaults);
    if (source !== 'storage') pushHistory(prev);
    commit(next, { type: 'set', source });
  };

  const reset = () => {
    const prev = currentRef;
    pushHistory(prev);
    commit({ ...defaultConfig.value, sidebarOpen: prev.sidebarOpen }, { type: 'reset' });
  };

  const undo = () => {
    const prev = past.at(-1);
    if (!prev) return;
    past = past.slice(0, -1);
    pastSeq = pastSeq.slice(0, -1);
    future = [currentRef, ...future];
    futureSeq = [seq(), ...futureSeq];
    lastCoalesce = null;
    historyVersion.value++;
    commit(prev, { type: 'set', source: 'undo' });
  };

  const redo = () => {
    const next = future[0];
    if (!next) return;
    future = future.slice(1);
    futureSeq = futureSeq.slice(1);
    past = [...past, currentRef].slice(-historyLimit());
    pastSeq = [...pastSeq, seq()].slice(-historyLimit());
    lastCoalesce = null;
    historyVersion.value++;
    commit(next, { type: 'set', source: 'redo' });
  };

  // Load the stored config (sync or async adapter), again whenever the adapter or key changes.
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
        if (json) {
          // The grid's format first, so the app's `migrate` only ever sees the current format.
          const parsed = parseConfig(json);
          const raw = migrateConfig(isRecord(parsed) ? upgradeSchema(parsed) : parsed, opts().defaults.version, opts().migrate);
          if (raw) {
            const next = sanitizeConfig(raw, opts().defaults);
            if (opts().config === undefined) internal.value = next;
            currentRef = next;
            opts().onConfigChange?.(next, { type: 'set', source: 'storage' });
          }
        }
        hydrated.value = true;
      };
      const result = storage.get(storageKey);
      if (result instanceof Promise) result.then(apply, () => apply(null));
      else apply(result);
    },
    { immediate: true },
  );

  return {
    get config() {
      return current.value;
    },
    get defaultConfig() {
      return defaultConfig.value;
    },
    update,
    setConfig,
    reset,
    undo,
    redo,
    get canUndo() {
      void historyVersion.value;
      return past.length > 0;
    },
    get canRedo() {
      void historyVersion.value;
      return future.length > 0;
    },
    get hydrated() {
      return hydrated.value;
    },
    peekUndoSeq: () => pastSeq.at(-1),
    peekRedoSeq: () => futureSeq[0],
    // Called when an edit lands on the shared timeline. It also ends a coalescing run: a resize after the edit merged
    // into one before it would keep the older position, and undo would skip past the edit.
    clearRedo: () => {
      future = [];
      futureSeq = [];
      lastCoalesce = null;
      historyVersion.value++;
    },
  };
}
