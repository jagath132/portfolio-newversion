import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    'import.meta.env.VITE_PUBLIC_SITE_URL': JSON.stringify(
      new URL(process.env.PUBLIC_SITE_URL || 'https://jagathrdev.vercel.app').origin,
    ),
  },
  build: { outDir: 'dist-admin', rollupOptions: { input: resolve('admin/index.html') } },
});

