import { defineAsyncComponent, type Component } from 'vue';
import AdvancedBadge from './AdvancedBadge.vue';
import Callout from './Callout.vue';
import Example from './Example.vue';
import InstallTabs from './InstallTabs.vue';
import Kbd from './Kbd.vue';
import MdxLink from './MdxLink.vue';
import OtherFrameworks from './OtherFrameworks.vue';

// The props tables carry the generated API JSON (~110 kB); load it only on pages that show one.
const PropsTable = defineAsyncComponent(() => import('./PropsTable.vue'));

/** Components available in every MDX page without an import; `a` routes internal links. */
export const mdxComponents: Record<string, Component> = { a: MdxLink, AdvancedBadge, Example, InstallTabs, Callout, Kbd, OtherFrameworks, PropsTable };
