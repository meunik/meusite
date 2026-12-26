import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import { ehAtalho } from '@/composables/useAtalhos'
import { useBloqueioStore } from '@/stores/bloqueio'
import { useSalvamentoStore } from '../stores/salvamento'
import { useSalvosStore } from '../stores/salvos'
import { useSincroniaStore } from '../stores/sincronia'

const UM_SEGUNDO = 1000

/** Ctrl+S com o VSCode na frente, o canal ao vivo com o servidor e o relógio que conta o prazo dos arquivos e solta os que venceram. */
export function useSalvarEVencer(ativa: Readonly<Ref<boolean>>): void {
  const salvamento = useSalvamentoStore()
  const salvos = useSalvosStore()
  const sincronia = useSincroniaStore()
  let relogio: ReturnType<typeof setInterval> | undefined
  let desligar: (() => void) | undefined

  function aoTeclar(evento: KeyboardEvent) {
    if (!ativa.value || !ehAtalho(evento, 's')) return
    evento.preventDefault()
    if (!evento.repeat && useBloqueioStore().estado === 'livre') void salvamento.salvar()
  }

  onMounted(() => {
    window.addEventListener('keydown', aoTeclar)
    desligar = sincronia.ligar()
    relogio = setInterval(() => salvos.acertarRelogio(), UM_SEGUNDO)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('keydown', aoTeclar)
    clearInterval(relogio)
    desligar?.()
  })
  watch(() => salvos.vencidos, (vencidos) => vencidos.forEach(({ nome }) => void sincronia.aoVencer(nome)), { immediate: true })
}
