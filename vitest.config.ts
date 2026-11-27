import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      // Vitest resets BASE_URL to '/'; pin it to vite.config's base so asset() is tested against production paths.
      env: { BASE_URL: viteConfig.base ?? '/' },
    },
  }),
);
