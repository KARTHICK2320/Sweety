import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.rtl.test.jsx', 'tests/apiAuth.test.js'],
    setupFiles: ['./tests/setup.js'],
    clearMocks: true,
  },
});
