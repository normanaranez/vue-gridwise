---
"@gridwise/vue": minor
---

New `width` prop, next to `height`: a number in pixels or any CSS length. It defaults to `'100%'`, so the grid fills its container even inside a flex row, where it used to shrink to its content (pass `width="auto"` for the old behaviour there). The grid's border now counts inside its size (`box-sizing: border-box`), so in an app without a CSS reset `:height="480"` makes a grid exactly 480px tall (it was 482px) and `width="100%"` never overflows its container.
