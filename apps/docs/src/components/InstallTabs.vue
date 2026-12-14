<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue';
import { NPM_PACKAGE } from './repoStats';

const MANAGERS = [
  { id: 'npm', command: 'npm install' },
  { id: 'pnpm', command: 'pnpm add' },
  { id: 'yarn', command: 'yarn add' },
  { id: 'bun', command: 'bun add' },
] as const;
type Manager = (typeof MANAGERS)[number]['id'];

const KEY = 'docs:pm';
const EVENT = 'docs:pm-change';

function storedManager(): Manager {
  try {
    const v = localStorage.getItem(KEY);
    return MANAGERS.some((m) => m.id === v) ? (v as Manager) : 'npm';
  } catch {
    return 'npm';
  }
}

/**
 * Install command with npm / pnpm / yarn / bun tabs and a copy button.
 * The choice is remembered and shared by every instance on the site.
 */
const { pkg = NPM_PACKAGE, class: className = '' } = defineProps<{ pkg?: string; class?: string }>();

const pm = ref<Manager>(storedManager());
const copied = ref(false);
const tabs = ref<(HTMLButtonElement | null)[]>([]);
const uid = useId();
let timer: ReturnType<typeof setTimeout> | undefined;

const sync = () => (pm.value = storedManager());
onMounted(() => {
  window.addEventListener(EVENT, sync);
  window.addEventListener('storage', sync);
});
onBeforeUnmount(() => {
  window.removeEventListener(EVENT, sync);
  window.removeEventListener('storage', sync);
  clearTimeout(timer);
});

function choose(id: Manager) {
  pm.value = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // private mode: the choice just isn't remembered
  }
  window.dispatchEvent(new Event(EVENT));
}

// Arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation).
function onKeyDown(e: KeyboardEvent, i: number) {
  const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? MANAGERS.length - 1 : (i + delta + MANAGERS.length) % MANAGERS.length;
  if (!delta && e.key !== 'Home' && e.key !== 'End') return;
  e.preventDefault();
  choose(MANAGERS[to]!.id);
  tabs.value[to]?.focus();
}

const command = computed(() => `${MANAGERS.find((m) => m.id === pm.value)!.command} ${pkg}`);

function copy() {
  void navigator.clipboard?.writeText(command.value).then(() => {
    copied.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied.value = false), 1500);
  });
}
</script>

<template>
  <div :class="`not-prose gw-card overflow-hidden ${className}`">
    <div role="tablist" aria-label="Package manager" class="flex gap-1 border-b border-line px-2 pt-2">
      <button
        v-for="(m, i) in MANAGERS"
        :id="`${uid}-tab-${m.id}`"
        :key="m.id"
        :ref="(el) => (tabs[i] = el as HTMLButtonElement | null)"
        role="tab"
        type="button"
        :aria-selected="pm === m.id"
        :aria-controls="`${uid}-panel`"
        :tabindex="pm === m.id ? 0 : -1"
        :class="`-mb-px border-b-2 px-3 py-2 font-mono text-xs font-medium transition-colors ${
          pm === m.id ? 'border-gw-blue-500 text-heading' : 'border-transparent text-fg-muted hover:text-heading'
        }`"
        @click="choose(m.id)"
        @keydown="onKeyDown($event, i)"
      >
        {{ m.id }}
      </button>
    </div>
    <div :id="`${uid}-panel`" role="tabpanel" :aria-labelledby="`${uid}-tab-${pm}`" class="flex items-center gap-3 px-4 py-3">
      <code class="min-w-0 flex-1 overflow-x-auto font-mono text-sm whitespace-nowrap text-heading"
        ><span aria-hidden="true" class="me-2 text-gw-blue-700 select-none dark:text-gw-mint-400">$</span>{{ command }}</code
      >
      <button
        type="button"
        class="shrink-0 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-heading transition-colors hover:bg-hover"
        @click="copy"
      >
        <span aria-live="polite">{{ copied ? 'Copied' : 'Copy' }}</span>
      </button>
    </div>
  </div>
</template>
