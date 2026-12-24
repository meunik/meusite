import { useMenu } from '@/componentes/sistema/useMenu'
import { useBloqueioStore } from '@/stores/bloqueio'
import type { DefinicaoDeCelular } from '@/tipos/sistema'
import type { Velocidade } from '@/componentes/gestos/velocidade'
import { usePuxada } from './usePuxada'
import type { Lado } from './usePuxada'

/** Mais rápido que isto (px/ms) é um lance: vale mesmo curto. */
export const LANCE = 0.4
/** Parte do caminho que basta para não voltar atrás. */
const BASTANTE = 0.25

type Modo = 'gaveta' | 'busca' | 'bloqueio' | 'telas'

/** O que cada lado faz na tela inicial. Nulo: o gesto não é com ela. */
export function modoDoGesto(lado: Lado, { lista, puxarParaBaixo }: DefinicaoDeCelular, naMetadeDeCima: boolean, comMouse: boolean): Modo | null {
  if (lado === 'cima') return lista === 'gaveta' ? 'gaveta' : null
  if (lado === 'baixo') return puxarParaBaixo === 'bloqueio' || naMetadeDeCima ? 'bloqueio' : 'busca'
  return comMouse ? 'telas' : null
}

/** Puxar a tela inicial: para cima os aplicativos, para baixo o bloqueio, sempre com o dedo. */
export function useGestosDoInicio(forma: () => DefinicaoDeCelular, telas: { puxar(dx: number): void; soltar(velocidade: Velocidade): void }) {
  const { abrirMenu, puxarMenu, puxada } = useMenu()
  const bloqueio = useBloqueioStore()
  let modo: Modo | null = null

  function soltarLista(lance: number, cancelado: boolean, paraBuscar: boolean) {
    const abre = !cancelado && (lance > LANCE || (lance > -LANCE && (puxada.value ?? 0) > BASTANTE))
    if (abre) abrirMenu(null, paraBuscar)
    puxarMenu(null)
  }

  return usePuxada({
    aceitar(lado, inicio) {
      if ((inicio.target as Element).closest('[data-rola]') && (lado === 'cima' || lado === 'baixo')) return false
      modo = modoDoGesto(lado, forma(), inicio.clientY < innerHeight / 2, inicio.pointerType === 'mouse')
      return modo !== null
    },
    aoMover(dx, dy) {
      if (modo === 'telas') telas.puxar(dx)
      else if (modo === 'bloqueio') bloqueio.puxar(dy)
      else puxarMenu(modo === 'gaveta' ? -dy / (innerHeight * 0.6) : dy / (innerHeight * 0.3))
    },
    aoSoltar(velocidade, cancelado) {
      const { vy } = velocidade
      if (modo === 'telas') telas.soltar(velocidade)
      else if (modo === 'gaveta') soltarLista(-vy, cancelado, false)
      else if (modo === 'busca') soltarLista(vy, cancelado, true)
      else bloqueio.soltarPuxada(!cancelado && (vy > LANCE || (vy > -LANCE && (bloqueio.descida ?? 0) > innerHeight * BASTANTE)))
    }
  })
}
