<script lang="ts">
import { defineComponent, h, type PropType, type VNodeChild } from 'vue';

export interface MenuEntry {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** Display string for the shortcut, e.g. `⌘⇧L`. */
  shortcut?: string;
  separatorBefore?: boolean;
  icon?: VNodeChild;
  checked?: boolean;
}

/** Moves focus between menu items with the arrow, Home and End keys. */
export function onMenuKeyDown(e: KeyboardEvent) {
  const root = e.currentTarget as HTMLElement;
  const items = Array.from(root.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])'));
  const i = items.indexOf(document.activeElement as HTMLElement);
  let next: HTMLElement | undefined;
  if (e.key === 'ArrowDown') next = items[(i + 1) % items.length];
  else if (e.key === 'ArrowUp') next = items[(i - 1 + items.length) % items.length];
  else if (e.key === 'Home') next = items[0];
  else if (e.key === 'End') next = items[items.length - 1];
  if (next) {
    e.preventDefault();
    next.focus();
  }
}

export const MenuList = defineComponent({
  name: 'MenuList',
  props: {
    items: { type: Array as PropType<MenuEntry[]>, required: true },
    label: { type: String, required: true },
  },
  emits: { close: () => true },
  setup(props, { emit }) {
    return () =>
      h(
        'div',
        { role: 'none', onKeydown: onMenuKeyDown, 'aria-label': props.label, class: 'flex flex-col' },
        props.items.map((item) =>
          h('div', { key: item.id, role: 'none' }, [
            item.separatorBefore ? h('div', { role: 'separator', class: 'my-1 h-px bg-dg-border' }) : null,
            h(
              'button',
              {
                type: 'button',
                role: item.checked === undefined ? 'menuitem' : 'menuitemcheckbox',
                'aria-checked': item.checked === undefined ? undefined : String(item.checked),
                'aria-disabled': item.disabled || undefined,
                disabled: item.disabled,
                onClick: () => {
                  item.onSelect();
                  emit('close');
                },
                class:
                  'flex w-full items-center gap-2 rounded-dg px-2 py-1.5 text-start hover:bg-dg-hover focus-visible:bg-dg-hover disabled:cursor-not-allowed disabled:opacity-40',
              },
              [
                h('span', { class: 'flex w-4 justify-center text-dg-muted' }, [item.icon as never]),
                h('span', { class: 'flex-1 whitespace-nowrap' }, item.label),
                item.shortcut ? h('kbd', { class: 'ms-4 font-dg text-xs text-dg-muted' }, item.shortcut) : null,
              ],
            ),
          ]),
        ),
      );
  },
});
</script>

<script setup lang="ts">
import Popover from './Popover.vue';

defineProps<{
  open: boolean;
  anchor: HTMLElement | null;
  container: HTMLElement | null;
  items: MenuEntry[];
  label: string;
  placement?: 'bottom-start' | 'bottom-end';
}>();
const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <Popover
    :open="open"
    :anchor="anchor"
    :container="container"
    role="menu"
    :label="label"
    :placement="placement ?? 'bottom-start'"
    @close="emit('close')"
  >
    <MenuList :items="items" :label="label" @close="emit('close')" />
  </Popover>
</template>
