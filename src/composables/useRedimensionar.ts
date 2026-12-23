import { toValue } from 'vue'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { limitar } from '@/utilitarios/numero'
import { usePonteiro } from './usePonteiro'

const PASSO_DO_TECLADO = 16

/** Muda um tamanho arrastando ou pelas setas. `sentido` -1: ir para a direita ou para baixo diminui. */
export function useRedimensionar(opcoes: {
  valor: Ref<number>
  minimo: () => number
  maximo: () => number
  eixo: MaybeRefOrGetter<'horizontal' | 'vertical'>
  sentido?: MaybeRefOrGetter<1 | -1 | undefined>
  aoTerminar?(valor: number): void
}) {
  const sentido = () => toValue(opcoes.sentido) ?? 1
  const noX = () => toValue(opcoes.eixo) === 'horizontal'
  const ajustar = (valor: number) => Math.round(limitar(valor, opcoes.minimo(), opcoes.maximo()))
  let inicial = 0
  let atual = 0

  const { iniciar, ativo } = usePonteiro({
    limiar: 0,
    aoIniciar() { inicial = atual = opcoes.valor.value },
    aoMover({ dx, dy }) {
      // Parte do que se vê: um valor guardado fora dos limites não cria uma faixa morta.
      const distancia = noX() ? dx : dy
      atual = distancia ? ajustar(ajustar(inicial) + distancia * sentido()) : inicial
      opcoes.valor.value = atual
    },
    aoTerminar(cancelado) {
      if (cancelado) opcoes.valor.value = inicial
      else if (atual !== inicial) opcoes.aoTerminar?.(atual)
    }
  })

  /** Vai direto ao valor, dentro dos limites, e avisa que terminou. */
  function definir(valor: number) {
    const novo = ajustar(valor)
    if (novo === opcoes.valor.value) return
    opcoes.valor.value = novo
    opcoes.aoTerminar?.(novo)
  }

  function aoTeclar(evento: KeyboardEvent) {
    if (evento.shiftKey || evento.ctrlKey || evento.altKey || evento.metaKey || ativo.value) return
    const [menos, mais] = noX() ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
    const passo = PASSO_DO_TECLADO * sentido()
    const atalhos: Record<string, () => number> = {
      [menos]: () => ajustar(opcoes.valor.value) - passo,
      [mais]: () => ajustar(opcoes.valor.value) + passo,
      Home: opcoes.minimo,
      End: opcoes.maximo
    }
    if (!Object.hasOwn(atalhos, evento.key)) return
    evento.preventDefault()
    evento.stopPropagation()
    definir(atalhos[evento.key]())
  }

  return { iniciar, ativo, aoTeclar, definir }
}
