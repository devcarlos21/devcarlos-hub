import { defineConfig } from 'vitest/config';

// Plain Node runtime: the Worker only uses web-standard APIs (fetch, Request,
// Response, URL, crypto, streams), and bindings are injected as fakes.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    restoreMocks: true,
  },
});
