import { themeToCssVars, type GridTheme } from '@gridwise/core';
import { themes } from '../../src/theme/presets';
import type { ColorMode, Density } from '../../src';

// The shared presets are tested in @gridwise/core; this map also has Vue's own, Element Plus.
describe('themeToCssVars', () => {
  const presets = Object.entries(themes) as [string, GridTheme][];
  const modes: ColorMode[] = ['light', 'dark'];
  const densities: Density[] = ['compact', 'standard', 'comfortable'];
  it.each(presets)('preset %s defines every token in both modes and densities', (_name, theme) => {
    for (const mode of modes) {
      for (const density of densities) {
        const vars = themeToCssVars(theme, mode, density);
        for (const [name, value] of Object.entries(vars)) {
          expect(typeof value, `${name} (${mode})`).toBe('string');
          expect(value.length, `${name} (${mode})`).toBeGreaterThan(0);
          expect(value, `${name} (${mode})`).not.toContain('undefined');
        }
      }
    }
  });
});
