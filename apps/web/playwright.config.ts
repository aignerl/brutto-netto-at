// SPDX-License-Identifier: MIT
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests', outputDir: './test-results', reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4179', headless: true },
  webServer: { command: 'npm run dev -- --port 4179 --strictPort', url: 'http://127.0.0.1:4179', reuseExistingServer: !process.env.CI },
});
