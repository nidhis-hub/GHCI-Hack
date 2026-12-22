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

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineShell()],
  server: { port: 5174, strictPort: true },
  preview: { port: 4174, strictPort: true },
})
