import {defineConfig} from 'vite';

export default defineConfig({
  server:{
    host:'127.0.0.1',port:5175,strictPort:true,
    // Native probes produce large, continuously changing evidence trees.
    // They are not application inputs and must not block Vite's initial scan.
    watch:{ignored:[
      '**/analysis/**','**/docs/**',
      '**/test-results/**','**/playwright-report/**',
      '**/runtime-evidence/**','**/shanbei-h5/**',
      '**/.local/**','**/dist/**','**/coverage/**'
    ]},
    // First-request transformation is intentionally paid during server start
    // so Playwright never receives a listening-but-not-yet-responsive server.
    warmup:{clientFiles:['/src/app/main.ts']}
  },
  build:{target:'es2022'}
});

