export type DropPosition = 'before' | 'after' | 'inside';

export interface DropTarget {
  rowId: string;
  position: DropPosition;
}

/** A rendered row as drop logic sees it. */
export interface SlotRow {
  id: string;
  depth: number;
  /** Its children are showing under it (tree data). */
  expandedWithChildren: boolean;
  /** Group rows, tree fillers and server nodes can't be dragged or dropped on. */
  droppable: boolean;
}

/** The dragged row and its visible descendants (the rows after it that are deeper). */
export function blockedIds(rows: readonly SlotRow[], dragIndex: number): Set<string> {
  const drag = rows[dragIndex];
  const out = new Set<string>();
  if (!drag) return out;
  out.add(drag.id);
  for (let i = dragIndex + 1; i < rows.length && (rows[i] as SlotRow).depth > drag.depth; i++) out.add((rows[i] as SlotRow).id);
  return out;
}

function sibling(rows: readonly SlotRow[], index: number, step: 1 | -1): SlotRow | undefined {
  const depth = (rows[index] as SlotRow).depth;
  for (let i = index + step; i >= 0 && i < rows.length; i += step) {
    const r = rows[i] as SlotRow;
    if (r.depth < depth) return undefined;
    if (r.depth === depth) return r;
  }
  return undefined;
}

/** Dropping here would leave the row where it is. */
export function isNoop(rows: readonly SlotRow[], dragIndex: number, target: DropTarget): boolean {
  if (target.position === 'after') return sibling(rows, dragIndex, -1)?.id === target.rowId;
  if (target.position === 'before') return sibling(rows, dragIndex, 1)?.id === target.rowId;
  return false;
}

/** Where the pointer is on a row (`fraction` from its top) means. */
export function pointerPosition(fraction: number, tree: boolean, expandedWithChildren: boolean): DropPosition {
  if (!tree) return fraction < 0.5 ? 'before' : 'after';
  if (fraction < 0.25) return 'before';
  // Under an open parent, the line would sit above its first child: read it as "inside".
  if (fraction > 0.75 && !expandedWithChildren) return 'after';
  return 'inside';
}

/**
 * Keyboard drop positions in screen order, and where the lifted row starts: between the positions of the rows above
 * it and below it (`start` is the index ArrowDown goes to; ArrowUp goes to `start - 1`).
 */
export function keyboardSlots(
  rows: readonly SlotRow[],
  dragIndex: number,
  tree: boolean,
  allowed: (target: DropTarget) => boolean,
): { slots: DropTarget[]; start: number } {
  const blocked = blockedIds(rows, dragIndex);
  const slots: DropTarget[] = [];
  let start = 0;
  rows.forEach((row, i) => {
    if (i === dragIndex) start = slots.length;
    if (blocked.has(row.id) || !row.droppable) return;
    const candidates: DropTarget[] = [];
    if (i === 0) candidates.push({ rowId: row.id, position: 'before' });
    if (tree) candidates.push({ rowId: row.id, position: 'inside' });
    if (!(tree && row.expandedWithChildren)) candidates.push({ rowId: row.id, position: 'after' });
    for (const t of candidates) if (!isNoop(rows, dragIndex, t) && allowed(t)) slots.push(t);
  });
  return { slots, start };
}
