import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  server: { port: 3000, proxy: { '/api': 'http://localhost:4000' } },
  resolve: {
    alias: {
      '@dotrack/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
    },
  },
});
