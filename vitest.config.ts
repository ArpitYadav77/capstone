import { defineConfig } from 'vitest/config'
import { fileURLToPath, URL } from 'node:url'

// Unit-test config for pure business logic (services, engines, aggregation).
// Node environment — these tests don't touch the DOM.
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globals: false,
  },
})
