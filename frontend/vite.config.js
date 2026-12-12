import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const { VITE_DEV_PROXY_TARGET } = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: './',
    plugins: [react(), tailwindcss()],
    server: {
      port: 3000,
      strictPort: true,
      proxy: VITE_DEV_PROXY_TARGET ? { '/api': { target: VITE_DEV_PROXY_TARGET, changeOrigin: true } } : undefined,
    },
  };
});
