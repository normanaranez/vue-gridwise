<script setup lang="ts">
import { computed } from 'vue';
import api from '../generated/api.json';

type Member = { name: string; type: string; optional: boolean; description: string; defaultValue?: string };
type Api = Record<string, { description: string; members: Member[] }>;
const data = api as Api;

/**
 * Props/fields table generated from the library's TypeScript types
 * (`pnpm --filter docs api` regenerates it). Vue only: `events` lists an emits interface
 * (`DataGridEmits`) as `@name` with its arguments.
 */
const props = defineProps<{ of: string; only?: string[]; exclude?: string[]; events?: boolean }>();

const entry = computed(() => data[props.of]);
const members = computed(() => {
  let list = entry.value?.members ?? [];
  if (props.only) list = props.only.map((n) => list.find((m) => m.name === n)).filter((m): m is Member => !!m);
  if (props.exclude) list = list.filter((m) => !props.exclude!.includes(m.name));
  return list;
});
</script>

<template>
  <p v-if="!entry" class="text-rose-600">Unknown type “{{ of }}”.</p>
  <div v-else class="not-prose my-4 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
    <table class="w-full text-sm">
      <caption class="sr-only">{{ of }}</caption>
      <thead class="bg-zinc-50 text-start dark:bg-zinc-900">
        <tr>
          <th scope="col" class="px-3 py-2 text-start font-semibold">{{ events ? 'Event' : 'Name' }}</th>
          <th scope="col" class="px-3 py-2 text-start font-semibold">{{ events ? 'Arguments' : 'Type' }}</th>
          <th scope="col" class="px-3 py-2 text-start font-semibold">Description</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="m in members" :key="m.name" class="border-t border-zinc-200 align-top dark:border-zinc-800">
          <td class="px-3 py-2 font-mono text-xs whitespace-nowrap">
            {{ events ? `@${m.name}` : m.name }}<span v-if="!m.optional && !events" class="text-rose-600" title="required"> *</span>
          </td>
          <td class="max-w-xs px-3 py-2 font-mono text-xs break-words text-zinc-600 dark:text-zinc-400">{{ m.type }}</td>
          <td class="px-3 py-2">
            <template v-if="m.description">{{ m.description }}</template>
            <span v-else class="text-zinc-400">—</span>
            <div v-if="m.defaultValue" class="mt-1 text-xs text-zinc-500">Default: <code>{{ m.defaultValue }}</code></div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
