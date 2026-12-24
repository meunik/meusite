import { computed, readonly, ref, watch } from 'vue'
import type { Ref } from 'vue'
import type { Movimento } from '@/tipos/sistema'

/** Estado único da página: todos os componentes leem o mesmo. Fora do navegador (testes) vale o padrão. */
const noNavegador = typeof window !== 'undefined'
const estreita = ref(false)
const peleDeCelular = ref(false)
/** Tela estreita ou, em qualquer largura (celular deitado), pele de celular. */
const ehCelular = computed(() => estreita.value || peleDeCelular.value)
const movimento = ref<Movimento>('normal')

function observar(consulta: string, aoMudar: (casa: boolean) => void) {
  const midia = window.matchMedia(consulta)
  aoMudar(midia.matches)
  midia.addEventListener('change', (evento) => aoMudar(evento.matches))
}

if (noNavegador) {
  const rapido = new URLSearchParams(window.location.search).get('rapido') === '1'
  observar('(width < 768px)', (casa) => { estreita.value = casa })
  observar('(prefers-reduced-motion: reduce)', (casa) => {
    movimento.value = rapido ? 'nenhum' : casa ? 'reduzido' : 'normal'
  })
  watch(movimento, (valor) => { document.documentElement.dataset.movimento = valor }, { immediate: true, flush: 'sync' })
}

/** Quem conhece a pele é a store de preferências; ela conta aqui. */
export function definirPeleDeCelular(valor: boolean): void {
  peleDeCelular.value = valor
}

/** Valor atual, em milissegundos, de um token de duração: `duracao('--duracao-abrir')`. */
function duracao(token: string): number {
  if (!noNavegador) return 0
  const valor = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  const numero = Number.parseFloat(valor)
  if (Number.isNaN(numero)) return 0
  return valor.endsWith('ms') ? numero : numero * 1000
}

export function useAmbiente(): {
  ehCelular: Readonly<Ref<boolean>>
  movimento: Readonly<Ref<Movimento>>
  duracao: (token: string) => number
} {
  return { ehCelular, movimento: readonly(movimento), duracao }
}
