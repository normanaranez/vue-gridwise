<script setup lang="ts">
import type { HighlighterGeneric } from 'shiki';
import { onBeforeUnmount, ref, watchEffect } from 'vue';
import { useDocsSettings } from './docsSettings';

type Lang = 'vue' | 'ts' | 'bash' | 'json' | 'css';

let highlighterPromise: Promise<HighlighterGeneric<Lang, 'github-light' | 'github-dark'>> | null = null;
function getHighlighter() {
  highlighterPromise ??= import('shiki').then(({ createHighlighter }) =>
    createHighlighter({ themes: ['github-light', 'github-dark'], langs: ['vue', 'ts', 'bash', 'json', 'css'] }),
  );
  return highlighterPromise;
}

/** Syntax-highlighted code with a copy button. Shiki loads on first use. */
const { code, lang = 'vue' } = defineProps<{ code: string; lang?: Lang }>();
const { colorMode } = useDocsSettings();
const html = ref<string | null>(null);
const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

watchEffect((onCleanup) => {
  let cancelled = false;
  const theme = colorMode.value === 'dark' ? 'github-dark' : 'github-light';
  const source = code;
  const language = lang;
  void getHighlighter().then((h) => {
    // github-light's orange (#e36209, used for SFC props and TS fields) is 3.9:1 on white; axe fails it.
    if (!cancelled) html.value = h.codeToHtml(source, { lang: language, theme, colorReplacements: { '#e36209': '#b54708' } });
  });
  onCleanup(() => {
    cancelled = true;
  });
});

function copy() {
  void navigator.clipboard.writeText(code);
  copied.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => (copied.value = false), 1500);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="group relative my-4 overflow-hidden rounded-2xl border border-line text-sm">
    <button
      type="button"
      class="gw-glass absolute end-2 top-2 z-10 rounded-md border border-line px-2 py-1 text-xs font-medium text-heading opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
      @click="copy"
    >
      {{ copied ? 'Copied' : 'Copy' }}
    </button>
    <!-- Shiki output is generated from our own example sources, not user input. -->
    <div v-if="html" class="overflow-auto [&>pre]:p-4" v-html="html" />
    <pre v-else class="overflow-auto bg-surface p-4" tabindex="0"><code>{{ code }}</code></pre>
  </div>
</template>
