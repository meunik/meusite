import { onScopeDispose, ref } from 'vue'
import type { Ref } from 'vue'
import { useAmbiente } from '@/composables/useAmbiente'
import type { Velocidade } from '@/componentes/gestos/velocidade'

/** Depois da última rolagem, quanto o indicador ainda mostra as bolinhas. */
const SOSSEGO = 900
const LANCE = 0.3

/**
 * As telas lado a lado. Quem as move é a rolagem do próprio navegador, que acompanha o dedo sem passar pelo código.
 * O mouse não arrasta rolagem: para ele servem `puxar` e `soltar`.
 */
export function usePaginas(rolo: Readonly<Ref<HTMLElement | null>>, aoAndar: (posicao: number) => void) {
  const { movimento } = useAmbiente()
  const pagina = ref(0)
  const rolando = ref(false)
  let sossego: ReturnType<typeof setTimeout> | undefined
  let partida: number | null = null

  function aoRolar() {
    const el = rolo.value
    if (!el?.clientWidth) return
    const posicao = el.scrollLeft / el.clientWidth
    pagina.value = Math.round(posicao)
    rolando.value = true
    aoAndar(posicao)
    clearTimeout(sossego)
    sossego = setTimeout(() => {
      rolando.value = false
      if (partida === null) el.style.scrollSnapType = ''
    }, SOSSEGO)
  }

  function ir(indice: number) {
    const el = rolo.value
    el?.scrollTo({ left: indice * el.clientWidth, behavior: movimento.value === 'normal' ? 'smooth' : 'instant' })
  }

  function puxar(dx: number) {
    const el = rolo.value
    if (!el) return
    partida ??= el.scrollLeft
    el.style.scrollSnapType = 'none'
    el.scrollLeft = partida - dx
  }

  function soltar({ vx }: Velocidade) {
    const el = rolo.value
    if (!el || partida === null) return
    const onde = partida / el.clientWidth
    const andou = el.scrollLeft / el.clientWidth - onde
    partida = null
    ir(Math.round(onde) + (Math.abs(vx) > LANCE ? -Math.sign(vx) : Math.round(andou)))
  }

  onScopeDispose(() => clearTimeout(sossego))
  return { pagina, rolando, aoRolar, ir, puxar, soltar }
}
