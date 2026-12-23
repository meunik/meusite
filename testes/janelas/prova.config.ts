import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { pluginIcones } from '../../ferramentas/plugin-icones'

const caminho = (relativo: string) => fileURLToPath(new URL(relativo, import.meta.url))

/** O mesmo projeto, com o registro de aplicações trocado pelo de prova. Sem HMR: a árvore muda durante os testes. */
export default defineConfig({
  root: caminho('../..'),
  cacheDir: path.join(os.tmpdir(), 'desktop-prova-janelas'),
  plugins: [vue(), tailwindcss(), pluginIcones()],
  resolve: {
    alias: [
      { find: '@/sistema/registro', replacement: caminho('./registroDeProva.ts') },
      { find: '@', replacement: caminho('../../src') }
    ]
  },
  server: { host: '127.0.0.1', port: 5183, strictPort: true, hmr: false },
  optimizeDeps: { entries: ['testes/janelas/prova.html'] }
})
