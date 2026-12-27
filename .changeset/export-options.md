---
'@gridwise/vue': minor
---

Export options: `exportData` takes `columns` (in your order, hidden ones too), `csvDelimiter`, `csvDecimal` and `sheetName`, and `:export-defaults` sets options for every export, including the toolbar's and the cell menu's.

Fixed:

- On a server grid, exporting the selected rows after "select all" across pages now writes all of them, through `fetchAllForExport`. It wrote only the loaded ones. With row grouping or tree data it still writes the loaded ones.
- That export leaves out rows `isRowSelectable` rejects.
- Excel files show the time of dates that have one, instead of only the day. A `Date` made from a day in UTC, such as `new Date('2026-03-15')`, has a time in other time zones: use local midnight for plain days.
