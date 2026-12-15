import type { GridTheme } from '../tokens';
import { defaultTheme } from './default';

const font = '"Helvetica Neue", Helvetica, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "微软雅黑", Arial, sans-serif';

/**
 * Element Plus: #409eff primary, 4px radius, light `#ebeef5` table lines and 40px rows. Values are Element Plus's own
 * CSS variables (`theme-chalk` `base.css` and `dark/css-vars.css`) and its `el-table` sizes (small, default, large).
 * Vue only: Element Plus has no React version, so `@gridwise/react` has no such preset.
 * No pinned-column shadow: el-table draws its fixed-column shadow outside the column while scrolled, which a box-shadow
 * on the pinned cells can't; an inset one showed as a band down the body rows' outer edge only.
 */
export const elementPlusTheme: GridTheme = {
  name: 'elementPlus',
  light: {
    ...defaultTheme.light,
    bg: '#ffffff',
    // el-table's header is the blank fill with secondary text.
    headerBg: '#ffffff',
    headerText: '#909399',
    border: '#ebeef5',
    rowHover: '#f5f7fa',
    rowSelected: '#ecf5ff',
    rowStripe: '#fafafa',
    rangeBg: 'rgba(64, 158, 255, 0.10)',
    rangeBorder: '#409eff',
    text: '#606266',
    textMuted: '#909399',
    accent: '#409eff',
    accentText: '#ffffff',
    danger: '#f56c6c',
    radius: '4px',
    font,
    fontSize: '14px',
    headerFontWeight: '600',
    pinnedShadow: 'none',
    focusRing: '#409eff',
    menuBg: '#ffffff',
    menuShadow: '0px 0px 12px rgba(0, 0, 0, 0.12)',
    inputBg: '#ffffff',
    inputBorder: '#dcdfe6',
    overlayBg: 'rgba(255, 255, 255, 0.9)',
    skeleton: '#f0f2f5',
  },
  dark: {
    ...defaultTheme.dark,
    bg: '#141414',
    headerBg: '#141414',
    headerText: '#a3a6ad',
    border: '#363637',
    rowHover: '#262727',
    rowSelected: '#18222b',
    rowStripe: '#1d1d1d',
    rangeBg: 'rgba(64, 158, 255, 0.18)',
    rangeBorder: '#409eff',
    text: '#cfd3dc',
    textMuted: '#a3a6ad',
    accent: '#409eff',
    accentText: '#ffffff',
    danger: '#f56c6c',
    radius: '4px',
    font,
    fontSize: '14px',
    headerFontWeight: '600',
    pinnedShadow: 'none',
    focusRing: '#409eff',
    menuBg: '#1d1e1f',
    menuShadow: '0px 0px 12px rgba(0, 0, 0, 0.72)',
    inputBg: '#141414',
    inputBorder: '#4c4d4f',
    overlayBg: 'rgba(0, 0, 0, 0.8)',
    skeleton: '#303030',
  },
  // el-table: 23px line height plus 4/8/12px vertical padding and a 1px line; 8/12/16px cell padding.
  density: {
    compact: { rowHeight: 32, headerHeight: 32, cellPaddingX: 8 },
    standard: { rowHeight: 40, headerHeight: 40, cellPaddingX: 12 },
    comfortable: { rowHeight: 48, headerHeight: 48, cellPaddingX: 16 },
  },
};
