import { createApp } from 'vue';
import GridWise, { DataGrid, DataGridThemeProvider } from '../../src';

test('plugin registers DataGrid globally', () => {
  const app = createApp({}).use(GridWise);
  expect(app.component('DataGrid')).toBe(DataGrid);
});

test('plugin registers DataGridThemeProvider globally', () => {
  const app = createApp({}).use(GridWise);
  expect(DataGridThemeProvider).toBeDefined();
  expect(app.component('DataGridThemeProvider')).toBe(DataGridThemeProvider);
});
