import { inject, provide, type InjectionKey } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { DataGridInstance } from '../core/useDataGrid';

/**
 * What `<DataGrid>` provides to the components inside it. React's context also carries the props, refs, layout,
 * virtualizers and UI callbacks; those members arrive with the styled grid (Phase 4).
 */
export interface GridUiContextValue<TData extends RowData = RowData> {
  grid: DataGridInstance<TData>;
}

export const GridUiKey: InjectionKey<GridUiContextValue> = Symbol('dgGridUi');

export function provideGridUi<TData extends RowData>(value: GridUiContextValue<TData>): void {
  provide(GridUiKey, value as unknown as GridUiContextValue);
}

export function useGridUi<TData extends RowData = RowData>(): GridUiContextValue<TData> {
  const ctx = inject(GridUiKey, null);
  if (!ctx) throw new Error('[datagrid] Grid components must be rendered inside <DataGrid>.');
  return ctx as unknown as GridUiContextValue<TData>;
}
