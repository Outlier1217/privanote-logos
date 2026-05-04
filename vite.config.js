import { defineConfig } from 'vite'

export default defineConfig({
  optimizeDeps: {
    include: ['@waku/sdk'],
  },
  build: {
    target: 'esnext',
  },
  define: {
    global: 'globalThis',
  },
})