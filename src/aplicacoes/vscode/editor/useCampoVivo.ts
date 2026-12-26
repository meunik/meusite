import { onMounted, watch, type Ref, type ShallowRef } from 'vue'
import { acompanhar, fundir } from '@/utilitarios/fundir'

/**
 * Liga um campo a um texto que também muda por fora, enquanto alguém escreve nele. É o que o `v-model` não faz: aqui o
 * cursor e a seleção ficam na mesma letra, e a letra acentuada que ainda está sendo montada pelo teclado não se perde.
 */
export function useCampoVivo(campo: Readonly<ShallowRef<HTMLTextAreaElement | null>>, texto: Ref<string>) {
  let naTela = ''
  let compondo = false

  /** Recebe o texto porque o de um `defineModel` só muda depois que o pai responde. */
  function mostrar(novo: string): void {
    const { value: elemento } = campo
    if (!elemento || compondo || naTela === novo) return
    const { selectionStart, selectionEnd, selectionDirection } = elemento
    const [inicio, fim] = [selectionStart, selectionEnd].map((posicao) => acompanhar(posicao, naTela, novo))
    elemento.value = naTela = novo
    // Fora do campo, mexer na seleção roubaria o foco em alguns navegadores.
    if (document.activeElement === elemento) elemento.setSelectionRange(inicio, fim, selectionDirection)
  }

  function aoEscrever(): void {
    const escrito = campo.value!.value
    const junto = fundir(naTela, escrito, texto.value)
    naTela = escrito
    texto.value = junto
    mostrar(junto)
  }

  onMounted(() => mostrar(texto.value))
  watch(texto, mostrar, { flush: 'post' })

  return {
    aoEscrever,
    aoCompor: () => { compondo = true },
    aoTerminar: () => {
      compondo = false
      aoEscrever()
    }
  }
}
