import type { Component } from 'vue';
import AdvancedBadge from './AdvancedBadge.vue';
import Callout from './Callout.vue';
import Example from './Example.vue';
import InstallTabs from './InstallTabs.vue';
import Kbd from './Kbd.vue';
import MdxLink from './MdxLink.vue';

/** Components available in every MDX page without an import; `a` routes internal links. */
export const mdxComponents: Record<string, Component> = { a: MdxLink, AdvancedBadge, Example, InstallTabs, Callout, Kbd };
