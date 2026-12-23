import { computed, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue'
import type { ComputedRef, CSSProperties, Ref } from 'vue'

/** Quase a largura de um item: mesmo com o corte caindo entre dois ícones, um deles aparece esmaecido. */
const FAIXA = 40

/**
 * Faixa que rola sem barra de rolagem: a ponta onde ainda há itens esmaece, em vez de cortar o ícone seco.
 * Sem o que rolar não há máscara nenhuma, e o que sai da faixa (indicador da dock) continua inteiro.
 */
export function useEsmaecer(
  lista: Readonly<Ref<{ $el: HTMLElement } | null>>,
  emPe: () => boolean
): { mascara: ComputedRef<CSSProperties>; medir: () => void } {
  const antes = ref(false)
  const depois = ref(false)
  let observador: ResizeObserver | undefined

  function medir() {
    const faixa = lista.value?.$el
    if (!faixa) return
    const passou = emPe() ? faixa.scrollTop : faixa.scrollLeft
    const sobra = emPe() ? faixa.scrollHeight - faixa.clientHeight : faixa.scrollWidth - faixa.clientWidth
    antes.value = passou > 1
    depois.value = sobra - passou > 1
  }

  onMounted(() => {
    observador = new ResizeObserver(medir)
    if (lista.value) observador.observe(lista.value.$el)
  })
  onUpdated(medir)
  onBeforeUnmount(() => observador?.disconnect())

  const mascara = computed(() => {
    if (!antes.value && !depois.value) return {}
    const pontas = `transparent, black ${antes.value ? FAIXA : 0}px, black calc(100% - ${depois.value ? FAIXA : 0}px), transparent`
    return { maskImage: `linear-gradient(${emPe() ? 'to bottom' : 'to right'}, ${pontas})` }
  })
  return { mascara, medir }
}
