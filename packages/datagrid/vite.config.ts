import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import pkg from './package.json' with { type: 'json' };

const external = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies)];

export default defineConfig({
  plugins: [vue(), vueJsx()],
  build: {
    lib: {
      entry: { index: 'src/index.ts', headless: 'src/headless.ts', 'vue-query': 'src/vueQuery.ts' },
      formats: ['es'],
    },
    rollupOptions: {
      external: (id) => external.some((dep) => id === dep || id.startsWith(`${dep}/`)),
      output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js' },
    },
    sourcemap: true,
    emptyOutDir: true,
  },
  resolve: {
    // Docs examples import the package by name; tests that render them (HeadlessExample) resolve it to the source.
    alias: [
      { find: /^@gridwise\/vue\/headless$/, replacement: fileURLToPath(new URL('./src/headless.ts', import.meta.url)) },
      { find: /^@gridwise\/vue\/vue-query$/, replacement: fileURLToPath(new URL('./src/vueQuery.ts', import.meta.url)) },
    ],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts'],
  },
});
