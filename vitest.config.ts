import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/Portfolio/',
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
