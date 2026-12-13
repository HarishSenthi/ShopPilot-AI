import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const standaloneDemo = mode === 'shoppilot-demo';
  const { VITE_DEV_PROXY_TARGET } = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: standaloneDemo ? '/demo/' : './',
    ...(standaloneDemo ? {
      publicDir: false,
      build: { outDir: 'public/demo', emptyOutDir: true },
    } : {}),
    plugins: [react(), tailwindcss()],
    server: {
      port: 3000,
      strictPort: true,
      proxy: VITE_DEV_PROXY_TARGET ? { '/api': { target: VITE_DEV_PROXY_TARGET, changeOrigin: true } } : undefined,
    },
  };
});
