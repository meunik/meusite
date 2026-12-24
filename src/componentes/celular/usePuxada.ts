import { usePonteiro } from '@/composables/usePonteiro'
import type { Velocidade } from '@/componentes/gestos/velocidade'

export type Lado = 'cima' | 'baixo' | 'esquerda' | 'direita'

/** Menos que isto é toque tremido. */
const LIMIAR = 8

/** Para que lado o dedo vai. */
export function ladoDoGesto(dx: number, dy: number): Lado {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'direita' : 'esquerda'
  return dy > 0 ? 'baixo' : 'cima'
}

/**
 * Gesto que leva alguma coisa junto com o dedo. O lado se decide no começo e não muda: `aceitar` diz se é com ele.
 * Devolve o ouvinte de `pointerdown`; o elemento precisa de um `touch-action` que deixe esse lado com a página.
 */
export function usePuxada(acoes: {
  aceitar(lado: Lado, inicio: PointerEvent): boolean
  aoMover(dx: number, dy: number): void
  aoSoltar(velocidade: Velocidade, cancelado: boolean): void
}): (evento: PointerEvent) => void {
  return usePonteiro({
    limiar: LIMIAR,
    aoIniciar(inicio, { dx, dy }) {
      // Segurou um ícone: o gesto é o de mudar a ordem.
      if ('arrastando' in document.documentElement.dataset) return false
      return acoes.aceitar(ladoDoGesto(dx, dy), inicio)
    },
    aoMover: ({ dx, dy }) => acoes.aoMover(dx, dy),
    aoTerminar: (cancelado, velocidade) => acoes.aoSoltar(velocidade, cancelado)
  }).iniciar
}
