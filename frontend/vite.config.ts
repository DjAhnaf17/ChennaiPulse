import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    proxy: {},
    host: '127.0.0.1',
    port: 4173,
  },
  build: {
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      onwarn(warning, forward) {
        // This Vite SPA has no server component boundary.
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('use client')) return
        forward(warning)
      },
    },
  },
})
