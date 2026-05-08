import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'https://c64zyg22uf.execute-api.ap-south-1.amazonaws.com',
        changeOrigin: true,
      },
    },
  },
});
