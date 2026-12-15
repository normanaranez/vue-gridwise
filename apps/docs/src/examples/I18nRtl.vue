<script setup lang="ts">
import { DataGrid, type GridLocale } from '@gridwise/vue';
import { allSidebarTabs, allToolbarControls } from './toolbar';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(300);

// Override any string; `code` drives number and date formatting.
const ar: Partial<GridLocale> = {
  code: 'ar-EG',
  searchPlaceholder: 'ابحث في كل الأعمدة…',
  noRows: 'لا توجد صفوف',
  export: 'تصدير',
  rowsCount: (shown, total) => `${shown.toLocaleString('ar-EG')} من ${total?.toLocaleString('ar-EG') ?? '؟'} صف`,
};
</script>

<!--
  In RTL, pinned-left columns sit on the right edge, arrow keys are mirrored,
  and resize handles flip sides.
-->
<template>
  <DataGrid :toolbar-controls="allToolbarControls" :sidebar="allSidebarTabs"
    :columns="personColumns"
    :data="data"
    :get-row-id="(r) => r.id"
    :height="420"
    dir="rtl"
    :locale="ar"
    :initial-config="{ columnPinning: { left: ['firstName'], right: [] } }"
  />
</template>
