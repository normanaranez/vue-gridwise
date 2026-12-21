<script setup lang="ts">
import { listNames, OTHER_FRAMEWORKS } from '../brand/frameworks';

/** Getting-started note pointing users of the other frameworks to their own package and docs. */
const names = listNames(OTHER_FRAMEWORKS).replace(/ and ([^ ]+)$/, ' or $1');
const separator = (i: number) => (i === 0 ? '' : i === OTHER_FRAMEWORKS.length - 1 ? ' and ' : ', ');
</script>

<template>
  <p>
    Using {{ names }}? The same grid is available as
    <template v-for="(f, i) in OTHER_FRAMEWORKS" :key="f.id">{{ separator(i) }}<a :href="`${f.docs}getting-started`"><code>{{ f.pkg }}</code></a></template>, each with its own docs. The framework switcher in the header opens the page you&apos;re reading in another framework&apos;s docs.
  </p>
</template>
