import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useMenu } from '@/componentes/sistema/useMenu'
import { usePele } from '@/composables/usePele'
import { useAbertosStore } from '@/stores/abertos'
import { useBloqueioStore } from '@/stores/bloqueio'
import { useJanelasStore } from '@/stores/janelas'
import { criarRetorno } from './retorno'

const historico = {
  profundidade: () => Number((history.state as { camadas?: number } | null)?.camadas ?? 0),
  empurrar: (camadas: number) => history.pushState({ ...history.state, camadas }, ''),
  andar: (passos: number) => history.go(passos)
}

/** Nas peles de celular, o botão ou gesto de voltar do aparelho fecha o que está na frente. */
export function useVoltarDoAparelho(): void {
  const janelas = useJanelasStore()
  const bloqueio = useBloqueioStore()
  const abertos = useAbertosStore()
  const pele = usePele()
  const { aberto, fecharMenu } = useMenu()

  const camadas = computed(() => {
    if (!pele.value.celular) return 0
    const { ativa, internas, retratos } = janelas
    const paginaDeDentro = ativa && internas.get(ativa.id)?.voltar ? 1 : 0
    return retratos.filter(({ estado }) => estado !== 'minimizada').length + paginaDeDentro + (aberto.value ? 1 : 0) + (abertos.aberta ? 1 : 0)
  })

  function fecharCamada() {
    if (aberto.value) fecharMenu(false)
    else if (abertos.aberta) abertos.sair(janelas.ativa?.id ?? null)
    else if (janelas.ativa) janelas.voltar(janelas.ativa.id)
  }

  const retorno = criarRetorno(historico, () => camadas.value, fecharCamada)
  watch([camadas, () => bloqueio.estado], () => { if (bloqueio.estado === 'livre') retorno.acertar() }, { flush: 'post' })
  onMounted(() => window.addEventListener('popstate', retorno.aoVoltar))
  onBeforeUnmount(() => {
    window.removeEventListener('popstate', retorno.aoVoltar)
    retorno.parar()
  })
}
