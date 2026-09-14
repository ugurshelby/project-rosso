import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    testTimeout: 15000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@rosso/shared-types': path.resolve(__dirname, './src/types/database.ts'),
      '@rosso/shared-admin-auth': path.resolve(__dirname, './src/lib/auth/index.ts'),
      '@rosso/shared-admin-auth/session': path.resolve(__dirname, './src/lib/auth/session.ts'),
      '@rosso/shared-admin-auth/pin': path.resolve(__dirname, './src/lib/auth/pin.ts'),
      'server-only': path.resolve(__dirname, './src/test/empty-module.ts'),
      'client-only': path.resolve(__dirname, './src/test/empty-module.ts'),
    },
  },
})
