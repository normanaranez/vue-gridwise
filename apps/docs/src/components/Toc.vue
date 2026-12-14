<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const headings = ref<{ id: string; text: string; level: number }[]>([]);
let frame = 0;

// Pages load asynchronously, so headings are read a frame after the page (or its content) changes.
function collect() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('article h2[id], article h3[id]'));
    headings.value = els.map((el) => ({ id: el.id, text: el.textContent ?? '', level: el.tagName === 'H2' ? 2 : 3 }));
  });
}

const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(collect);

// The article is keyed by route, so it is a new element on every page: observe it again.
function observe() {
  observer?.disconnect();
  const article = document.querySelector('article');
  if (article) observer?.observe(article, { childList: true, subtree: true });
  collect();
}
onMounted(observe);
watch(() => route.path, observe, { flush: 'post' });
onBeforeUnmount(() => {
  observer?.disconnect();
  cancelAnimationFrame(frame);
});
</script>

<template>
  <nav v-if="headings.length >= 2" aria-label="On this page" class="sticky top-24 hidden max-h-[calc(100vh-7rem)] w-56 shrink-0 overflow-auto text-sm xl:block">
    <p class="mb-3 text-xs font-bold tracking-wider text-heading uppercase">On this page</p>
    <ul class="space-y-2 border-s border-line">
      <li v-for="h in headings" :key="h.id" :class="h.level === 3 ? 'ps-6' : 'ps-3'">
        <a :href="`#${h.id}`" class="-ms-px block text-fg-muted transition-colors hover:text-heading">{{ h.text }}</a>
      </li>
    </ul>
  </nav>
</template>
