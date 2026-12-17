import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir:'tests/e2e',
  timeout:120_000,
  use:{
    headless:true,
    channel:'msedge',viewport:{width:1280,height:900},
    // The first Vite request can transform the full native Canvas module graph
    // on cold cache; do not treat that compile time as a navigation failure.
    navigationTimeout:120_000,
    baseURL:process.env.PLAYWRIGHT_BASE_URL??'http://127.0.0.1:5175'
  },
  webServer:{
    command:'npx vite --host 127.0.0.1 --port 5175 --strictPort',
    url:'http://127.0.0.1:5175/',
    reuseExistingServer:true,
    timeout:120000
  }
});

