import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Adds the list of built files to the service worker, so the app itself opens offline. */
const offlineShell = (): Plugin => ({
  name: 'offline-shell',
  apply: 'build',
  generateBundle(_, bundle) {
    const files = ['/', '/favicon.svg', ...Object.keys(bundle).filter((f) => !f.endsWith('.html') && !f.endsWith('.woff')).map((f) => `/${f}`)]
    const source = readFileSync('scripts/sw.js', 'utf8').replace('__FILES__', JSON.stringify(files)).replace('__VERSION__', String(Date.now()))
    this.emitFile({ type: 'asset', fileName: 'sw.js', source })
  },
})

// The browser talks only to this address. Vite passes API calls on to EchoShala's server.
const proxy = { '/api': process.env.ECHOSHALA_SERVER ?? 'http://localhost:8787' }

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineShell()],
  // Shared rules are read from the Teacher Portal's folder beside this one.
  server: { port: 5174, strictPort: true, proxy, fs: { allow: ['..'] } },
  preview: { port: 4174, strictPort: true, proxy },
})
