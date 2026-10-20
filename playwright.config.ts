import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir:'tests/e2e',
  use:{channel:'msedge',viewport:{width:1280,height:900}},
  webServer:{
    command:'npm run dev',
    url:'http://127.0.0.1:5174/',
    reuseExistingServer:true,
    timeout:120000
  }
});

