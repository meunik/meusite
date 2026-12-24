import { onBeforeUnmount, onMounted, readonly, ref } from 'vue'
import type { Ref } from 'vue'

/** Rolagem a partir da qual o título encolhe. */
const COMECO = 8

/**
 * O título grande encolhe quando o conteúdo do aplicativo rola. Encolher dá altura ao conteúdo: se a rolagem for
 * menor que essa altura, ela acabaria e o título voltaria, sem parar. Por isso a pouca rolagem não conta.
 */
export function useTituloRecolhido(cabecalho: Readonly<Ref<HTMLElement | null>>, alturaDoTitulo: number): {
  recolhido: Readonly<Ref<boolean>>
  mostrar: () => void
} {
  const recolhido = ref(false)
  let moldura: HTMLElement | null = null

  function aoRolar({ target }: Event) {
    // Lista lateral, caixa de código: só vale quem rola de ponta a ponta.
    if (!(target instanceof HTMLElement) || !moldura || target.clientWidth < moldura.clientWidth * 0.8) return
    const sobra = target.scrollHeight - target.clientHeight
    if (recolhido.value) recolhido.value = target.scrollTop > COMECO
    else recolhido.value = target.scrollTop > COMECO && sobra > alturaDoTitulo * 2
  }

  onMounted(() => {
    moldura = cabecalho.value?.parentElement ?? null
    moldura?.addEventListener('scroll', aoRolar, { capture: true, passive: true })
  })
  onBeforeUnmount(() => moldura?.removeEventListener('scroll', aoRolar, { capture: true }))
  return { recolhido: readonly(recolhido), mostrar: () => { recolhido.value = false } }
}
