import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { devvit } from '@devvit/start/vite';

export default defineConfig({
  plugins: [
    react(),
    devvit({
      client: {
        build: {
          // Phaser is intentionally a large lazy-loaded chunk.
          chunkSizeWarningLimit: 2000,
        },
      },
    }),
  ],
});
