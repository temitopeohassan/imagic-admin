import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      port: 5174,
      // In development, /api is forwarded to the backend so the session cookie
      // is same-origin. Leave VITE_API_URL empty locally to use this.
      proxy: {
        '/api': env.DEV_API_PROXY || 'http://localhost:5000',
      },
    },
  };
});
