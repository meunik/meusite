import { computed } from 'vue'
import type { ComputedRef, StyleValue } from 'vue'
import { usePele } from '@/composables/usePele'
import { useAbertosStore } from '@/stores/abertos'
import { useJanelasStore } from '@/stores/janelas'
import type { Janela } from '@/tipos/sistema'
import { lugarDoCartao } from './cartoes'

/** `mao`: segue o dedo, sem transição. `solto`: vai até o lugar dele. */
export interface Cartao { estado: 'mao' | 'solto'; estilo: StyleValue }

/** Por cima de qualquer janela fora da fila; a camada das janelas isola este número. */
const FRENTE = 4000

/** A janela enquanto é um cartão dos aplicativos abertos; nulo no resto do tempo. */
export function useCartao(janela: () => Janela): ComputedRef<Cartao | null> {
  const abertos = useAbertosStore()
  const janelas = useJanelasStore()
  const pele = usePele()
  /** O lugar na fila de quem acabou de sair dela, para ir embora de onde estava. */
  let ultimo = 0

  return computed(() => {
    const forma = pele.value.celular?.abertos
    const { id } = janela()
    if (!forma || abertos.fase === 'fora') return null
    const saindo = abertos.fase === 'saindo'
    if (saindo && abertos.escolhida === id) return null
    const naFila = abertos.fila.indexOf(id)
    const jogado = abertos.jogados.has(id)
    if (naFila < 0 && !jogado) return null
    if (naFila >= 0) ultimo = naFila
    const { x, y, escala, visivel } = lugarDoCartao(ultimo, abertos.cena, forma, janelas.area)
    const erguido = abertos.erguido?.id === id ? abertos.erguido.dy : 0
    const altura = jogado ? -janelas.area.altura : y + erguido
    return {
      estado: abertos.naMao || erguido ? 'mao' : 'solto',
      estilo: {
        transform: `translate(${x}px, ${altura}px) scale(${escala})`,
        opacity: saindo || jogado || !visivel ? 0 : 1,
        ...(!saindo && { zIndex: FRENTE - ultimo })
      }
    }
  })
}
