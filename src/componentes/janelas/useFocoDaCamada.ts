import { onBeforeUnmount, onMounted, watch } from 'vue'
import type { Ref } from 'vue'
import { useJanelasStore } from '@/stores/janelas'
import { focarElemento, focoFicouSolto } from './useFocoDaJanela'

const INTERVALO = 250

/** O que não é de uma janela só: foco quando nenhuma sobra, e clique dentro de iframe. */
export function useFocoDaCamada(camada: Readonly<Ref<HTMLElement | null>>) {
  const store = useJanelasStore()

  watch(() => store.pedidoDeFoco, (pedido) => {
    if (!pedido || pedido.para !== null || !pedido.saindo || !focoFicouSolto(pedido.saindo)) return
    void (focarElemento(document.querySelector('[data-abre-menu]'))
      || focarElemento(document.querySelector(`[data-barra-app="${pedido.saindo}"]`))
      || focarElemento(camada.value))
  }, { flush: 'post' })

  /**
   * Clique dentro de iframe não chega à página: o sinal é a `window` perder o foco para ele. Ir de um
   * iframe direto para outro não gera novo `blur`, por isso a conferência enquanto o foco estiver num deles.
   */
  let vigia: ReturnType<typeof setInterval> | undefined
  let visto: Element | null = null

  function parar() {
    clearInterval(vigia)
    vigia = undefined
    visto = null
  }

  function conferir() {
    const focado = document.activeElement
    if (focado?.tagName !== 'IFRAME') return parar()
    if (focado === visto) return
    visto = focado
    const id = focado.closest<HTMLElement>('[data-janela]')?.dataset.janela
    if (id) store.trazer(id)
  }

  // O `activeElement` só muda depois do `blur`.
  const aoPerderFoco = () => setTimeout(() => {
    parar()
    vigia = setInterval(conferir, INTERVALO)
    conferir()
  })

  onMounted(() => {
    window.addEventListener('blur', aoPerderFoco)
    window.addEventListener('focus', parar)
  })
  onBeforeUnmount(() => {
    parar()
    window.removeEventListener('blur', aoPerderFoco)
    window.removeEventListener('focus', parar)
  })
}
