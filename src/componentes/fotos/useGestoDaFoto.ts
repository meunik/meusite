import { computed, ref } from 'vue'
import { usePuxada } from '@/componentes/celular/usePuxada'
import { LANCE } from '@/componentes/celular/useGestosDoInicio'

/** Pixels que bastam para trocar ou fechar sem lance. */
const BASTANTE = 90

/** Com o dedo na foto: de lado troca, para baixo fecha. Ela acompanha o dedo e encolhe ao descer. */
export function useGestoDaFoto(acoes: { trocar(passo: number): void; fechar(): void }) {
  const andou = ref<{ x: number; y: number } | null>(null)
  let deLado = false

  const iniciar = usePuxada({
    aceitar(lado, inicio) {
      deLado = lado === 'esquerda' || lado === 'direita'
      return inicio.pointerType !== 'mouse' && (deLado || lado === 'baixo')
    },
    aoMover(dx, dy) { andou.value = deLado ? { x: dx, y: 0 } : { x: dx, y: Math.max(0, dy) } },
    aoSoltar({ vx, vy }, cancelado) {
      const { x, y } = andou.value ?? { x: 0, y: 0 }
      andou.value = null
      if (cancelado) return
      if (deLado && (Math.abs(x) > BASTANTE || Math.abs(vx) > LANCE)) acoes.trocar(x < 0 ? 1 : -1)
      if (!deLado && (y > BASTANTE || vy > LANCE)) acoes.fechar()
    }
  })

  const estilo = computed(() => (andou.value
    ? { transform: `translate(${andou.value.x}px, ${andou.value.y}px) scale(${1 - Math.min(0.3, andou.value.y / 1200)})`, transitionDuration: '0s' }
    : undefined))
  return { iniciar, estilo }
}
