import { computed } from 'vue'
import type { ComputedRef } from 'vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { usePele } from '@/composables/usePele'
import type { DefinicaoDePele } from '@/tipos/sistema'

/**
 * A barra e o menu como ficam nesta tela: no celular as três peles têm a barra inteira embaixo, só com
 * aplicativos. Sem a bandeja os fixos cabem; Configurações está no menu, e a hora, no próprio aparelho.
 */
export function useMoldura(): ComputedRef<DefinicaoDePele> {
  const pele = usePele()
  const { ehCelular } = useAmbiente()
  return computed(() => {
    if (!ehCelular.value) return pele.value
    const { barra } = pele.value
    return {
      ...pele.value,
      menu: 'tela-cheia',
      barra: { ...barra, lado: 'baixo', formato: 'inteira', bandeja: false, indicador: barra.indicador === 'lateral' ? 'traco' : barra.indicador }
    }
  })
}
