import { createApp } from 'vue';
import GridWise from '@gridwise/vue';
import '@gridwise/vue/styles.css';
import App from './App.vue';

// `app.use(GridWise)` registers <DataGrid> globally; App.vue also shows the named import.
createApp(App).use(GridWise).mount('#app');
