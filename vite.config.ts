import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: { main: resolve('index.html'), admin: resolve('admin/index.html') },
    },
  },
  server: { hmr: process.env.DISABLE_HMR !== 'true' },
});

