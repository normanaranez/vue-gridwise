import type { SidebarOptions, SidebarTab } from '../../types';

const ALL_TABS: SidebarTab[] = ['columns', 'filters', 'views'];

/**
 * The sidebar tabs to show, in order. A tab's flag wins; without one, a tab is on
 * when `tabs` lists it, or (with no `tabs`) only Columns is on.
 */
export function resolveSidebarTabs(options: SidebarOptions | undefined): SidebarTab[] {
  const listed = options?.tabs;
  const order = listed ? [...new Set([...listed, ...ALL_TABS])] : ALL_TABS;
  return order.filter((id) => options?.[id] ?? (listed ? listed.includes(id) : id === 'columns'));
}
