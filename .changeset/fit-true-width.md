---
"@gridwise/vue": patch
---

`fitColumns` no longer shows a horizontal scrollbar on high-DPI displays. At 150% scale (for example 4K on Windows) the grid's inner width is a fraction of a pixel, which `clientWidth` rounds, sometimes up, so the fitted columns were up to a pixel too wide. The fit now measures the true width.
