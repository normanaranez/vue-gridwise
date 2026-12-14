<script setup lang="ts">
import { computed, ref } from 'vue';
import { nav } from '../nav';

const emit = defineEmits<{ navigate: [] }>();

const query = ref('');
const sections = computed(() => {
  const q = query.value.trim().toLowerCase();
  return nav
    .map((s) => ({ ...s, pages: s.pages.filter((p) => !q || `${p.title} ${p.keywords ?? ''}`.toLowerCase().includes(q)) }))
    .filter((s) => s.pages.length);
});
</script>

<template>
  <nav aria-label="Documentation" class="flex flex-col gap-6 text-sm">
    <input
      v-model="query"
      type="search"
      aria-label="Search documentation"
      placeholder="Filter pages…"
      class="h-9 w-full rounded-[var(--radius-control)] border border-line bg-page px-3 text-heading placeholder:text-fg-muted"
    />
    <p v-if="sections.length === 0" class="text-fg-muted">No pages match “{{ query }}”.</p>
    <div v-for="section in sections" :key="section.title">
      <p class="mb-2 text-xs font-bold tracking-wider text-heading uppercase">{{ section.title }}</p>
      <ul class="space-y-0.5 border-s border-line">
        <li v-for="p in section.pages" :key="p.slug">
          <!-- Exact match only, like React's NavLink `end`. -->
          <RouterLink v-slot="{ href, navigate, isExactActive }" :to="`/${p.slug}`" custom>
            <a
              :href="href"
              :aria-current="isExactActive ? 'page' : undefined"
              :class="`-ms-px flex items-center gap-2 border-s-2 py-1.5 ps-3 transition-colors ${
                isExactActive ? 'border-gw-blue-500 font-semibold text-link' : 'border-transparent text-fg-muted hover:border-line-strong hover:text-heading'
              }`"
              @click="
                (e) => {
                  navigate(e);
                  emit('navigate');
                }
              "
            >
              {{ p.title }}
              <span v-if="p.advanced" class="rounded-full border border-line px-1.5 text-[10px] font-semibold tracking-wide text-fg-muted uppercase"
                >Advanced</span
              >
            </a>
          </RouterLink>
        </li>
      </ul>
    </div>
  </nav>
</template>
