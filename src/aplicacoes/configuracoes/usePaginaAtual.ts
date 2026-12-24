import { nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import type { Ref } from 'vue'
import { useJanelaAtual } from '@/composables/useJanelaAtual'
import type { ArgsApp } from '@/tipos/sistema'
import { acharPagina, paginas } from './paginas'

/**
 * A página à mostra. Em janela estreita só cabe uma coluna: ou a lista (`naLista`) ou a página.
 * Abrir sem dizer a página mantém a que já estava.
 */
export function usePaginaAtual(args: () => ArgsApp, raiz: Readonly<Ref<HTMLElement | null>>) {
  const janela = useJanelaAtual()
  const pedida = acharPagina(args().aba)
  const pagina = shallowRef(pedida ?? paginas[0])
  const naLista = ref(!pedida)

  const focar = (seletor: string) => raiz.value?.querySelector<HTMLElement>(seletor)?.focus({ preventScroll: true })

  /** Quem foi clicado pode ter sumido com a coluna dele: o foco segue para a que apareceu. */
  async function trocarDeColuna(paraLista: boolean, destino: string) {
    const antes = document.activeElement
    naLista.value = paraLista
    await nextTick()
    if (antes instanceof HTMLElement && !antes.getClientRects().length) focar(destino)
  }

  function irPara(id: string) {
    pagina.value = acharPagina(id) ?? pagina.value
    void trocarDeColuna(false, '[data-titulo-da-pagina]')
  }

  function voltar() {
    void trocarDeColuna(true, '[aria-current="page"]')
  }

  async function atender() {
    const nova = acharPagina(args().aba)
    if (!nova) return
    pagina.value = nova
    naLista.value = false
    await nextTick()
    focar('[data-pagina] [data-foco-inicial]')
  }

  watch(pagina, ({ id, parte }) => janela.definirParte(parte ? id : undefined), { immediate: true })
  onMounted(atender)
  watch(args, atender)

  return { pagina, naLista, irPara, voltar, aoMontarPagina: janela.aoMontarConteudo }
}
