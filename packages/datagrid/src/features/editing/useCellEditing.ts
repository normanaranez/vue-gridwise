import { onScopeDispose, shallowRef, toValue, watchEffect, type MaybeRefOrGetter } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { CellEditParams, EditMove, GridEditingApi, GridRow } from '../../types';
import type { ColumnInfo } from '../../core/columns';
import { isSystemColumn } from '../../core/columns';
import {
  createEditHistory,
  editorText,
  emptyValue,
  parseEditValue,
  parseTsv,
  fillSeries,
  planFill,
  planPaste,
  resolveEditor,
  TREE_COLUMN_ID,
  valuesEqual,
  type EditHistory,
  type EditHistoryEntry,
  type FillBounds,
  type GridLocale,
  type OverlayEntry,
  type OverlayStore,
} from '@gridwise/core';
import type { CellSelectionBounds } from '@tanstack/vue-table';
import type { EditorKind } from './editorKind';

type CellRef = { rowId: string; columnId: string };
export interface BatchResult<TData> {
  saved: CellEditParams<TData>[];
  failed: CellEditParams<TData>[];
}

type BatchListener<TData> = (edits: CellEditParams<TData>[], result: BatchResult<TData>, history: boolean) => void;

/** `grid.editing` plus the hooks `DataGrid` and the undo history use. Not part of the public API. */
export interface EditingInternal<TData extends RowData> extends GridEditingApi<TData> {
  /** Writes edits to the overlay and saves them. `history` is false for undo/redo replays. */
  applyBatch: (edits: CellEditParams<TData>[], history: boolean) => Promise<BatchResult<TData>>;
  /** Called after a commit closes an editor, to move focus as Enter/Tab would. */
  setMoveHandler: (fn: ((move: EditMove, from: CellRef) => void) | null) => void;
  /** Screen-reader announcements (the grid's live region). */
  setAnnouncer: (fn: ((text: string) => void) | null) => void;
  /** Runs after each batch settles; the undo history keeps only what saved. */
  setBatchListener: (fn: BatchListener<TData> | null) => void;
  editorOf: (columnId: string) => EditorKind;
  /** Text typed to start the edit (cell mode), for the editor's first render. */
  initialText: string | undefined;
  /** Whether any column is editable: without one the grid renders no editing UI. */
  hasEditableColumns: boolean;
  clearError: (rowId: string, columnId: string) => void;
  announce: (text: string) => void;
  /** Whether any edit of the row is still saving (the row is `aria-busy`). */
  isRowSaving: (rowId: string) => boolean;
  /** Whether the cell has an open draft (row mode: every editable cell of the row being edited). */
  hasDraft: (rowId: string, columnId: string) => boolean;
  /** Checkbox columns: flips the value (a draft in row mode, otherwise a saved edit). */
  toggle: (rowId: string, columnId: string) => void;
  /** Undoes the latest step on the grid's timeline: an edit, or a layout change. */
  undo: () => void;
  redo: () => void;
  /** Whether undo/redo has a step, edit or layout. */
  canUndo: boolean;
  canRedo: boolean;
  /** Read now, not at the last render: for `ref.canUndo()` called right after `ref.undo()`. */
  canUndoNow: () => boolean;
  canRedoNow: () => boolean;
  /** Drops the edit redo steps (a newer layout change happened). */
  clearRedo: () => void;
  /** Rows, data columns, range and focus in the positions paste and fill use. */
  getRangeContext: () => RangeContext<TData> | undefined;
  /** Copies the source block over the target (fill handle); with `series`, numbers and dates go on. Returns the target, or null when nothing was filled. */
  fill: (source: FillBounds, target: FillBounds, series?: boolean) => FillBounds | null;
  /** `Mod+D`: the selection's first row fills the rest; one cell copies the cell above. Returns the filled block. */
  fillDown: () => FillBounds | null;
}

/** What paste and clear act on, in the positions copy uses: rendered rows and data columns. */
export interface RangeContext<TData extends RowData> {
  rows: GridRow<TData>[];
  columnIds: string[];
  /** The selected range when more than one cell is selected, else null. */
  bounds: CellSelectionBounds | null;
  focused: { rowIndex: number; columnIndex: number } | null;
  /** Index of the first row on screen (client pagination: rows before it are on earlier pages). */
  firstRowIndex?: number;
}

