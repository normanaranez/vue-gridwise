import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

export const NPM_PACKAGE = '@gridwise/vue';
export const GITHUB_REPO = 'normanaranez/vue-gridwise';

const CACHE_KEY = 'docs:repo-stats';
const CACHE_MS = 60 * 60 * 1000;

export interface Stats {
  downloads?: number;
  stars?: number;
}

async function weeklyDownloads(name: string, signal: AbortSignal): Promise<number | undefined> {
  const res = await fetch(`https://api.npmjs.org/downloads/point/last-week/${name}`, { signal });
  if (!res.ok) return undefined; // npm has no stats yet for brand-new packages
  const body = (await res.json()) as { downloads?: unknown };
  return typeof body.downloads === 'number' ? body.downloads : undefined;
}

async function loadStats(signal: AbortSignal): Promise<Stats> {
  const [downloads, stars] = await Promise.all([
    weeklyDownloads(NPM_PACKAGE, signal).catch(() => undefined),
    fetch(`https://api.github.com/repos/${GITHUB_REPO}`, { signal })
      .then((r) => (r.ok ? (r.json() as Promise<{ stargazers_count?: unknown }>) : undefined))
      .then((b) => (typeof b?.stargazers_count === 'number' ? b.stargazers_count : undefined))
      .catch(() => undefined),
  ]);
  return { downloads, stars };
}

function cached(): Stats {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as { at: number; stats: Stats } | null;
    return c && Date.now() - c.at < CACHE_MS ? c.stats : {};
  } catch {
    return {};
  }
}

/** Download and star counts, cached for an hour per browser session (GitHub allows 60 requests an hour). */
export function useRepoStats(): Ref<Stats> {
  const stats = ref<Stats>(cached());
  const controller = new AbortController();
  onMounted(() => {
    if (stats.value.downloads !== undefined || stats.value.stars !== undefined) return;
    void loadStats(controller.signal).then((s) => {
      if (controller.signal.aborted) return;
      stats.value = s;
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), stats: s }));
      } catch {
        // storage unavailable: refetch next time
      }
    });
  });
  onBeforeUnmount(() => controller.abort());
  return stats;
}
