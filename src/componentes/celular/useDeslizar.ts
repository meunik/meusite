import { onScopeDispose } from 'vue'

export type Lado = 'cima' | 'baixo' | 'esquerda' | 'direita'

/** Menos que isto é toque tremido. */
const DISTANCIA = 48

/** Para que lado foi o dedo; nulo enquanto andou pouco. */
export function ladoDoGesto(dx: number, dy: number, distancia = DISTANCIA): Lado | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < distancia) return null
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'direita' : 'esquerda'
  return dy > 0 ? 'baixo' : 'cima'
}

/**
 * Gesto de deslizar. Devolve o ouvinte de `pointerdown`; o elemento precisa de `touch-action` que deixe o
 * sentido do gesto com a página. Vale assim que o dedo passa da distância, sem esperar soltar.
 */
export function useDeslizar(acoes: Partial<Record<Lado, () => void>>): (evento: PointerEvent) => void {
  let inicio: PointerEvent | null = null

  function parar() {
    inicio = null
    window.removeEventListener('pointermove', acompanhar)
    window.removeEventListener('pointerup', parar)
    window.removeEventListener('pointercancel', parar)
  }

  function acompanhar(evento: PointerEvent) {
    if (!inicio || evento.pointerId !== inicio.pointerId) return
    // Segurou um ícone: agora o gesto é o de mudar a ordem.
    if ('arrastando' in document.documentElement.dataset) return parar()
    const lado = ladoDoGesto(evento.clientX - inicio.clientX, evento.clientY - inicio.clientY)
    if (!lado) return
    parar()
    acoes[lado]?.()
  }

  onScopeDispose(parar)
  return (evento) => {
    if (inicio || evento.button !== 0 || !evento.isPrimary) return
    inicio = evento
    window.addEventListener('pointermove', acompanhar)
    window.addEventListener('pointerup', parar)
    window.addEventListener('pointercancel', parar)
  }
}
