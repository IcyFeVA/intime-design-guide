import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // The deploy workflow sets BASE_PATH (/<repo>/ for the main site, /<repo>/preview/ for the preview). Locally it's /.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  // Keep function names in the build, so X-ray mode can name the app components a demo is made of (ShiftChip, WorkforceGrid)
  build: { rolldownOptions: { output: { keepNames: true } } },
})
