import { createApp } from 'vue';
import GridWise, { DataGrid } from '../../src';

test('plugin registers DataGrid globally', () => {
  const app = createApp({}).use(GridWise);
  expect(app.component('DataGrid')).toBe(DataGrid);
});
