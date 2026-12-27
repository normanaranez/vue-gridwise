---
'@gridwise/vue': minor
---

`:filter-conditions="2"` lets users filter a text, number or date column by two conditions joined by "and" or "or", such as "greater than 30 and less than 50". Off by default. Filters keep the extra conditions in `join` and `more`; a server has to handle them before you turn this on for a server grid. The filter popup also stays inside the window when its content grows.
