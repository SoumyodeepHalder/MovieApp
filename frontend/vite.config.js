import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// changeOrigin stays false: Django compares the Origin and Host headers to block CSRF.
const proxy = { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false } }

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
})
