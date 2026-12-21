<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { CURRENT_FRAMEWORK, FRAMEWORKS } from '../../brand/frameworks';
import FrameworkIcon from './FrameworkIcon.vue';

/**
 * One button showing this site's framework; it opens a list of every framework
 * (from `FRAMEWORKS`, so adding one needs no change here), each linking to the
 * page you're on in that framework's docs. The sites share their paths.
 */
const { align = 'start' } = defineProps<{ align?: 'start' | 'end' }>();

const current = FRAMEWORKS.find((f) => f.id === CURRENT_FRAMEWORK)!;
const route = useRoute();
// Open for one path only, so navigating (the list's own link included) closes it.
const openOn = ref<string | null>(null);
const open = computed(() => openOn.value === route.path);
const setOpen = (next: boolean) => {
  openOn.value = next ? route.path : null;
};
const root = ref<HTMLElement>();
const button = ref<HTMLButtonElement>();
const listId = useId();
const path = computed(() => route.path.replace(/^\//, '') + route.hash);

const onPointer = (e: PointerEvent) => {
  if (!root.value?.contains(e.target as Node)) openOn.value = null;
};
// On the document, because clicking the list's own text leaves focus on the body; in the capture
// phase, so stopping it keeps a drawer around the switcher from closing too.
const onKey = (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return;
  e.stopPropagation();
  openOn.value = null;
  button.value?.focus();
};
function listen(on: boolean) {
  const method = on ? 'addEventListener' : 'removeEventListener';
  document[method]('pointerdown', onPointer as EventListener);
  document[method]('keydown', onKey as EventListener, true);
}
watch(open, listen);
onBeforeUnmount(() => listen(false));

function onFocusout(e: FocusEvent) {
  // Only when focus moves to something else: clicking the list's own text blurs to nothing
  // (outside clicks are handled on pointerdown).
  const next = e.relatedTarget as Node | null;
  if (open.value && next && !root.value?.contains(next)) setOpen(false);
}

const itemClass = (isCurrent: boolean) =>
  `flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-hover ${isCurrent ? 'bg-hover' : ''}`;
</script>

<template>
  <nav ref="root" aria-label="Framework" class="relative" @focusout="onFocusout">
    <button
      ref="button"
      type="button"
      :aria-expanded="open"
      :aria-controls="listId"
      title="Switch framework"
      class="flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line bg-page px-2.5 text-sm font-semibold text-heading transition-colors hover:bg-hover"
      @click="setOpen(!open)"
    >
      <FrameworkIcon :id="current.id" :size="16" />
      {{ current.name }}
      <svg
        viewBox="0 0 16 16"
        width="12"
        height="12"
        aria-hidden="true"
        focusable="false"
        :class="`text-fg-muted transition-transform ${open ? 'rotate-180' : ''}`"
      >
        <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
    <div
      v-if="open"
      :id="listId"
      :class="`absolute top-full z-50 mt-2 w-64 rounded-xl border border-line bg-page p-1.5 shadow-lg ${align === 'end' ? 'end-0' : 'start-0'}`"
    >
      <p class="px-2.5 pt-1.5 pb-2 text-xs font-bold tracking-wider text-fg-muted uppercase">GridWise for</p>
      <ul class="flex flex-col gap-0.5">
        <li v-for="f in FRAMEWORKS" :key="f.id">
          <component
            :is="f.id === CURRENT_FRAMEWORK ? RouterLink : 'a'"
            v-bind="
              f.id === CURRENT_FRAMEWORK
                ? { to: { path: route.path, hash: route.hash }, 'aria-current': 'page', onClick: () => setOpen(false) }
                : { href: f.docs + path }
            "
            :class="itemClass(f.id === CURRENT_FRAMEWORK)"
          >
            <FrameworkIcon :id="f.id" :size="20" />
            <span class="flex min-w-0 flex-col">
              <span class="text-sm font-semibold text-heading">{{ f.name }}</span>
              <span class="truncate font-mono text-[11px] text-fg-muted">{{ f.pkg }}</span>
            </span>
            <svg
              v-if="f.id === CURRENT_FRAMEWORK"
              viewBox="0 0 16 16"
              width="14"
              height="14"
              aria-hidden="true"
              focusable="false"
              class="ms-auto text-link"
            >
              <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </component>
        </li>
      </ul>
    </div>
  </nav>
</template>
