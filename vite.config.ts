import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // In development the page is served by Vite (port 5173) and the API by
    // Express (port 3000). Forwarding /api makes them look like one origin,
    // exactly as in production where Express serves both.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
