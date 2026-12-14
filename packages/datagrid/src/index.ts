/**
 * @gridwise/vue — an AG Grid-style data grid for Vue.
 *
 * Main entry: the `DataGrid` component and the `GridWise` plugin (default export). Import `@gridwise/vue/styles.css`
 * once in your app.
 */
import DataGrid from './DataGrid.vue';
import { GridWise } from './plugin';

export { DataGrid, GridWise };
export default GridWise;

declare module 'vue' {
  interface GlobalComponents {
    DataGrid: typeof DataGrid;
  }
}
