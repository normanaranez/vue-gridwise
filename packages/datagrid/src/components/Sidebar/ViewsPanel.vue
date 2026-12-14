<script setup lang="ts">
import { computed, ref } from 'vue';
import { useGridUi } from '../GridContext';
import { inputClass } from '../../features/filter/filters/shared';

/** Saved views: switch, save, save as new, rename, duplicate, delete and set default. */
const emit = defineEmits<{ applied: [] }>();
const ui = useGridUi();
const views = computed(() => ui.grid.views);
const t = computed(() => ui.grid.locale);
const newName = ref('');
const renaming = ref<string | null>(null);
const renameText = ref('');
const active = computed(() => views.value.activeView);
const btn = 'rounded-dg px-1.5 py-0.5 text-xs hover:bg-dg-hover disabled:opacity-40';

const submitRename = (id: string) => {
  if (renameText.value.trim()) views.value.rename(id, renameText.value.trim());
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
// React's `autoFocus` on the rename input.
const vFocus = { mounted: (el: HTMLElement) => el.focus() };
</script>

<template>
  <div class="flex flex-col gap-3 p-2">
    <ul class="flex flex-col gap-1" :aria-label="t.views">
      <li v-if="views.state.views.length === 0" class="px-1 text-dg-muted">{{ t.noView }}</li>
      <li
        v-for="v in views.state.views"
        :key="v.id"
        :class="`flex flex-col gap-1 rounded-dg border px-2 py-1.5 ${v.id === views.state.activeViewId ? 'border-dg-accent' : 'border-dg-border'}`"
      >
        <form v-if="renaming === v.id" class="flex gap-1" @submit.prevent="submitRename(v.id)">
          <input v-model="renameText" v-focus :class="inputClass" :aria-label="t.viewName" />
          <button type="submit" :class="btn">{{ t.apply }}</button>
        </form>
        <button
          v-else
          type="button"
          :aria-current="v.id === views.state.activeViewId || undefined"
          class="flex items-center gap-1.5 text-start font-medium"
          @click="
            views.apply(v.id);
            emit('applied');
          "
        >
          <span class="truncate">{{ v.name }}</span>
          <span
            v-if="v.id === views.state.activeViewId && views.modified"
            class="size-2 rounded-full bg-dg-accent"
            role="img"
            :aria-label="t.viewModified"
            :title="t.viewModified"
          />
          <span v-if="v.readOnly" class="rounded bg-dg-hover px-1 text-[10px] text-dg-muted">{{ t.builtIn }}</span>
          <span v-if="v.id === views.state.defaultViewId" class="rounded bg-dg-hover px-1 text-[10px] text-dg-muted">{{ t.defaultView }}</span>
        </button>
        <div class="flex flex-wrap gap-0.5 text-dg-muted">
          <button v-if="!v.readOnly" type="button" :class="btn" @click="startRename(v.id, v.name)">{{ t.renameView }}</button>
          <button type="button" :class="btn" @click="views.duplicate(v.id)">{{ t.duplicateView }}</button>
          <button
            type="button"
            :class="btn"
            :aria-pressed="v.id === views.state.defaultViewId"
            @click="views.setDefault(v.id === views.state.defaultViewId ? null : v.id)"
          >
            {{ t.setDefaultView }}
          </button>
          <button v-if="!v.readOnly" type="button" :class="`${btn} hover:text-dg-danger`" @click="views.remove(v.id)">{{ t.deleteView }}</button>
        </div>
      </li>
    </ul>
    <button
      v-if="active && !active.readOnly && views.modified"
      type="button"
      class="rounded-dg bg-dg-accent px-2 py-1 text-dg-accent-text"
      @click="views.saveActive()"
    >
      {{ t.saveView }} “{{ active.name }}”
    </button>
    <form class="flex gap-1" @submit.prevent="submitNew">
      <input v-model="newName" :class="inputClass" :aria-label="t.viewName" :placeholder="t.newViewName" />
      <button type="submit" class="shrink-0 rounded-dg border border-dg-input-border px-2 text-xs hover:bg-dg-hover">{{ t.saveAsNewView }}</button>
    </form>
  </div>
</template>
