import { computed, ref } from 'vue'
import type { ComputedRef } from 'vue'
import { usePuxada } from '@/componentes/celular/usePuxada'
import { LANCE } from '@/componentes/celular/useGestosDoInicio'
import { useBloqueioStore } from '@/stores/bloqueio'

/** Parte da tela que basta subir para entrar. */
const BASTANTE = 0.2

/**
 * A tela de bloqueio anda com o dedo: para cima sai; e, vinda da tela inicial, desce de cima (ver `puxar`, na store).
 * `deslocamento` é nulo quando ninguém a segura.
 */
export function useArrastarParaSair(): { deslocamento: ComputedRef<number | null>; iniciar: (evento: PointerEvent) => void } {
  const bloqueio = useBloqueioStore()
  const subida = ref<number | null>(null)

  const iniciar = usePuxada({
    aceitar: (lado) => lado === 'cima' && bloqueio.estado === 'bloqueada',
    aoMover: (_, dy) => { subida.value = Math.min(0, dy) },
    aoSoltar({ vy }, cancelado) {
      const andou = -(subida.value ?? 0) / innerHeight
      subida.value = null
      if (!cancelado && (vy < -LANCE || (vy < LANCE && andou > BASTANTE))) bloqueio.destravar()
    }
  })

  return {
    deslocamento: computed(() => (bloqueio.descida === null ? subida.value : Math.min(0, bloqueio.descida - innerHeight))),
    iniciar
  }
}
