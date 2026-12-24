import type { Ref } from 'vue'
import { useMenu } from '@/componentes/sistema/useMenu'
import { usePuxada } from './usePuxada'
import { LANCE } from './useGestosDoInicio'

/** Parte que ainda precisa estar à mostra, ao soltar, para a lista não fechar. */
const FICA = 0.75

/** Puxar a lista para baixo, de qualquer lugar dela, a leva embora. Rolada, primeiro ela volta ao topo. */
export function useFecharPuxando(rolagem: Readonly<Ref<HTMLElement | null>>) {
  const { puxada, puxarMenu, fecharMenu } = useMenu()
  const noTopo = () => (rolagem.value?.scrollTop ?? 0) <= 0
  let altura = 0

  const iniciar = usePuxada({
    aceitar: (lado) => lado === 'baixo' && noTopo(),
    aoMover: (_, dy) => puxarMenu(1 - dy / innerHeight),
    aoSoltar({ vy }, cancelado) {
      if (!cancelado && (vy > LANCE || (vy > -LANCE && (puxada.value ?? 1) < FICA))) fecharMenu(false)
      puxarMenu(null)
    }
  })

  return {
    aoApertar(evento: PointerEvent) {
      altura = evento.clientY
      iniciar(evento)
    },
    /** Sem isto o navegador toma o gesto para rolar uma lista que já está no topo. */
    aoTocar(evento: TouchEvent) {
      const descendo = evento.touches[0].clientY > altura
      if (evento.cancelable && (puxada.value !== null || (descendo && noTopo()))) evento.preventDefault()
    }
  }
}
