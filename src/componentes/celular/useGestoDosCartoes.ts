import { usePuxada } from './usePuxada'
import { passoDaFila } from './cartoes'
import { useAbertosStore } from '@/stores/abertos'
import { useJanelasStore } from '@/stores/janelas'
import type { DefinicaoDeCelular } from '@/tipos/sistema'
import { LANCE } from './useGestosDoInicio'

/** Quanto um lance (px/ms) ainda anda depois de solto, em milissegundos. */
const EMBALO = 260
/** Parte da tela que o cartão sobe para fechar. */
const SOBE = 0.18
/** Puxar além do primeiro ou do último cartão resiste. */
const RESISTENCIA = 0.3

/** Com os cartões à mostra: de lado, a fila anda; para cima, o cartão embaixo do dedo fecha. */
export function useGestoDosCartoes(forma: () => DefinicaoDeCelular['abertos']) {
  const abertos = useAbertosStore()
  const janelas = useJanelasStore()
  let partida = 0
  let cartao: string | null = null

  const limitar = (posicao: number) => Math.min(abertos.fila.length - 1, Math.max(0, posicao))

  return usePuxada({
    aceitar(lado, inicio) {
      cartao = null
      if (lado === 'cima') cartao = (inicio.target as Element).closest<HTMLElement>('[data-cartao-de]')?.dataset.cartaoDe ?? null
      partida = abertos.cena.posicao
      return cartao !== null || lado === 'esquerda' || lado === 'direita'
    },
    aoMover(dx, dy) {
      if (cartao) {
        abertos.erguido = { id: cartao, dy: Math.min(0, dy) }
        return
      }
      const posicao = partida + dx / passoDaFila(forma(), janelas.area)
      const dentro = limitar(posicao)
      abertos.naMao = true
      abertos.mover({ posicao: dentro + (posicao - dentro) * RESISTENCIA })
    },
    aoSoltar({ vx, vy }, cancelado) {
      const subiu = -(abertos.erguido?.dy ?? 0)
      abertos.naMao = false
      if (!cartao) return abertos.mover({ posicao: Math.round(limitar(abertos.cena.posicao + vx * EMBALO / passoDaFila(forma(), janelas.area))) })
      if (!cancelado && (vy < -LANCE || (vy < LANCE && subiu > janelas.area.altura * SOBE))) abertos.fechar(cartao)
      else abertos.erguido = null
    }
  })
}
