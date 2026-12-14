import type { Plugin } from 'vue';
import DataGrid from './DataGrid.vue';
import { DataGridThemeProvider } from './theme/ThemeProvider';

/**
 * Registers the grid components globally: `app.use(GridWise)`. Named imports (`import { DataGrid } from
 * '@gridwise/vue'`) are still the recommended way. The plugin doesn't load CSS; import `@gridwise/vue/styles.css` once.
 */
export const GridWise: Plugin = {
  install(app) {
    app.component('DataGrid', DataGrid);
    app.component('DataGridThemeProvider', DataGridThemeProvider);
  },
};
