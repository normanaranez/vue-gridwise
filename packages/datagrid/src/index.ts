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
export { defaultDensity } from './theme/tokens';
export type { GridTokens, DensityTokens, ThemeOverrides } from './theme/tokens';

export { en } from './features/i18n/locales/en';
export { mergeLocale } from './features/i18n/LocaleProvider';

export { useDataGrid } from './core/useDataGrid';
export type { DataGridInstance, GridActions, DataState, UseDataGridOptions } from './core/useDataGrid';
export type * from './publicTypes';

export {
  localStorageAdapter,
  sessionStorageAdapter,
  noopStorageAdapter,
  memoryStorageAdapter,
} from './features/persistence/storageAdapters';
export { CONFIG_VERSION, configsEqual } from './features/persistence/config';

export { defaultHotkeys } from './features/hotkeys/useGridHotkeys';
export type {
  TextFilterValue,
  NumberFilterValue,
  DateFilterValue,
  SetFilterValue,
  ColumnFilterValue,
} from './features/filter/filterFns';
export { matchFilter } from './features/filter/filterFns';
export { aggregations } from './features/grouping/aggregations';
export { TREE_COLUMN_ID } from './features/tree/treeData';

export type * from './types';
// The props `<DataGrid>` declares (React's, minus the callbacks that are events): for wrapper components.
export type { DataGridComponentProps } from './components/GridContext';

declare module 'vue' {
  interface GlobalComponents {
    DataGrid: typeof DataGrid;
    DataGridThemeProvider: typeof import('./theme/ThemeProvider').DataGridThemeProvider;
  }
}
