import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { pluginIcones } from './ferramentas/plugin-icones'

/** As de `src/componentes/conteudo/motorDeRealce.ts`. Faltar uma aqui não quebra nada. */
const LINGUAGENS = ['bash', 'css', 'javascript', 'json', 'markdown', 'php', 'python', 'sql', 'typescript', 'xml', 'yaml']

export default defineConfig({
  plugins: [vue(), tailwindcss(), pluginIcones()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5180, strictPort: true, watch: { ignored: ['**/esboco/**', '**/.ai/**'] } },
  // Sem isto o Vite varre também o esboco/index.html.
  // O highlight.js entra tarde, por import(): sem o include, o Vite pode descobri-lo no meio do uso e recarregar a página.
  optimizeDeps: {
    entries: ['index.html'],
    include: ['highlight.js/lib/core', ...LINGUAGENS.map((nome) => `highlight.js/lib/languages/${nome}`)]
  },
  // Sem o include o vitest pega esboco/testes/*.test.mjs.
  test: { include: ['testes/**/*.test.ts'], environment: 'node' }
})
