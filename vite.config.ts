import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  plugins: [react(), basicSsl()],
  server: {
    port: 3000,
    https: true,
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: { taskpane: 'index.html' },
    },
  },
});
