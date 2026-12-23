import { onMounted, watch } from 'vue'
import type { Ref } from 'vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { useJanelasStore } from '@/stores/janelas'
import type { Janela } from '@/tipos/sistema'

export function focarElemento(alvo: Element | null | undefined): boolean {
  if (!(alvo instanceof HTMLElement) || !alvo.isConnected) return false
  alvo.focus({ preventScroll: true })
  return document.activeElement === alvo
}

/**
 * Para onde o foco volta. A escolha pode ter mudado com a janela fora de foco (pelo chat, por exemplo): num grupo
 * de rádio ele vai para a opção marcada. Na antiga, o contorno a faria parecer a escolhida.
 */
export function alvoDaVolta(ultimo: Element | null): Element | null {
  if (ultimo?.getAttribute('role') !== 'radio') return ultimo
  return ultimo.closest('[role="radiogroup"]')?.querySelector('[aria-checked="true"]') ?? ultimo
}

/** O foco estava na janela que saiu, no item dela na barra ou em lugar nenhum? Senão, fica onde está. */
export function focoFicouSolto(app: string): boolean {
  const focado = document.activeElement
  if (!focado || focado === document.body) return true
  return Boolean(focado.closest(`[data-janela][inert], [data-barra-app="${app}"]`))
}

/** Leva o foco do teclado para dentro da janela quando a store pede, e lembra onde ele estava. */
export function useFocoDaJanela(janela: () => Janela, elemento: Readonly<Ref<HTMLElement | null>>) {
  const store = useJanelasStore()
  const { ehCelular } = useAmbiente()
  let ultimo: Element | null = null

  /** No celular o campo inicial não recebe foco sozinho: abriria o teclado. */
  function focarCampoInicial(): boolean {
    return !ehCelular.value && focarElemento(elemento.value?.querySelector('[data-foco-inicial]'))
  }

  function focarDentro(): void {
    if (elemento.value?.contains(document.activeElement)) return
    void (focarElemento(alvoDaVolta(ultimo)) || focarCampoInicial() || focarElemento(elemento.value))
  }

  function atender(): void {
    const pedido = store.pedidoDeFoco
    if (pedido?.para !== janela().id) return
    if (pedido.saindo === null || focoFicouSolto(pedido.saindo)) focarDentro()
  }

  /** A aplicação chega depois da moldura: se o foco ficou esperando na moldura, passa para o campo inicial. */
  function aoMontarAplicacao(): void {
    if (document.activeElement === elemento.value) focarCampoInicial()
  }

  function aoReceberFoco(evento: FocusEvent): void {
    const alvo = evento.target as Element
    if (alvo !== elemento.value && !alvo.closest('[data-cabecalho]')) ultimo = alvo
    store.trazer(janela().id)
  }

  onMounted(atender)
  watch(() => store.pedidoDeFoco, atender, { flush: 'post' })

  return { focarDentro, aoMontarAplicacao, aoReceberFoco }
}
