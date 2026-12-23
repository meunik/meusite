import { nextTick, onScopeDispose, ref, shallowRef } from 'vue'
import type { CSSProperties } from 'vue'
import { useAmbiente } from '@/composables/useAmbiente'
import type { Ponto } from './calculos'
import { retanguloDe, retanguloParado } from './rolagem'

/** Desenha a troca de lugar só com `transform`: durante o arraste, e na acomodação depois dele. */
export function useDeslocamentos(elementos: () => Map<string, HTMLElement>) {
  const { movimento, duracao } = useAmbiente()
  /** Item que fica por cima dos outros: o arrastado, e o mesmo enquanto se acomoda. */
  const emCima = ref<string | null>(null)
  const seguindo = ref(false)
  const comTransicao = ref(false)
  const deslocamentos = shallowRef(new Map<string, Ponto>())
  let vez = 0
  let relogio: ReturnType<typeof setTimeout> | undefined

  function interromper(): number {
    clearTimeout(relogio)
    return ++vez
  }

  /** Começo do arraste: `chave` passa a seguir o ponteiro, e os outros se afastam com transição. */
  function erguer(chave: string) {
    interromper()
    emCima.value = chave
    seguindo.value = true
    comTransicao.value = movimento.value === 'normal'
  }

  function acalmar() {
    emCima.value = null
    comTransicao.value = false
    deslocamentos.value = new Map()
  }

  /**
   * Chama `aplicar`, que muda a ordem, e leva cada item de onde era visto até o lugar em que ficou.
   * Se quem usa a lista recusar a ordem nova, todos voltam ao lugar de antes.
   */
  async function assentar(chave: string, aplicar: () => void, aoTrocar: () => void) {
    const minhaVez = interromper()
    const antes = new Map([...elementos()].map(([outra, el]) => [outra, retanguloDe(el)]))
    aplicar()
    emCima.value = chave
    seguindo.value = false
    comTransicao.value = false
    await nextTick()
    if (minhaVez !== vez) return
    aoTrocar()
    if (movimento.value !== 'normal') return acalmar()

    const agora = elementos()
    deslocamentos.value = new Map([...agora].map(([outra, el]) => {
      const lugar = retanguloParado(el)
      const de = antes.get(outra) ?? lugar
      return [outra, { x: de.x - lugar.x, y: de.y - lugar.y }]
    }))
    await nextTick()
    if (minhaVez !== vez) return
    // Obriga o navegador a registrar o ponto de partida; sem isto não haveria transição.
    agora.get(chave)?.getBoundingClientRect()
    comTransicao.value = true
    deslocamentos.value = new Map()
    relogio = setTimeout(acalmar, duracao('--duracao-media'))
  }

  function estilo(chave: string): CSSProperties {
    if (emCima.value === null) return {}
    const ponto = deslocamentos.value.get(chave)
    const noPonteiro = seguindo.value && chave === emCima.value
    return {
      transform: ponto && (ponto.x || ponto.y) ? `translate3d(${ponto.x}px, ${ponto.y}px, 0)` : 'none',
      transition: comTransicao.value && !noPonteiro ? 'transform var(--duracao-media) var(--ease-suave)' : 'none',
      ...(chave === emCima.value && { position: 'relative', zIndex: 1 })
    }
  }

  onScopeDispose(interromper)
  return { deslocamentos, erguer, assentar, estilo }
}
