import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { sitePages } from './build/pages.ts'

export default defineConfig({
  // A relative base lets the built site work in a subfolder, as GitHub Pages uses.
  base: './',
  plugins: [react(), sitePages()],
  build: { chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.{ts,tsx}'], setupFiles: 'tests/setup.ts' }
})
