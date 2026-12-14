import { antdTheme } from './antd';
import { bootstrapTheme } from './bootstrap';
import { chakraTheme } from './chakra';
import { defaultTheme } from './default';
import { elementPlusTheme } from './elementPlus';
import { materialTheme } from './material';
import { shadcnTheme } from './shadcn';

export { antdTheme, bootstrapTheme, chakraTheme, defaultTheme, elementPlusTheme, materialTheme, shadcnTheme };

/** All built-in theme presets, keyed by name. */
export const themes = {
  default: defaultTheme,
  material: materialTheme,
  antd: antdTheme,
  bootstrap: bootstrapTheme,
  chakra: chakraTheme,
  shadcn: shadcnTheme,
  // Vue only: Element Plus has no React version.
  elementPlus: elementPlusTheme,
} as const;

export type ThemeName = keyof typeof themes;
