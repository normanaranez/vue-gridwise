export interface ChipRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Where a column dropped on the group panel goes among its chips: before the first chip (in reading order) that the
 * point comes before. A chip is "after" the point when it sits on a lower line, or on the same line past the point's
 * side of its centre. Chips must be given in display order.
 */
export function groupInsertIndex(chips: readonly ChipRect[], point: { x: number; y: number }, rtl = false): number {
  const i = chips.findIndex((c) => {
    if (point.y < c.top) return true;
    if (point.y > c.top + c.height) return false;
    const centre = c.left + c.width / 2;
    return rtl ? point.x > centre : point.x < centre;
  });
  return i === -1 ? chips.length : i;
}
