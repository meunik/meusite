import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import { ehAtalho } from '@/composables/useAtalhos'
import { useBloqueioStore } from '@/stores/bloqueio'
import { useSalvamentoStore } from '../stores/salvamento'
import { useSalvosStore } from '../stores/salvos'

const UM_SEGUNDO = 1000

/** Ctrl+S com o VSCode na frente, e o relógio que conta o prazo dos arquivos e solta os que venceram. */
export function useSalvarEVencer(ativa: Readonly<Ref<boolean>>): void {
  const salvamento = useSalvamentoStore()
  const salvos = useSalvosStore()
  let relogio: ReturnType<typeof setInterval> | undefined

  function aoTeclar(evento: KeyboardEvent) {
    if (!ativa.value || !ehAtalho(evento, 's')) return
    evento.preventDefault()
    if (!evento.repeat && useBloqueioStore().estado === 'livre') void salvamento.salvar()
  }

  onMounted(() => {
    window.addEventListener('keydown', aoTeclar)
    relogio = setInterval(() => salvos.acertarRelogio(), UM_SEGUNDO)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('keydown', aoTeclar)
    clearInterval(relogio)
  })
  watch(() => salvos.vencidos, (vencidos) => {
    vencidos.forEach(({ nome }) => void salvamento.soltar(nome, `O arquivo "${nome}" completou 24 horas e expirou. O texto continua aqui, sem salvar.`))
  }, { immediate: true })
}
