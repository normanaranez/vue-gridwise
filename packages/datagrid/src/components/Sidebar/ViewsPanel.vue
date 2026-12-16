<script setup lang="ts">
import { computed, ref } from 'vue';
import { useGridUi } from '../GridContext';
import { inputClass } from '../../features/filter/filters/shared';
import { IconCheck, IconCopy, IconPencil, IconStar, IconTrash } from '../Icons';

/** Saved views: switch, save, save as new, rename, duplicate, delete and set default. */
const emit = defineEmits<{ applied: [] }>();
const ui = useGridUi();
const views = computed(() => ui.grid.views);
const t = computed(() => ui.grid.locale);
const newName = ref('');
const renaming = ref<string | null>(null);
const renameText = ref('');
// Delete takes a second click: the first one arms the button.
const armed = ref<string | null>(null);
const active = computed(() => views.value.activeView);

// The same small, muted icon buttons as the header cells' filter and menu buttons.
const iconBtn = 'rounded p-1 text-dg-muted hover:bg-dg-bg hover:text-dg-text';
// The same text buttons as the Columns panel's "Reset columns".
const textBtn = 'shrink-0 rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover';

const submitRename = (id: string) => {
  if (renameText.value.trim()) views.value.rename(id, renameText.value.trim());
  renaming.value = null;
};
// Chrome blurs an input as it's removed and Vue sees it (React doesn't): only a blur during renaming saves,
// so Escape and Enter, which end renaming first, don't save again.
const blurRename = (id: string) => {
  if (renaming.value === id) submitRename(id);
};
const cancelRename = (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  renaming.value = null;
};
const submitNew = () => {
  views.value.saveAsNew(newName.value.trim() || t.value.newViewName);
  newName.value = '';
};
const startRename = (id: string, name: string) => {
  renaming.value = id;
  renameText.value = name;
};
const clickDelete = (id: string) => {
  if (armed.value === id) {
    views.value.remove(id);
    armed.value = null;
  } else armed.value = id;
};
// React's `autoFocus` on the rename input.
const vFocus = { mounted: (el: HTMLElement) => el.focus() };
</script>

<template>
  <div class="flex flex-col gap-2 p-2">
    <ul class="flex flex-col" :aria-label="t.views">
      <li v-if="views.state.views.length === 0" class="px-2 py-3 text-center text-xs text-dg-muted">{{ t.noView }}</li>
      <li
        v-for="v in views.state.views"
        :key="v.id"
        class="group/view flex items-center gap-1.5 rounded-dg px-1.5 py-1 hover:bg-dg-hover focus-within:bg-dg-hover"
      >
        <span aria-hidden="true" class="flex w-4 shrink-0 justify-center text-dg-accent">
          <IconCheck v-if="v.id === views.state.activeViewId" />
        </span>
        <form v-if="renaming === v.id" class="min-w-0 flex-1" @submit.prevent="submitRename(v.id)">
          <input
            v-model="renameText"
            v-focus
            :class="inputClass"
            :aria-label="`${t.renameView} ${v.name}`"
            @keydown="cancelRename"
            @blur="blurRename(v.id)"
          />
        </form>
        <button
          v-else
          type="button"
          :aria-current="v.id === views.state.activeViewId || undefined"
          :class="`flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-start ${v.id === views.state.activeViewId ? 'font-semibold' : ''}`"
          @click="
            views.apply(v.id);
            emit('applied');
          "
        >
          <span class="truncate">{{ v.name }}</span>
          <span
            v-if="v.id === views.state.activeViewId && views.modified"
            class="size-2 shrink-0 rounded-full bg-dg-accent"
            role="img"
            :aria-label="t.viewModified"
            :title="t.viewModified"
          />
          <span v-if="v.id === views.state.defaultViewId" class="flex shrink-0 items-center gap-0.5 text-xs font-normal text-dg-muted">
            <IconStar width="10" height="10" fill="currentColor" />
            {{ t.defaultView }}
          </span>
          <span v-if="v.readOnly" class="shrink-0 text-xs font-normal text-dg-muted">{{ t.builtIn }}</span>
        </button>
        <span
          v-if="renaming !== v.id"
          :class="`flex shrink-0 items-center opacity-0 group-hover/view:opacity-100 group-focus-within/view:opacity-100 [@media(hover:none)]:opacity-100 ${armed === v.id ? 'opacity-100' : ''}`"
        >
          <button
            v-if="!v.readOnly"
            type="button"
            :class="iconBtn"
            :aria-label="`${t.renameView} ${v.name}`"
            :title="t.renameView"
            @click="startRename(v.id, v.name)"
          >
            <IconPencil />
          </button>
          <button type="button" :class="iconBtn" :aria-label="`${t.duplicateView} ${v.name}`" :title="t.duplicateView" @click="views.duplicate(v.id)">
            <IconCopy />
          </button>
          <button
            type="button"
            :class="iconBtn"
            :aria-label="`${t.setDefaultView} ${v.name}`"
            :aria-pressed="v.id === views.state.defaultViewId"
            :title="t.setDefaultView"
            @click="views.setDefault(v.id === views.state.defaultViewId ? null : v.id)"
          >
            <IconStar :fill="v.id === views.state.defaultViewId ? 'currentColor' : 'none'" />
          </button>
          <button
            v-if="!v.readOnly"
            type="button"
            :class="armed === v.id ? 'rounded px-1.5 py-0.5 text-xs font-medium text-dg-danger hover:bg-dg-bg' : `${iconBtn} hover:text-dg-danger`"
            :aria-label="`${t.deleteView} ${v.name}`"
            :title="t.deleteView"
            @blur="armed = null"
            @click="clickDelete(v.id)"
          >
            <template v-if="armed === v.id">{{ t.deleteView }}</template>
            <IconTrash v-else />
          </button>
        </span>
      </li>
    </ul>
    <div v-if="active && !active.readOnly && views.modified" class="flex items-center gap-2 border-t border-dg-border ps-2 pt-2">
      <span class="min-w-0 flex-1 truncate text-xs text-dg-muted">{{ t.viewModified }}</span>
      <button type="button" :class="textBtn" @click="views.saveActive()">{{ t.saveView }} “{{ active.name }}”</button>
    </div>
    <form class="flex gap-1 border-t border-dg-border pt-2" @submit.prevent="submitNew">
      <input v-model="newName" :class="inputClass" :aria-label="t.viewName" :placeholder="t.newViewName" />
      <button type="submit" :class="textBtn">{{ t.saveAsNewView }}</button>
    </form>
  </div>
</template>
