import { computed, onScopeDispose, readonly, ref } from 'vue'
import type { ComputedRef, Ref } from 'vue'

const UM_MINUTO = 60_000
const formatar = (opcoes: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('pt-BR', opcoes)
const HORA = formatar({ hour: '2-digit', minute: '2-digit' })
const DATA = formatar({ weekday: 'long', day: 'numeric', month: 'long' })
const DATA_CURTA = formatar({ weekday: 'short', day: 'numeric', month: 'short' })
const DATA_NUMERICA = formatar({ day: '2-digit', month: '2-digit', year: 'numeric' })

/** Quanto falta para o minuto virar. */
export function ateOProximoMinuto(agora: Date): number {
  return UM_MINUTO - (agora.getSeconds() * 1000 + agora.getMilliseconds())
}

/** Vira no minuto certo e para com a aba escondida; ao voltar, acerta na hora. */
export function useRelogio(): {
  agora: Readonly<Ref<Date>>
  hora: ComputedRef<string>
  data: ComputedRef<string>
  dataCurta: ComputedRef<string>
  dataNumerica: ComputedRef<string>
} {
  const agora = ref(new Date())
  const noNavegador = typeof document !== 'undefined'
  let espera: ReturnType<typeof setTimeout> | undefined

  function acertar() {
    clearTimeout(espera)
    if (noNavegador && document.hidden) return
    agora.value = new Date()
    espera = setTimeout(acertar, ateOProximoMinuto(agora.value))
  }

  acertar()
  if (noNavegador) document.addEventListener('visibilitychange', acertar)
  onScopeDispose(() => {
    clearTimeout(espera)
    if (noNavegador) document.removeEventListener('visibilitychange', acertar)
  })

  return {
    agora: readonly(agora) as Readonly<Ref<Date>>,
    hora: computed(() => HORA.format(agora.value)),
    data: computed(() => DATA.format(agora.value)),
    dataCurta: computed(() => DATA_CURTA.format(agora.value).replaceAll('.', '')),
    dataNumerica: computed(() => DATA_NUMERICA.format(agora.value))
  }
}
