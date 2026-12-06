import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Send /api requests to the Express server, in development and in `npm run preview`.
  server: { proxy: { '/api': 'http://localhost:3000' } },
  preview: { proxy: { '/api': 'http://localhost:3000' } },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});