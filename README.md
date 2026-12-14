<p align="center">
  <img alt="GridWise" src="https://raw.githubusercontent.com/normanaranez/react-gridwise/master/apps/docs/public/logo_with_name.png" width="420">
</p>

# @gridwise/vue

An AG Grid-style data grid for Vue 3, built on [TanStack Table](https://tanstack.com/table),
[TanStack Virtual](https://tanstack.com/virtual) and Tailwind CSS. It is the Vue edition of
[`@gridwise/react`](https://github.com/normanaranez/react-gridwise), with the same features, options, styles and
behaviour, written as idiomatic Vue: props and events, slots, `v-model:config`, composables and full Volar types.

> **Status:** pre-release, in development. Not published to npm yet. Progress is tracked feature by feature in
> [`docs/FEATURE_PARITY.md`](docs/FEATURE_PARITY.md). Until 0.1.0, see the React package's
> [documentation](https://normanaranez.github.io/react-gridwise/) for what the grid does.

## Install and quick start

Coming with the first release. The API will look like this:

```vue
<script setup lang="ts">
import { DataGrid } from '@gridwise/vue';
import '@gridwise/vue/styles.css';
</script>

<template>
  <DataGrid :columns="columns" :data="rows" :get-row-id="(row) => row.id" />
</template>
```

## Development

Requires Node 24 and pnpm 12.

```sh
pnpm install
pnpm dev            # docs site with the live library at http://localhost:5173
pnpm test           # unit, component and SSR tests
pnpm test:e2e:docker  # Playwright in the CI Docker image
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide.

## License

[MIT](LICENSE)
