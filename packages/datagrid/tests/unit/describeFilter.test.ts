import { expect, test } from 'vitest';
import { describeFilter } from '../../src/features/filter/FilterChips.vue';
import { ar, en, es } from '../../src';

test('filter chips describe number and date operators, blank ones included', () => {
  expect(describeFilter({ kind: 'number', op: 'greaterThanOrEqual', value: 40 }, en)).toBe('≥ 40');
  expect(describeFilter({ kind: 'number', op: 'notEquals', value: 1 }, en)).toBe('≠ 1');
  expect(describeFilter({ kind: 'number', op: 'notBlank' }, en)).toBe('Not blank');
  expect(describeFilter({ kind: 'date', op: 'blank' }, en)).toBe('Blank');
  expect(describeFilter({ kind: 'date', op: 'notBlank' }, en)).toBe('Not blank');
});

test('filter chips join several conditions with the lower-case join text', () => {
  expect(describeFilter({ kind: 'number', op: 'greaterThan', value: 10, join: 'and', more: [{ op: 'lessThan', value: 50 }] }, en)).toBe('> 10 and < 50');
  expect(describeFilter({ kind: 'text', op: 'contains', value: 'Sales', join: 'or', more: [{ op: 'contains', value: 'Tech' }] }, en)).toBe('contains “Sales” or contains “Tech”');
  expect(describeFilter({ kind: 'date', op: 'before', value: '2024-01-01', join: 'or', more: [{ op: 'today' }, { op: 'blank' }] }, en)).toBe('before 2024-01-01 or Today or Blank');
  expect(describeFilter({ kind: 'number', op: 'blank' }, en)).toBe('Blank');
});

test('filter chips join conditions the way the language writes them', () => {
  expect(describeFilter({ kind: 'date', op: 'blank', join: 'or', more: [{ op: 'today' }, { op: 'blank' }] }, es)).toBe('Vacío u Hoy o Vacío');
  expect(describeFilter({ kind: 'number', op: 'greaterThan', value: 10, join: 'and', more: [{ op: 'blank' }] }, ar)).toBe('> 10 وفارغ');
});
