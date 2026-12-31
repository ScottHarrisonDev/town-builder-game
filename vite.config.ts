import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths let the build be served from any folder.
  base: './',
  build: { chunkSizeWarningLimit: 900 },
});
