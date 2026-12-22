import { cloudflareTest } from '@cloudflare/vitest-pool-workers';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      // wrangler.jsonc's main is a package export, and its compatibility date is
      // newer than the workerd bundled with this plugin version.
      main: './tests/integration/worker.ts',
      miniflare: { compatibilityDate: '2026-08-22' },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
    setupFiles: ['./tests/integration/setup.ts'],
  },
});
