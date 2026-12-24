import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/** Junta o servidor em um arquivo só, que roda no Node sem `node_modules`. */
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  build: { ssr: 'index.ts', outDir: '../dist-servidor', emptyOutDir: true, target: 'node22' }
})
