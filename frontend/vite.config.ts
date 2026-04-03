import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5174,
    proxy: {
      '/api': 'http://localhost:3789',
      '/ws': { target: 'ws://localhost:3789', ws: true },
    },
  },
  build: {
    outDir: '../frontend/dist',
    emptyOutDir: true,
  },
})
