/** A block of cells by row and data-column index (system columns left out), both ends included. */
export interface FillBounds {
  minRowIndex: number;
  maxRowIndex: number;
  minColumnIndex: number;
  maxColumnIndex: number;
}

export interface FillCell {
  rowIndex: number;
  columnIndex: number;
  /** The source cell whose value this cell gets. */
  fromRowIndex: number;
  fromColumnIndex: number;
}

/** The source block grown towards the pointer along the axis it moved further on, or null inside the source. */
export function fillTarget(source: FillBounds, pointer: { rowIndex: number; columnIndex: number }): FillBounds | null {
  const down = pointer.rowIndex - source.maxRowIndex;
  const up = source.minRowIndex - pointer.rowIndex;
  const right = pointer.columnIndex - source.maxColumnIndex;
  const left = source.minColumnIndex - pointer.columnIndex;
  const rows = Math.max(down, up, 0);
  const columns = Math.max(right, left, 0);
  if (!rows && !columns) return null;
  if (rows >= columns) {
    return down > 0 ? { ...source, maxRowIndex: pointer.rowIndex } : { ...source, minRowIndex: pointer.rowIndex };
  }
  return right > 0 ? { ...source, maxColumnIndex: pointer.columnIndex } : { ...source, minColumnIndex: pointer.columnIndex };
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Every target cell outside the source, with the source cell it repeats (the pattern stays aligned with the source). */
export function planFill(source: FillBounds, target: FillBounds): FillCell[] {
  const height = source.maxRowIndex - source.minRowIndex + 1;
  const width = source.maxColumnIndex - source.minColumnIndex + 1;
  const cells: FillCell[] = [];
  for (let r = target.minRowIndex; r <= target.maxRowIndex; r++) {
    for (let c = target.minColumnIndex; c <= target.maxColumnIndex; c++) {
      const inside = r >= source.minRowIndex && r <= source.maxRowIndex && c >= source.minColumnIndex && c <= source.maxColumnIndex;
      if (inside) continue;
      cells.push({
        rowIndex: r,
        columnIndex: c,
        fromRowIndex: source.minRowIndex + mod(r - source.minRowIndex, height),
        fromColumnIndex: source.minColumnIndex + mod(c - source.minColumnIndex, width),
      });
    }
  }
  return cells;
}
