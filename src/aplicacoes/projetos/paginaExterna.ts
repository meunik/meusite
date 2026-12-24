import { h } from 'vue'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

type Pagina = Pick<DefinicaoApp, 'id' | 'titulo' | 'icone' | 'imagem' | 'apelidos' | 'ordem' | 'naArea' | 'fixoNaBarra'> & { endereco: string }

/** Registro de um site que abre em janela própria: o mesmo componente, com o título e o endereço de cada um. */
export function paginaExterna({ endereco, ...pagina }: Pagina): DefinicaoApp {
  const app: DefinicaoApp = {
    ...pagina,
    largura: 1200,
    altura: 980,
    ampla: true,
    larguraMinima: 420,
    alturaMinima: 360,
    tituloPequeno: true,
    async componente() {
      const { default: AplicacaoExterna } = await import('./AplicacaoExterna.vue')
      // `__esModule`: é por ele que `defineAsyncComponent` sabe que o componente está em `default`.
      const modulo = { __esModule: true, default: () => h(AplicacaoExterna, { app, endereco }) }
      return modulo
    }
  }
  return app
}
