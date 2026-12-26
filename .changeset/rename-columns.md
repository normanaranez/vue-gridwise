---
'@gridwise/vue': minor
---

Users can rename columns with `column-renaming`: **Rename column** in the header menu, or `F2` on a header. The new title is saved with the layout (`config.columnLabels`) and used in menus, filters and exports, and the column's id doesn't change. Lock a column with `meta: { renamable: false }`, or rename from code with `grid.actions.renameColumn`.
