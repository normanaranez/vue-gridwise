<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import { DataGrid, type DataGridRef } from '@gridwise/vue';
import { allPeople, type Person } from './mockApi';
import { personColumns } from './columns';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = allPeople();

interface Result {
  mountMs: number;
  fps: number;
  worstFrameMs: number;
}

// Mounts a 100k-row grid, then scrolls it programmatically for two seconds and
// measures frames. Numbers depend on your machine; compare runs, not absolutes.
const grid = ref<DataGridRef<Person> | null>(null);
const mounted = ref(false);
const result = shallowRef<Result | null>(null);
const running = ref(false);
let mountStart = 0;
let mountMs = 0;

const mount = () => {
  result.value = null;
  mountStart = performance.now();
  mounted.value = true;
  requestAnimationFrame(() => requestAnimationFrame(() => (mountMs = performance.now() - mountStart)));
};

const scroll = () => {
  running.value = true;
  const frames: number[] = [];
  const start = performance.now();
  let last = start;
  let row = 0;
  const tick = (now: number) => {
    frames.push(now - last);
    last = now;
    row += 400;
    grid.value?.scrollToRow(row % data.length);
    if (now - start < 2000) requestAnimationFrame(tick);
    else {
      running.value = false;
      result.value = {
        mountMs: Math.round(mountMs),
        fps: Math.round((frames.length / (now - start)) * 1000),
        worstFrameMs: Math.round(Math.max(...frames.slice(1))),
      };
    }
  };
  requestAnimationFrame(tick);
};

const button = 'rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50 dark:border-zinc-700';
</script>

<template>
  <div>
    <div class="mb-2 flex items-center gap-2">
      <button type="button" :class="button" :disabled="mounted" @click="mount">1. Mount 100k rows</button>
      <button type="button" :class="button" :disabled="!mounted || running" @click="scroll">2. Scroll for 2 s</button>
      <output v-if="result" class="text-sm">
        Mount {{ result.mountMs }} ms · {{ result.fps }} fps · worst frame {{ result.worstFrameMs }} ms
      </output>
    </div>
    <DataGrid
      v-if="mounted"
      ref="grid"
      :columns="personColumns"
      :data="data"
      :get-row-id="(r) => r.id"
      :height="420"
      :toolbar-controls="allToolbarControls"
      :sidebar="allSidebarTabs"
    />
  </div>
</template>
