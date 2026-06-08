import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  server: {
    host: true,   // expose on LAN so phones/tablets can connect
    port: 5173,
    allowedHosts: true,  // allow cloudflare tunnel and other hosts
  },
  build: {
    // The pseudocode interpreter uses eval() to evaluate user-written expressions.
    // This is intentional and sandboxed — users write the expressions themselves.
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.code === 'EVAL') return;
        warn(warning);
      },
    },
  },
})
