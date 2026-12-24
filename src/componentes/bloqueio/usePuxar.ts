import { readonly, ref } from 'vue'
import type { Ref } from 'vue'
import { usePonteiro } from '@/composables/usePonteiro'

/** Puxada que destrava; menos que isto, a tela volta ao lugar. */
const BASTANTE = 90

/** A tela acompanha o dedo para cima e, solta depois de um bom pedaço, chama `aoSoltar`. */
export function usePuxar(aoSoltar: () => void): { puxada: Readonly<Ref<number>>; iniciar: (evento: PointerEvent) => void } {
  const puxada = ref(0)
  const { iniciar } = usePonteiro({
    aoMover({ dy }) { puxada.value = Math.max(0, -dy) },
    aoTerminar(cancelado) {
      const bastou = !cancelado && puxada.value >= BASTANTE
      puxada.value = 0
      if (bastou) aoSoltar()
    }
  })
  return { puxada: readonly(puxada), iniciar }
}
