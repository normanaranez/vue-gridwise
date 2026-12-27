/**
 * @gridwise/vue — an AG Grid-style data grid for Vue.
 *
 * Main entry: the `DataGrid` component, the `GridWise` plugin, locales and every
 * public type. Import `@gridwise/vue/styles.css` once in your app.
 */
import DataGrid from './DataGrid.vue';
import { GridWise } from './plugin';

export { DataGrid, GridWise };
export default GridWise;

export { DataGridThemeProvider, provideDataGridTheme } from './theme/ThemeProvider';
export { themes, defaultTheme, materialTheme, antdTheme, bootstrapTheme, chakraTheme, shadcnTheme, elementPlusTheme } from './theme/presets';
export type { ThemeName } from './theme/presets';
export { defaultDensity } from '@gridwise/core';
export type { GridTokens, DensityTokens, ThemeOverrides } from '@gridwise/core';

export { ar, de, en, es, fr, ja } from '@gridwise/core';
export { mergeLocale } from '@gridwise/core';

export { useDataGrid } from './core/useDataGrid';
export type { DataGridInstance, GridActions, DataState, UseDataGridOptions } from './core/useDataGrid';
export type * from './publicTypes';

export { localStorageAdapter, sessionStorageAdapter, noopStorageAdapter, memoryStorageAdapter } from '@gridwise/core';
export { CONFIG_VERSION, configsEqual } from '@gridwise/core';

export { defaultHotkeys } from '@gridwise/core';
export type { TextFilterValue, NumberFilterValue, DateFilterValue, SetFilterValue, ColumnFilterValue, FilterJoin, TextFilterCondition, NumberFilterCondition, DateFilterCondition, DateFilterPreset } from '@gridwise/core';
export { matchFilter } from '@gridwise/core';
export { aggregations } from '@gridwise/core';
export { TREE_COLUMN_ID } from '@gridwise/core';

export type * from './types';
// The props `<DataGrid>` declares (React's, minus the callbacks that are events): for wrapper components.
export type { DataGridComponentProps } from './components/GridContext';

declare module 'vue' {
  interface GlobalComponents {
    DataGrid: typeof DataGrid;
    DataGridThemeProvider: typeof import('./theme/ThemeProvider').DataGridThemeProvider;
  }
}
