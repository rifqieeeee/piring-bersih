import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    // Three.js sendiri sudah ±500 kB sebelum di-gzip.
    chunkSizeWarningLimit: 800,
  },
});