/** The layout (config) history, so edits and layout changes share one undo timeline. */
export interface TimelineHistory {
  peekUndoSeq: () => number | undefined;
  peekRedoSeq: () => number | undefined;
  undo: () => void;
  redo: () => void;
  clearRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

interface EditState {
  active: CellRef | null;
  activeRowId: string | null;
  initialText: string | undefined;
  drafts: Map<string, unknown>;
  errors: Map<string, string>;
}

const EMPTY_STATE: EditState = { active: null, activeRowId: null, initialText: undefined, drafts: new Map(), errors: new Map() };
const keyOf = (rowId: string, columnId: string) => `${rowId}\u0000${columnId}`;
const TEXTUAL = new Set<EditorKind>(['text', 'number', 'date']);
const isThenable = (v: unknown): v is PromiseLike<unknown> =>
  !!v && (typeof v === 'object' || typeof v === 'function') && typeof (v as { then?: unknown }).then === 'function';

export interface UseCellEditingArgs<TData extends RowData> {
  store: OverlayStore;
  getColumnInfo: (id: string) => ColumnInfo | undefined;
  columnIds: string[];
  /** Any row by id, including rows inside collapsed groups; undefined when it no longer exists. */
  getRow: (id: string) => GridRow<TData> | undefined;
  /**
   * A row's data from the source, for rows the row model doesn't hold right now (a closed server group, a tree node
   * hidden by a filter). `gone` is true only when the source can say the row no longer exists (client data).
   */
  getSourceRow?: (id: string) => { row: TData | undefined; gone: boolean };
  isGroupRow: (row: GridRow<TData>) => boolean;
  isFiller: (original: TData) => boolean;
  isServerNode: (original: unknown) => boolean;
  mode: 'cell' | 'row';
  onCellEdit: ((params: CellEditParams<TData>) => Promise<void> | void) | undefined;
  onCellsEdit: ((edits: CellEditParams<TData>[]) => Promise<void> | void) | undefined;
  locale: GridLocale;
  /** Shared timeline counter (also used by the layout history). */
  nextSeq: () => number;
  /** The layout history; omitted when only edits are undoable. */
  configHistory?: TimelineHistory;
  /** The range and focused cell, read when paste or clear runs. */
  getRangeContext?: () => RangeContext<TData>;
}

const HISTORY_LIMIT = 50;

export function useCellEditing<TData extends RowData>(argsSource: MaybeRefOrGetter<UseCellEditingArgs<TData>>): EditingInternal<TData> {
  // Read when used, like React's argsRef: callbacks always see the current options.
  const a = () => toValue(argsSource);
  const { store } = a();

  const state = shallowRef<EditState>(EMPTY_STATE);
  const setState = (next: EditState | ((s: EditState) => EditState)) => {
    state.value = typeof next === 'function' ? next(state.value) : next;
  };

  // Statuses live in the overlay store; this version makes `getStatus`/`isRowSaving` readers re-run when it changes.
  const storeVersion = shallowRef(store.version);
  const unsubscribe = store.subscribe(() => {
    storeVersion.value = store.version;
  });
  onScopeDispose(unsubscribe);

  let moveHandler: ((move: EditMove, from: CellRef) => void) | null = null;
  let announcer: ((text: string) => void) | null = null;
  let batchListener: BatchListener<TData> | null = null;
  let tokenCounter = 0;
  /** Latest token per cell: a rejection only shows its error if no newer edit replaced it. */
  const latestToken = new Map<string, number>();
  /** Every edit of a cell still relevant to a fallback: a failed save shows the newest earlier one that didn't fail. */
  const saveRecords = new Map<string, { token: number; entry: OverlayEntry; state: 'pending' | 'saved' | 'failed' }[]>();
  // The history is plain (copied from React); every call that changes it bumps this, so canUndo/canRedo are reactive.
  const historyVersion = shallowRef(0);
  const history = trackHistory(createEditHistory(HISTORY_LIMIT, () => a().nextSeq()), () => {
    historyVersion.value++;
  });

  const announce = (text: string) => announcer?.(text);

  const editorOf = (columnId: string) => resolveEditor(a().getColumnInfo(columnId)?.meta ?? {});

  const isEditable = (row: GridRow<TData>, columnId: string) => {
    const args = a();
    if (isSystemColumn(columnId) || columnId === TREE_COLUMN_ID) return false;
    if (args.isGroupRow(row) || args.isServerNode(row.original) || args.isFiller(row.original)) return false;
    const editable = args.getColumnInfo(columnId)?.meta.editable;
    if (!editable) return false;
    return typeof editable === 'function' ? !!editable(row.original) : true;
  };

  const setErrors = (fn: (errors: Map<string, string>) => void) =>
    setState((s) => {
      const errors = new Map(s.errors);
      fn(errors);
      return { ...s, errors };
    });

  const applyBatch = async (edits: CellEditParams<TData>[], recordHistory: boolean): Promise<BatchResult<TData>> => {
    const args = a();
    const { locale } = args;
    const tokens = edits.map((e) => {
      const token = ++tokenCounter;
      const row = args.getRow(e.rowId);
      const read = store.readers.get(e.columnId);
      const base = row && read ? read(row.original, row.index) : e.oldValue;
      const key = keyOf(e.rowId, e.columnId);
      latestToken.set(key, token);
      const entry: OverlayEntry = { value: e.newValue, base, status: 'saved', token };
      const records = saveRecords.get(key) ?? [];
      records.push({ token, entry, state: 'pending' });
      saveRecords.set(key, records);
      store.set(e.rowId, e.columnId, entry);
      return token;
    });
    setErrors((errors) => {
      for (const e of edits) errors.delete(keyOf(e.rowId, e.columnId));
    });
    let step: EditHistoryEntry | undefined;
    if (recordHistory && edits.length) {
      step = history.push(edits.map(({ rowId, columnId, oldValue, newValue }) => ({ rowId, columnId, oldValue, newValue })));
      args.configHistory?.clearRedo();
    }

    const settle = (i: number, error: unknown | null) => {
      const e = edits[i] as CellEditParams<TData>;
      const token = tokens[i] as number;
      const key = keyOf(e.rowId, e.columnId);
      const records = saveRecords.get(key) ?? [];
      const record = records.find((r) => r.token === token);
      if (record) record.state = error === null ? 'saved' : 'failed';
      const entry = store.get(e.rowId, e.columnId);
      if (entry?.token === token) {
        if (error === null) {
          if (entry.status !== 'saved') store.set(e.rowId, e.columnId, { ...entry, status: 'saved' });
        } else {
          // Fall back to the newest earlier edit of this cell that hasn't failed, in its current state.
          const fallback = records.filter((r) => r.token < token && r.state !== 'failed').at(-1);
          if (fallback) store.set(e.rowId, e.columnId, { ...fallback.entry, status: fallback.state === 'pending' ? 'saving' : 'saved' });
          else store.delete(e.rowId, e.columnId, token);
        }
      }
      const isLatest = latestToken.get(key) === token;
      // Once nothing is in flight, only the latest edit that didn't fail is worth keeping, and no token needs tracking.
      if (!records.some((r) => r.state === 'pending')) {
        const keep = records.filter((r) => r.state !== 'failed').at(-1);
        if (keep) saveRecords.set(key, [keep]);
        else saveRecords.delete(key);
        latestToken.delete(key);
      }
      if (error === null) return;
      if (!isLatest) return;
      const message = error instanceof Error && error.message ? error.message : locale.editSaveFailed;
      setErrors((errors) => errors.set(key, message));
    };
    const markSaving = (i: number) => {
      const e = edits[i] as CellEditParams<TData>;
      const entry = store.get(e.rowId, e.columnId);
      if (entry && entry.token === tokens[i]) store.set(e.rowId, e.columnId, { ...entry, status: 'saving' });
    };

    const saved: CellEditParams<TData>[] = [];
    const failed: CellEditParams<TData>[] = [];
    const call = (fn: () => unknown): Promise<unknown> | { sync: unknown } => {
      try {
        const r = fn();
        return isThenable(r) ? Promise.resolve(r) : { sync: null };
      } catch (error) {
        return { sync: error ?? new Error('') };
      }
    };

    const useBatch = !!args.onCellsEdit && (edits.length > 1 || edits[0]?.source !== 'editor');
    let announcedSaving = false;
    const saving = () => {
      if (!announcedSaving) announce(locale.editSaving);
      announcedSaving = true;
    };

    if (useBatch) {
      const r = call(() => args.onCellsEdit?.(edits));
      let error: unknown = null;
      if ('sync' in r) error = r.sync;
      else {
        edits.forEach((_, i) => markSaving(i));
        saving();
        try {
          await r;
        } catch (e) {
          error = e ?? new Error('');
        }
      }
      edits.forEach((_, i) => settle(i, error));
      (error === null ? saved : failed).push(...edits);
    } else if (args.onCellEdit) {
      const results = await Promise.all(
        edits.map(async (e, i) => {
          const r = call(() => args.onCellEdit?.(e));
          if ('sync' in r) return r.sync;
          markSaving(i);
          saving();
          try {
            await r;
            return null;
          } catch (err) {
            return err ?? new Error('');
          }
        }),
      );
      results.forEach((err, i) => {
        settle(i, err);
        (err === null ? saved : failed).push(edits[i] as CellEditParams<TData>);
      });
    } else {
      saved.push(...edits);
    }
    if (failed.length) {
      const first = failed[0] as CellEditParams<TData>;
      announce(state.value.errors.get(keyOf(first.rowId, first.columnId)) ?? locale.editSaveFailed);
    }
    if (step && failed.length) {
      if (saved.length) history.keepOnly(step.id, saved);
      else history.removeById(step.id);
    }
    const result = { saved, failed };
    batchListener?.(edits, result, recordHistory);
    return result;
  };

  const replay = (step: EditHistoryEntry, direction: 'undo' | 'redo') => {
    const args = a();
    const ordered = direction === 'undo' ? [...step.edits].reverse() : step.edits;
    const params = ordered.flatMap((e): CellEditParams<TData>[] => {
      const original = args.getRow(e.rowId)?.original ?? args.getSourceRow?.(e.rowId).row;
      if (original === undefined) return [];
      const [oldValue, newValue] = direction === 'undo' ? [e.newValue, e.oldValue] : [e.oldValue, e.newValue];
      return [{ row: original, rowId: e.rowId, columnId: e.columnId, oldValue, newValue, source: direction }];
    });
    const epoch = history.epoch();
    void applyBatch(params, false).then((r) => {
      if (r.failed.length) history.restoreFailed(step, r.failed, direction, epoch);
    });
  };

  /**
   * Takes the next edit step whose rows still exist. Steps whose rows are all gone are dropped, so one press always
   * undoes something; cells of gone rows are dropped from a step. "Gone" means the data source says so: a row hidden
   * by a closed group or a filter still exists, and while server data reloads nothing counts as gone.
   */
  const takeLive = (take: () => EditHistoryEntry | undefined): EditHistoryEntry | undefined => {
    const isGone = (id: string) => {
      const args = a();
      return !args.getRow(id) && !!args.getSourceRow?.(id).gone;
    };
    for (let step = take(); step; step = take()) {
      const live = step.edits.filter((e) => !isGone(e.rowId));
      if (!live.length) {
        history.removeById(step.id);
        continue;
      }
      if (live.length < step.edits.length) history.keepOnly(step.id, live);
      return { ...step, edits: live };
    }
    return undefined;
  };

  // Edits and layout changes share one timeline: each step has a number, and the larger one goes first.
  const undo = () => {
    const config = a().configHistory;
    for (;;) {
      const editSeq = history.peekUndoSeq();
      const configSeq = config?.peekUndoSeq();
      if (editSeq === undefined || (configSeq !== undefined && configSeq > editSeq)) {
        config?.undo();
        return;
      }
      // One step at a time, so a layout step older than a dropped edit step still gets its turn.
      const step = takeLive(() => (history.peekUndoSeq() === editSeq ? history.undo() : undefined));
      if (step) {
        replay(step, 'undo');
        return;
      }
    }
  };

  const redo = () => {
    const config = a().configHistory;
    for (;;) {
      const editSeq = history.peekRedoSeq();
      const configSeq = config?.peekRedoSeq();
      if (editSeq === undefined || (configSeq !== undefined && configSeq > editSeq)) {
        config?.redo();
        return;
      }
      const step = takeLive(() => (history.peekRedoSeq() === editSeq ? history.redo() : undefined));
      if (step) {
        replay(step, 'redo');
        return;
      }
    }
  };

  /**
   * Parses and validates one cell's draft. Returns the edit, null for "no change", or the error to show. A draft the
   * user left as it was is "no change" without validating it: an old value that breaks a newer rule mustn't block a save.
   */
  const resolveDraft = (
    rowId: string,
    columnId: string,
    source: CellEditParams<TData>['source'],
  ): CellEditParams<TData> | null | { error: string; spoken: string } => {
    const args = a();
    const { locale } = args;
    const row = args.getRow(rowId);
    if (!row) return null;
    const meta = args.getColumnInfo(columnId)?.meta ?? {};
    const editor = resolveEditor(meta);
    const draft = state.value.drafts.get(keyOf(rowId, columnId));
    const oldValue = row.getValue(columnId);
    const untouched = TEXTUAL.has(editor) ? String(draft ?? '') === editorText(oldValue, editor, locale.code) : valuesEqual(oldValue, draft);
    if (untouched) return null;
    const read = store.readers.get(columnId);
    const parsed = TEXTUAL.has(editor)
      ? parseEditValue(String(draft ?? ''), {
          editor,
          meta,
          row: row.original,
          source: read ? read(row.original, row.index) : undefined,
          localeCode: locale.code,
        })
      : ({ ok: true, value: draft } as const);
    if (!parsed.ok) return { error: locale.invalidValue, spoken: locale.invalidValue };
    const message = meta.validate?.(parsed.value, row.original);
    if (message) return { error: message, spoken: locale.editInvalid(message) };
    if (valuesEqual(oldValue, parsed.value)) return null;
    return { row: row.original, rowId, columnId, oldValue, newValue: parsed.value, source };
  };

  // Closing drops the drafts' validation errors too: a cancelled value leaves nothing behind.
  const close = () =>
    setState((s) => {
      const errors = new Map(s.errors);
      for (const key of s.drafts.keys()) errors.delete(key);
      return { ...s, active: null, activeRowId: null, initialText: undefined, drafts: new Map(), errors };
    });

  // The row being edited is gone (deleted, or replaced by new data): the edit ends, its draft is dropped.
  watchEffect(() => {
    const id = state.value.active?.rowId;
    if (id !== undefined && !a().getRow(id)) close();
  });

  /** `moveFocus` false: a new edit is starting elsewhere, so focus goes there, not back to this cell. */
  const commitWith = (move: EditMove, moveFocus: boolean) => {
    const s = state.value;
    const from = s.active;
    if (!from) return;
    if (a().mode === 'row' && s.activeRowId) {
      const cells = [...s.drafts.keys()].map((k) => k.split('\u0000') as [string, string]);
      const edits: CellEditParams<TData>[] = [];
      // Validate every cell, so the user sees all that's wrong at once, then focus the first.
      const invalid: { rowId: string; columnId: string; error: string; spoken: string }[] = [];
      for (const [rowId, columnId] of cells) {
        const r = resolveDraft(rowId, columnId, 'row');
        if (r && 'error' in r) invalid.push({ rowId, columnId, ...r });
        else if (r) edits.push(r);
      }
      const first = invalid[0];
      if (first) {
        setErrors((errors) => {
          for (const c of invalid) errors.set(keyOf(c.rowId, c.columnId), c.error);
        });
        announce(first.spoken);
        setState((st) => ({ ...st, active: { rowId: first.rowId, columnId: first.columnId } }));
        return;
      }
      close();
      if (edits.length) void applyBatch(edits, true);
    } else {
      const r = resolveDraft(from.rowId, from.columnId, 'editor');
      if (r && 'error' in r) {
        setErrors((errors) => errors.set(keyOf(from.rowId, from.columnId), r.error));
        announce(r.spoken);
        return;
      }
      close();
      if (r) void applyBatch([r], true);
    }
    if (moveFocus) moveHandler?.(move, from);
  };
  const commit = (move: EditMove = 'none') => commitWith(move, true);

  const stop = (options?: { cancel?: boolean }) => {
    if (!state.value.active) return;
    if (options?.cancel) close();
    else commit('none');
  };

  const draftFor = (row: GridRow<TData>, columnId: string, initialText: string | undefined) => {
    const editor = resolveEditor(a().getColumnInfo(columnId)?.meta ?? {});
    if (!TEXTUAL.has(editor)) return row.getValue(columnId);
    return initialText ?? editorText(row.getValue(columnId), editor, a().locale.code);
  };

  const start = (rowId: string, columnId: string, initialText?: string) => {
    const args = a();
    const { mode } = args;
    const row = args.getRow(rowId);
    if (!row || !isEditable(row, columnId)) return;
    // A checkbox has no editor to open in cell mode (it toggles instead); an active edit there would be invisible.
    if (mode === 'cell' && editorOf(columnId) === 'checkbox') return;
    const s = state.value;
    if (s.active) {
      if (mode === 'row' && s.activeRowId === rowId) {
        setState((st) => ({ ...st, active: { rowId, columnId } }));
        return;
      }
      if (s.active.rowId === rowId && s.active.columnId === columnId) return;
      commitWith('none', false);
      if (state.value.active) return;
    }
    const drafts = new Map<string, unknown>();
    if (mode === 'row') {
      for (const id of args.columnIds) if (isEditable(row, id)) drafts.set(keyOf(rowId, id), draftFor(row, id, id === columnId ? initialText : undefined));
    } else {
      drafts.set(keyOf(rowId, columnId), draftFor(row, columnId, initialText));
    }
    setState((st) => {
      const errors = new Map(st.errors);
      for (const k of drafts.keys()) errors.delete(k);
      return { active: { rowId, columnId }, activeRowId: mode === 'row' ? rowId : null, initialText, drafts, errors };
    });
  };

  const setDraft = (rowId: string, columnId: string, value: unknown) =>
    setState((s) => {
      const key = keyOf(rowId, columnId);
      if (!s.drafts.has(key)) return s;
      const drafts = new Map(s.drafts).set(key, value);
      const errors = new Map(s.errors);
      errors.delete(key);
      return { ...s, drafts, errors };
    });

  const toggle = (rowId: string, columnId: string) => {
    const args = a();
    const row = args.getRow(rowId);
    if (!row || !isEditable(row, columnId)) return;
    const key = keyOf(rowId, columnId);
    const s = state.value;
    if (s.drafts.has(key)) {
      setDraft(rowId, columnId, !s.drafts.get(key));
      return;
    }
    const oldValue = row.getValue(columnId);
    const newValue = !oldValue;
    const message = args.getColumnInfo(columnId)?.meta.validate?.(newValue, row.original);
    if (message) {
      setErrors((errors) => errors.set(key, message));
      announce(args.locale.editInvalid(message));
      return;
    }
    void applyBatch([{ row: row.original, rowId, columnId, oldValue, newValue, source: 'editor' }], true);
  };

  /** Parses and validates text for one cell; undefined when it can't be written there. */
  const pasteValue = (row: GridRow<TData>, columnId: string, text: string): { ok: true; value: unknown } | undefined => {
    const args = a();
    const meta = args.getColumnInfo(columnId)?.meta ?? {};
    const read = store.readers.get(columnId);
    const parsed = parseEditValue(text, {
      editor: resolveEditor(meta),
      meta,
      row: row.original,
      source: read ? read(row.original, row.index) : undefined,
      localeCode: args.locale.code,
    });
    if (!parsed.ok || meta.validate?.(parsed.value, row.original)) return undefined;
    return parsed;
  };

  const paste = (text: string) => {
    const ctx = a().getRangeContext?.();
    if (!ctx) return;
    const plan = planPaste({
      matrix: parseTsv(text),
      bounds: ctx.bounds,
      focused: ctx.focused,
      rowCount: ctx.rows.length,
      columnCount: ctx.columnIds.length,
    });
    let skipped = 0;
    const edits: CellEditParams<TData>[] = [];
    for (const cell of plan.cells) {
      const row = ctx.rows[cell.rowIndex];
      const columnId = ctx.columnIds[cell.columnIndex];
      const parsed = row && columnId && isEditable(row, columnId) ? pasteValue(row, columnId, cell.text) : undefined;
      if (!row || !columnId || !parsed) {
        skipped++;
        continue;
      }
      const oldValue = row.getValue(columnId);
      if (valuesEqual(oldValue, parsed.value)) continue;
      edits.push({ row: row.original, rowId: row.id, columnId, oldValue, newValue: parsed.value, source: 'paste' });
    }
    if (edits.length) void applyBatch(edits, true);
    if (skipped) announce(a().locale.pasteSkipped(skipped));
  };

  const clear = () => {
    const ctx = a().getRangeContext?.();
    if (!ctx) return;
    const b = ctx.bounds ?? (ctx.focused && { minRowIndex: ctx.focused.rowIndex, maxRowIndex: ctx.focused.rowIndex, minColumnIndex: ctx.focused.columnIndex, maxColumnIndex: ctx.focused.columnIndex });
    if (!b) return;
    const edits: CellEditParams<TData>[] = [];
    let cleared = 0;
    for (let r = b.minRowIndex; r <= b.maxRowIndex; r++) {
      const row = ctx.rows[r];
      if (!row) continue;
      for (let c = b.minColumnIndex; c <= b.maxColumnIndex; c++) {
        const columnId = ctx.columnIds[c];
        if (!columnId || !isEditable(row, columnId)) continue;
        cleared++;
        const newValue = emptyValue(editorOf(columnId));
        const oldValue = row.getValue(columnId);
        if (!valuesEqual(oldValue, newValue)) edits.push({ row: row.original, rowId: row.id, columnId, oldValue, newValue, source: 'clear' });
      }
    }
    if (edits.length) void applyBatch(edits, true);
    if (cleared) announce(a().locale.cellsCleared(cleared));
  };

  const fill = (source: FillBounds, target: FillBounds, series = false): FillBounds | null => {
    const ctx = a().getRangeContext?.();
    if (!ctx) return null;
    let skipped = 0;
    const edits: CellEditParams<TData>[] = [];
    // A group row's cells show aggregates, not values to copy. Fillers have no value, and a tree
    // parent's aggregated cell shows its children's total: neither is a source.
    const isSource = (from: GridRow<TData>, columnId: string) => {
      const args = a();
      if (args.isGroupRow(from) || args.isServerNode(from.original) || args.isFiller(from.original)) return false;
      return !(from.subRows.length > 0 && args.getColumnInfo(columnId)?.meta.aggregation !== undefined);
    };
    const seriesValue = series
      ? fillSeries(
          source,
          target,
          (rowIndex, columnIndex) => {
            const from = ctx.rows[rowIndex];
            const columnId = ctx.columnIds[columnIndex];
            return from && columnId && isSource(from, columnId) ? { value: from.getValue(columnId) } : undefined;
          },
          (rowIndex) => {
            const row = ctx.rows[rowIndex];
            return !!row && !a().isGroupRow(row) && !a().isServerNode(row.original);
          },
        )
      : undefined;
    for (const cell of planFill(source, target)) {
      const row = ctx.rows[cell.rowIndex];
      const from = ctx.rows[cell.fromRowIndex];
      const columnId = ctx.columnIds[cell.columnIndex];
      const fromColumnId = ctx.columnIds[cell.fromColumnIndex];
      if (!row || !from || !columnId || !fromColumnId) continue;
      const args = a();
      // The value the series goes on with; without one the source is repeated.
      const next = seriesValue?.(cell);
      if (!isEditable(row, columnId) || !(next || isSource(from, fromColumnId))) {
        skipped++;
        continue;
      }
      const value = next ? next.value : from.getValue(fromColumnId);
      let newValue: unknown;
      if (fromColumnId === columnId) {
        // Same column: the value as is, still checked by the column's validate.
        const meta = args.getColumnInfo(columnId)?.meta ?? {};
        if (meta.validate?.(value, row.original)) {
          skipped++;
          continue;
        }
        newValue = value;
      } else {
        // Another column: through text, parsed by that column's editor, as paste does.
        const parsed = pasteValue(row, columnId, editorText(value, editorOf(fromColumnId), args.locale.code));
        if (!parsed) {
          skipped++;
          continue;
        }
        newValue = parsed.value;
      }
      const oldValue = row.getValue(columnId);
      if (valuesEqual(oldValue, newValue)) continue;
      edits.push({ row: row.original, rowId: row.id, columnId, oldValue, newValue, source: 'fill' });
    }
    const { locale } = a();
    if (edits.length) {
      void applyBatch(edits, true);
      announce(locale.cellsFilled(edits.length));
    }
    if (skipped) announce(locale.pasteSkipped(skipped));
    return edits.length ? target : null;
  };

  const fillDown = (): FillBounds | null => {
    const ctx = a().getRangeContext?.();
    if (!ctx) return null;
    if (ctx.bounds && ctx.bounds.maxRowIndex > ctx.bounds.minRowIndex) {
      return fill({ ...ctx.bounds, maxRowIndex: ctx.bounds.minRowIndex }, ctx.bounds);
    }
    const f = ctx.focused;
    // The row above must be on screen: never copy from an earlier page.
    if (!f || f.rowIndex <= (ctx.firstRowIndex ?? 0)) return null;
    const above = { minRowIndex: f.rowIndex - 1, maxRowIndex: f.rowIndex - 1, minColumnIndex: f.columnIndex, maxColumnIndex: f.columnIndex };
    return fill(above, { ...above, maxRowIndex: f.rowIndex });
  };

  const clearError = (rowId: string, columnId: string) => setErrors((e) => e.delete(keyOf(rowId, columnId)));

  // Read now, and tracked too: the version reads let a `computed` over `ref.canUndo()` follow the history.
  const track = () => {
    void historyVersion.value;
    void a().configHistory?.canUndo;
  };
  const canUndoNow = () => (track(), history.peekUndoSeq() !== undefined || a().configHistory?.peekUndoSeq() !== undefined);
  const canRedoNow = () => (track(), history.peekRedoSeq() !== undefined || a().configHistory?.peekRedoSeq() !== undefined);

  // Getters, so reads are always current (React rebuilds this object each render).
  return {
    get mode() {
      return a().mode;
    },
    get active() {
      return state.value.active;
    },
    get activeRowId() {
      return state.value.activeRowId;
    },
    get initialText() {
      return state.value.initialText;
    },
    isEditable,
    start,
    stop,
    commit,
    getDraft: (rowId, columnId) => state.value.drafts.get(keyOf(rowId, columnId)),
    setDraft,
    getError: (rowId, columnId) => state.value.errors.get(keyOf(rowId, columnId)),
    getStatus: (rowId, columnId) => {
      void storeVersion.value;
      return store.get(rowId, columnId)?.status;
    },
    isRowSaving: (rowId) => {
      void storeVersion.value;
      return store.isRowSaving(rowId);
    },
    paste,
    clear,
    applyBatch,
    setMoveHandler: (fn) => {
      moveHandler = fn;
    },
    setAnnouncer: (fn) => {
      announcer = fn;
    },
    setBatchListener: (fn) => {
      batchListener = fn;
    },
    editorOf,
    get hasEditableColumns() {
      const args = a();
      return args.columnIds.some((id) => !!args.getColumnInfo(id)?.meta.editable);
    },
    clearError,
    announce,
    hasDraft: (rowId, columnId) => state.value.drafts.has(keyOf(rowId, columnId)),
    toggle,
    undo,
    redo,
    get canUndo() {
      void historyVersion.value;
      return history.peekUndoSeq() !== undefined || !!a().configHistory?.canUndo;
    },
    get canRedo() {
      void historyVersion.value;
      return history.peekRedoSeq() !== undefined || !!a().configHistory?.canRedo;
    },
    canUndoNow,
    canRedoNow,
    clearRedo: history.clearRedo,
    getRangeContext: () => a().getRangeContext?.(),
    fill,
    fillDown,
  };
}

/** Wraps the edit history so every call that changes it (anything but the reads) reports the change. */
function trackHistory(history: EditHistory, changed: () => void): EditHistory {
  const reads = new Set<keyof EditHistory>(['epoch', 'peekUndoSeq', 'peekRedoSeq']);
  const out = {} as Record<string, unknown>;
  for (const [key, value] of Object.entries(history)) {
    out[key] = reads.has(key as keyof EditHistory)
      ? value
      : (...args: unknown[]) => {
          // `restoreFailed` calls `this.restore`: keep the original object as `this`.
          const result = (value as (...a: unknown[]) => unknown).apply(history, args);
          changed();
          return result;
        };
  }
  return out as EditHistory;
}
