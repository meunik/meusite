import { computed, inject } from 'vue'
import type { ComputedRef, InjectionKey } from 'vue'

export interface JanelaAtual {
  id: string
  definirTitulo(titulo: string): void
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
    fechar: () => {},
    ativa: computed(() => true)
  }), true)
}
