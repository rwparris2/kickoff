/// <reference types="vitest" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    // SPA fallback: serve index.html for all routes
    historyApiFallback: true,
  },
  test: {
    environment: 'happy-dom',
  },
})
