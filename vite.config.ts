import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { pluginAbertura } from './ferramentas/plugin-abertura'
import { pluginFatosFixos } from './ferramentas/plugin-fatos-fixos'
import { pluginIcones } from './ferramentas/plugin-icones'
import { pluginServidor } from './servidor/noVite'

/** As de `src/componentes/conteudo/motorDeRealce.ts`. Faltar uma aqui não quebra nada. */
const LINGUAGENS = ['bash', 'css', 'javascript', 'json', 'markdown', 'php', 'python', 'sql', 'typescript', 'xml', 'yaml']

export default defineConfig({
  plugins: [vue(), tailwindcss(), pluginIcones(), pluginAbertura(), pluginServidor()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5180, strictPort: true, watch: { ignored: ['**/esboco/**', '**/.ai/**', '**/.dados/**'] } },
  // Sem isto o Vite varre também o esboco/index.html.
  // O highlight.js entra tarde, por import(): sem o include, o Vite pode descobri-lo no meio do uso e recarregar a página.
  optimizeDeps: {
    entries: ['index.html'],
    include: ['highlight.js/lib/core', ...LINGUAGENS.map((nome) => `highlight.js/lib/languages/${nome}`)]
  },
  // Sem o include o vitest pega esboco/testes/*.test.mjs.
  test: {
    environment: 'node',
    projects: [
      { extends: true, test: { name: 'site', include: ['testes/**/*.test.ts'], exclude: ['testes/cerebro/**'] } },
      { extends: true, plugins: [pluginFatosFixos()], test: { name: 'chat', include: ['testes/cerebro/**/*.test.ts'] } }
    ]
  }
})
