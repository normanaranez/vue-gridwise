<script setup lang="ts">
import { MDXProvider } from '@mdx-js/vue'
import DocLayout from './components/DocLayout.vue'
import { provideDocsSettings } from './components/docsSettings'
import { mdxComponents } from './components/mdxComponents'

provideDocsSettings()
</script>

<template>
  <MDXProvider :components="mdxComponents">
    <DocLayout />
  </MDXProvider>
</template>
