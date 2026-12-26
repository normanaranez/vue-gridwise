/**
 * The first element matching `selector` that belongs to this grid, not to a grid nested in one of its detail panels:
 * a nested grid may use the same row ids.
 */
export function ownElement(scrollEl: HTMLElement | null | undefined, selector: string): HTMLElement | null {
  if (!scrollEl) return null;
  for (const el of Array.from(scrollEl.querySelectorAll<HTMLElement>(selector))) {
    if (isOwnElement(scrollEl, el)) return el;
  }
  return null;
}

/** Whether `el` sits in the grid that `scrollEl` is, and not in a grid nested inside it. */
export function isOwnElement(scrollEl: HTMLElement, el: Element): boolean {
  return el.closest('[role="grid"],[role="treegrid"]') === scrollEl;
}
