---
"@gridwise/vue": patch
---

`fit-columns` grids no longer blink when their rows and columns both only just overflow. The grid now always keeps room for its vertical scrollbar while `fit-columns` is on, so the fitted widths don't change as the scrollbar comes and goes (each scrollbar used to make the other appear and disappear, refitting the columns every frame). If you added `scrollbar-gutter: stable` to the grid yourself as a workaround, you can remove it.
