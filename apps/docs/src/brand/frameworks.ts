/**
 * GridWise ships for four frameworks, each with its own package and docs site.
 * The sites have the same pages at the same paths, so the switcher can link a
 * page straight to its twin. Keep this list in step with react-gridwise,
 * angular-gridwise and svelte-gridwise.
 */
export type FrameworkId = 'react' | 'vue' | 'angular' | 'svelte';

export interface Framework {
  id: FrameworkId;
  name: string;
  /** The npm package. */
  pkg: string;
  /** The docs site root, with a trailing slash. */
  docs: string;
  repo: string;
}

export const FRAMEWORKS: Framework[] = [
  { id: 'react', name: 'React', pkg: '@gridwise/react', docs: 'https://normanaranez.github.io/react-gridwise/', repo: 'https://github.com/normanaranez/react-gridwise' },
  { id: 'vue', name: 'Vue', pkg: '@gridwise/vue', docs: 'https://normanaranez.github.io/vue-gridwise/', repo: 'https://github.com/normanaranez/vue-gridwise' },
  { id: 'angular', name: 'Angular', pkg: '@gridwise/angular', docs: 'https://normanaranez.github.io/angular-gridwise/', repo: 'https://github.com/normanaranez/angular-gridwise' },
  { id: 'svelte', name: 'Svelte', pkg: '@gridwise/svelte', docs: 'https://normanaranez.github.io/svelte-gridwise/', repo: 'https://github.com/normanaranez/svelte-gridwise' },
];

/** This site's framework. */
export const CURRENT_FRAMEWORK: FrameworkId = 'vue';

/** Every framework but this site's, in list order. */
export const OTHER_FRAMEWORKS = FRAMEWORKS.filter((f) => f.id !== CURRENT_FRAMEWORK);

const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** "four" for four frameworks; digits past ten. */
export const frameworkCount = COUNT_WORDS[FRAMEWORKS.length] ?? String(FRAMEWORKS.length);

/** "React, Vue, Angular and Svelte", or "React, Angular and Svelte" for the other frameworks. */
export const listNames = (list: Framework[]) =>
  new Intl.ListFormat('en', { type: 'conjunction' }).format(list.map((f) => f.name)).replace(/, and /, ' and ');
