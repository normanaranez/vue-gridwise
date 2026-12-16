---
"@gridwise/vue": minor
---

Size columns to fit the grid's width. Turn on `fitColumns` to fit on first render and again whenever the grid's width changes or a column is shown or hidden, or fit once with the header menu's new "Size columns to fit" item or `ref.sizeColumnsToFit()`. Columns keep their proportions and never pass their `minSize`/`maxSize`; `meta.fit: false` keeps a column at its own width.
