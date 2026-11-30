import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Both servers proxy /api to Express, so the browser only ever talks to one origin.
const proxy = { '/api': 'http://localhost:5000' }

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy,
  },
  // `npm run share`: production build served for a Cloudflare quick tunnel (see README).
  preview: {
    port: 4173,
    proxy,
    allowedHosts: ['.trycloudflare.com'],
  },
})
