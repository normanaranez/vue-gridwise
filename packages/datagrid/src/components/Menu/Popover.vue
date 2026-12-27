<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref, watch, type WatchSource } from 'vue';
import { GridUiKey } from '../GridContext';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const props = withDefaults(
  defineProps<{
    open: boolean;
    anchor: HTMLElement | null;
    /** Element to render into; must be inside the grid root so theme variables apply. */
    container: HTMLElement | null;
    className?: string;
    role?: 'dialog' | 'menu';
    label: string;
    placement?: 'bottom-start' | 'bottom-end';
    /** Focus the first focusable child on open (default true). */
    autoFocus?: boolean;
  }>(),
  { className: undefined, role: 'dialog', placement: 'bottom-start', autoFocus: true },
);
const emit = defineEmits<{ close: [] }>();

// Every grid menu goes through here, so `classNames.menu` applies to all of them.
const ui = inject(GridUiKey, null);
const el = ref<HTMLDivElement | null>(null);
const pos = ref<{ top: number; left: number } | null>(null);

/** React's effect with deps: runs after mount and whenever `source` changes, cleaning up the previous run first. */
function effect(source: WatchSource, run: () => (() => void) | void) {
  let cleanup: (() => void) | void;
  const go = () => {
    cleanup?.();
    cleanup = run();
  };
  onMounted(go);
  watch(source, go, { flush: 'post' });
  onBeforeUnmount(() => cleanup?.());
}

effect(
  () => [props.open, props.anchor, props.placement],
  () => {
    const anchor = props.anchor;
    if (!props.open || !anchor) return;
    let above = false;
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const w = el.value?.offsetWidth ?? 220;
      const h = el.value?.offsetHeight ?? 200;
      const rtl = getComputedStyle(anchor).direction === 'rtl';
      const alignEnd = props.placement === 'bottom-end' ? !rtl : rtl;
      let left = alignEnd ? r.right - w : r.left;
      let top = r.bottom + 4;
      left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
      // Keep the side while the popover fits there, so it doesn't jump when its content changes.
      if (above ? r.top - h - 4 < 8 : top + h > window.innerHeight - 8) above = top + h > window.innerHeight - 8;
      if (above) top = Math.max(8, r.top - h - 4);
      pos.value = { top, left };
    };
    place();
    const raf = requestAnimationFrame(() => {
      // Its real size is known now: choose the side again.
      above = false;
      place();
    });
    // The content can grow while it is open (a second filter condition).
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place);
    if (el.value) resize?.observe(el.value);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      cancelAnimationFrame(raf);
      resize?.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  },
);

// Focus in on open, back to the anchor on close.
effect(
  () => [props.open, props.anchor, props.autoFocus],
  () => {
    if (!props.open) return;
    const anchor = props.anchor;
    const previous = (document.activeElement as HTMLElement | null) ?? anchor;
    if (props.autoFocus) {
      const focusIn = () => (el.value?.querySelector<HTMLElement>(FOCUSABLE) ?? el.value)?.focus();
      // Now, not only in the next frame as React does: Vue mounts the popover a tick later than React's discrete
      // update, and a key pressed in between (Escape straight after a right-click) went to the cell. The frame
      // still re-asserts focus over the grid's own rAF cell focus.
      focusIn();
      const id = requestAnimationFrame(focusIn);
      return () => {
        cancelAnimationFrame(id);
        (anchor ?? previous)?.focus?.();
      };
    }
    return () => (anchor ?? previous)?.focus?.();
  },
);

effect(
  () => [props.open, props.anchor],
  () => {
    if (!props.open) return;
    const anchor = props.anchor;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (el.value?.contains(t) || anchor?.contains(t)) return;
      emit('close');
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  },
);

const onKeyDown = (e: KeyboardEvent) => {
  e.stopPropagation();
  if (e.key === 'Escape') {
    e.preventDefault();
    emit('close');
    return;
  }
  if (e.key !== 'Tab') return;
  const items = Array.from(el.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
  if (items.length === 0) return;
  const first = items[0] as HTMLElement;
  const last = items[items.length - 1] as HTMLElement;
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
};
</script>

<template>
  <!-- The portal sits inside the grid root, so DOM events still bubble to the grid: stop the ones a header or cell acts on. -->
  <Teleport v-if="open && container" :to="container">
    <div
      ref="el"
      :role="role"
      :aria-label="label"
      :aria-modal="role === 'dialog' ? false : undefined"
      tabindex="-1"
      :class="`fixed z-50 min-w-48 rounded-dg bg-dg-menu p-1 text-dg-text shadow-dg-menu outline-none ${ui?.classNames.menu ?? ''} ${className ?? ''}`"
      :style="{ top: `${pos?.top ?? -9999}px`, left: `${pos?.left ?? -9999}px` }"
      @keydown="onKeyDown"
      @click.stop
      @pointerdown.stop
      @mousedown.stop
      @dblclick.stop
    >
      <slot />
    </div>
  </Teleport>
</template>
