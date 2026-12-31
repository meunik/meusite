import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'

/**
 * Só nos testes do chat: troca os JSON de `src/dados/json/` pela foto em `testes/cerebro/fatos/`.
 * Eles conferem frases com fatos escritos ("até 2019"); sem a foto, mudar o currículo os quebraria.
 */
export function pluginFatosFixos(): Plugin {
  return {
    name: 'fatos-fixos',
    enforce: 'pre',
    resolveId(origem) {
      const nome = /^\.\/json\/(curriculo|setup|aplicacoes|trabalhos|pessoal)\.json$/.exec(origem)?.[1]
      return nome ? fileURLToPath(new URL(`../testes/cerebro/fatos/${nome}.json`, import.meta.url)) : null
    }
  }
}
