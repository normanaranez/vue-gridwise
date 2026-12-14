import { mount } from '@vue/test-utils';
import { h } from 'vue';
import * as icons from '../../src/components/Icons';

test('every icon is an aria-hidden 14px svg with React\'s stroke attributes', () => {
  expect(Object.keys(icons)).toHaveLength(20);
  for (const Icon of Object.values(icons)) {
    const svg = mount(() => h(Icon)).find('svg');
    expect(svg.attributes()).toMatchObject({
      width: '14',
      height: '14',
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.6',
      'aria-hidden': 'true',
      focusable: 'false',
    });
    expect(svg.element.children.length).toBeGreaterThan(0);
  }
});

test('attributes passed in win over the defaults, like React\'s spread props', () => {
  const svg = mount(() => h(icons.IconChevronDown, { width: 20, class: 'x' })).find('svg');
  expect(svg.attributes('width')).toBe('20');
  expect(svg.classes()).toEqual(['x']);
  expect(svg.find('path').attributes('d')).toBe('M3.5 6L8 10.5 12.5 6');
});
