import { useAbertosStore } from '@/stores/abertos'
import { useJanelasStore } from '@/stores/janelas'
import type { Velocidade } from '@/componentes/gestos/velocidade'
import { usePuxada } from './usePuxada'
import { parteDoGesto } from './cartoes'
import type { Tela } from './cartoes'

export type Destino = 'inicio' | 'cartoes' | 'anterior' | 'seguinte' | 'fica'

/** Lance para cima ou de lado, em px/ms. */
const LANCE = 0.5
/** Menos que isto de subida (parte do caminho até virar cartão) ainda é um arraste de lado. */
const RASO = 0.2
const TROCA = 0.35

/** Para onde vai quem soltou a barrinha: lance para cima é início; parar no meio do caminho mostra os cartões. */
export function destinoDoGesto(dx: number, dy: number, { vx, vy }: Velocidade, tela: Tela): Destino {
  const parte = parteDoGesto(dy, tela)
  if (parte < RASO && Math.abs(dx) > Math.abs(dy)) {
    if (Math.abs(dx) < tela.largura * TROCA && Math.abs(vx) < LANCE) return 'fica'
    return dx > 0 ? 'anterior' : 'seguinte'
  }
  if (vy < -LANCE) return 'inicio'
  return vy > LANCE || parte < RASO ? 'fica' : 'cartoes'
}

/** A barrinha do pé da tela: para cima, início ou cartões; de lado, o aplicativo anterior. */
export function useGestoDaBarrinha() {
  const abertos = useAbertosStore()
  const janelas = useJanelasStore()
  let [dx, dy] = [0, 0]

  function soltar(velocidade: Velocidade, cancelado: boolean) {
    const { ativa, area } = janelas
    const vizinha = (passo: number) => abertos.fila[abertos.cena.posicao + passo] ?? ativa?.id ?? null
    const destino = cancelado ? 'fica' : destinoDoGesto(dx, dy, velocidade, area)
    if (destino === 'cartoes') return abertos.abrir()
    if (destino === 'inicio') {
      if (!ativa) abertos.irParaPrimeiraTela()
      return abertos.sair(null)
    }
    if (!ativa || destino === 'fica') return abertos.sair(ativa?.id ?? null)
    abertos.sair(vizinha(destino === 'anterior' ? 1 : -1))
  }

  return usePuxada({
    aceitar(lado) {
      if (abertos.aberta || lado === 'baixo' || (!janelas.ativa && lado !== 'cima')) return false
      abertos.comecar()
      return true
    },
    aoMover(x, y) {
      ;[dx, dy] = [x, Math.min(0, y)]
      abertos.mover({ dx: abertos.cena.daCasa ? 0 : dx, dy, parte: parteDoGesto(dy, janelas.area) })
    },
    aoSoltar: soltar
  })
}
