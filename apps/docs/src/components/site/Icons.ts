import { h, type FunctionalComponent } from 'vue';

const base = { width: 16, height: 16, 'aria-hidden': 'true', focusable: 'false' } as const;
const stroke = { fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5' } as const;

function icon(attrs: Record<string, string>, ...children: ReturnType<typeof h>[]): FunctionalComponent {
  return () => h('svg', { viewBox: '0 0 16 16', ...base, ...attrs }, children);
}

export const HeartIcon = icon(
  { fill: 'currentColor' },
  h('path', { d: 'M8 14.3 6.9 13.3C3 9.8.5 7.6.5 4.9.5 2.7 2.2 1 4.4 1c1.2 0 2.4.6 3.1 1.5h1C9.2 1.6 10.4 1 11.6 1c2.2 0 3.9 1.7 3.9 3.9 0 2.7-2.5 4.9-6.4 8.4z' }),
);

export const CoffeeIcon = icon(
  { ...stroke, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  h('path', { d: 'M2.5 6h9v4.5a3.5 3.5 0 0 1-3.5 3.5H6a3.5 3.5 0 0 1-3.5-3.5z' }),
  h('path', { d: 'M11.5 7h1a2 2 0 0 1 0 4h-1' }),
  h('path', { d: 'M5 1.5v2M8 1.5v2' }),
);

export const MailIcon = icon(
  { ...stroke, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  h('path', { d: 'M2.5 3.5h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z' }),
  h('path', { d: 'm2 4.5 6 4.5 6-4.5' }),
);

export const SunIcon = icon(
  { ...stroke, 'stroke-linecap': 'round' },
  h('circle', { cx: '8', cy: '8', r: '3' }),
  h('path', { d: 'M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1' }),
);

export const MoonIcon = icon(
  { ...stroke, 'stroke-linejoin': 'round' },
  h('path', { d: 'M13.5 9.5A6 6 0 0 1 6.5 2.5a6 6 0 1 0 7 7z' }),
);

export const MonitorIcon = icon(
  { ...stroke, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  h('rect', { x: '1.5', y: '2.5', width: '13', height: '9', rx: '1.5' }),
  h('path', { d: 'M5.5 14h5M8 11.5V14' }),
);

export const MenuIcon = icon({ ...stroke, 'stroke-linecap': 'round' }, h('path', { d: 'M2 4h12M2 8h12M2 12h12' }));

export const CloseIcon = icon({ ...stroke, 'stroke-linecap': 'round' }, h('path', { d: 'M3.5 3.5l9 9M12.5 3.5l-9 9' }));

export const ArrowRightIcon = icon(
  { ...stroke, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  h('path', { d: 'M3 8h10M9 4l4 4-4 4' }),
);

// Single-colour marks: the site only uses colours from the GridWise logo.
export const NpmIcon = icon(
  { fill: 'currentColor' },
  h('path', { 'fill-rule': 'evenodd', d: 'M0 0h16v16H0zM3 3v10h5V5.5h2.5V13H13V3z' }),
);

export const GithubIcon = icon(
  { fill: 'currentColor' },
  h('path', {
    d: 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z',
  }),
);

export const StarIcon: FunctionalComponent = () =>
  h('svg', { viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': 'true', focusable: 'false', fill: 'currentColor' }, [
    h('path', {
      d: 'M8 .25a.75.75 0 01.67.42l1.88 3.81 4.2.61a.75.75 0 01.42 1.28l-3.04 2.96.72 4.19a.75.75 0 01-1.09.79L8 12.33l-3.76 1.98a.75.75 0 01-1.09-.79l.72-4.19L.83 6.37a.75.75 0 01.42-1.28l4.2-.61L7.33.67A.75.75 0 018 .25z',
    }),
  ]);
