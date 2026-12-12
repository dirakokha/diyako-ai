import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// DIAKO AI — shared by the browser prototype and the Tauri 2 desktop shell.
//
// Two consumers, one config:
//  * `npm run dev`      → the Arena/browser preview (proxied over https).
//  * `npm run desktop:dev` → `tauri dev` starts this same server and points a
//    native webview at http://localhost:5173.
//
// `TAURI_ENV_*` is injected by the Tauri CLI, which is the signal that we are
// running inside the desktop shell rather than behind the https preview proxy.
const isTauri = Boolean(process.env.TAURI_ENV_PLATFORM || process.env.TAURI_ENV_PLATFORM_VERSION);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative base so assets resolve inside the custom protocol Tauri serves.
  base: './',
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: false,
    // The Arena preview is served from a dynamic host; never hard-block it.
    allowedHosts: true,
    // The https preview is proxied on 443; a local webview must connect
    // directly or the socket never resolves.
    hmr: isTauri ? { protocol: 'ws', host: 'localhost', port: 5173 } : { clientPort: 443 },
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
  // Tauri builds for the host platform; keep the webview target explicit.
  clearScreen: false,
});
