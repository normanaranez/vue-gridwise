<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import RepoLinks from './RepoLinks.vue';
import SideNav from './SideNav.vue';
import ExampleSettings from './site/ExampleSettings.vue';
import FrameworkSwitcher from './site/FrameworkSwitcher.vue';
import { CloseIcon } from './site/Icons';
import SponsorButton from './site/SponsorButton.vue';

/** Slide-out navigation for small screens. */
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();

const panel = ref<HTMLDivElement>();
let opener: HTMLElement | null = null;

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') emit('close');
};

function teardown() {
  document.removeEventListener('keydown', onKey);
  document.body.style.overflow = '';
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      opener = document.activeElement as HTMLElement | null;
      document.addEventListener('keydown', onKey);
      document.body.style.overflow = 'hidden';
      await nextTick();
      panel.value?.querySelector<HTMLElement>('button, a, input')?.focus();
    } else {
      teardown();
      opener?.focus();
      opener = null;
    }
  },
);
onBeforeUnmount(teardown);
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 lg:hidden">
    <div class="gw-fade-in absolute inset-0 bg-gw-navy-950/60 backdrop-blur-sm" aria-hidden="true" @click="emit('close')" />
    <div
      id="site-drawer"
      ref="panel"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation"
      class="gw-slide-in absolute inset-y-0 start-0 flex w-[min(20rem,88vw)] flex-col gap-5 overflow-auto border-e border-line bg-page p-4"
    >
      <div class="flex items-center justify-between">
        <span class="font-display font-bold text-heading">Menu</span>
        <button
          type="button"
          aria-label="Close navigation"
          class="flex size-9 items-center justify-center rounded-[var(--radius-control)] text-heading hover:bg-hover"
          @click="emit('close')"
        >
          <CloseIcon />
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <RepoLinks />
        <SponsorButton />
      </div>
      <FrameworkSwitcher class="self-start" />
      <ExampleSettings show-label />
      <SideNav @navigate="emit('close')" />
    </div>
  </div>
</template>
