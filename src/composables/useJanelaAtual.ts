import { computed, inject } from 'vue'
import type { ComputedRef, InjectionKey } from 'vue'
import type { NoAlto, PaginaInterna } from '@/stores/janelas'

export interface JanelaAtual {
  id: string
  definirTitulo(titulo: string): void
  /** Diz qual aplicação está à mostra aqui dentro (`dentroDe`, no registro), para "fecha o setup" saber qual janela é. */
  definirParte(app: string | undefined): void
  /** A página de dentro à mostra, ou nada quando a aplicação está na primeira. Só as peles de celular usam. */
  definirInterna(pagina: PaginaInterna | undefined): void
  /** O que vai no alto do aplicativo, ao lado do nome. Só as peles de celular usam. */
  definirNoAlto(conteudo: NoAlto): void
  /** Para o conteúdo que chega depois da janela: se o foco ficou esperando nela, ele entra. */
  aoMontarConteudo(): void
  fechar(): void
  ativa: ComputedRef<boolean>
}

/** `Janela.vue` fornece; a aplicação lê com `useJanelaAtual()`. */
export const CHAVE_DA_JANELA: InjectionKey<JanelaAtual> = Symbol('janela')

/** Fora de uma janela (vitrine) devolve funções vazias e `ativa` verdadeira. */
export function useJanelaAtual(): JanelaAtual {
  return inject(CHAVE_DA_JANELA, () => ({
    id: '',
    definirTitulo: () => {},
    definirParte: () => {},
    definirInterna: () => {},
    definirNoAlto: () => {},
    aoMontarConteudo: () => {},
    fechar: () => {},
    ativa: computed(() => true)
  }), true)
}
