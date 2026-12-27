import type { ColumnFilterValue, DateFilterValue, FilterJoin, NumberFilterValue, SetFilterValue, TextFilterValue } from '@gridwise/core';

/** A text, number or date filter. Split, one of its conditions as a filter of its own. */
export type ConditionFilter = Exclude<ColumnFilterValue, SetFilterValue>;

/** Each condition of a filter as a filter of its own, in order. */
export function splitConditions({ join: _join, more = [], ...first }: ConditionFilter): ConditionFilter[] {
  return [first, ...more.map((condition) => ({ ...condition, kind: first.kind }))] as ConditionFilter[];
}

/** The opposite of `splitConditions`: one filter with every condition. */
export function joinConditions([first, ...rest]: ConditionFilter[], join: FilterJoin): ConditionFilter | undefined {
  if (!first || rest.length === 0) return first;
  return { ...first, join, more: rest.map(({ kind: _kind, ...condition }) => condition) } as TextFilterValue | NumberFilterValue | DateFilterValue;
}
