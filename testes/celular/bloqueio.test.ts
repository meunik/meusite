import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DADOS } from '@/dados'
import { INICIO_COMO_DEV, INICIO_DA_PROFISSAO, anosDesde } from '@/dados/carreira'

vi.mock('@/composables/useAmbiente', () => ({ useAmbiente: () => ({ duracao: () => 400 }) }))
const { useBloqueioStore } = await import('@/stores/bloqueio')

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
})
afterEach(() => { vi.useRealTimers() })

it('puxada curta: a tela de bloqueio volta e só então some; longa: bloqueia', () => {
  const bloqueio = useBloqueioStore()
  bloqueio.concluir()
  bloqueio.puxar(40)
  bloqueio.soltarPuxada(false)
  expect([bloqueio.estado, bloqueio.descida]).toEqual(['livre', 0])
  vi.runAllTimers()
  expect(bloqueio.descida).toBeNull()
  bloqueio.puxar(500)
  bloqueio.soltarPuxada(true)
  expect([bloqueio.estado, bloqueio.descida]).toEqual(['bloqueada', null])
})

it('anos completos: o mês do aniversário já conta', () => {
  expect([new Date(2026, 4, 31), new Date(2026, 5, 1)].map((agora) => anosDesde(INICIO_COMO_DEV, agora))).toEqual([6, 7])
  expect(anosDesde(INICIO_DA_PROFISSAO, new Date(2026, 11, 24))).toBe(10)
})

it('os inícios são os de uma experiência do currículo', () => {
  const comecos = DADOS.curriculo.experiencia.map(({ periodo }) => periodo.slice(0, 7))
  const texto = ({ ano, mes }: typeof INICIO_COMO_DEV) => `${String(mes).padStart(2, '0')}/${ano}`
  expect(comecos).toContain(texto(INICIO_COMO_DEV))
  expect(comecos.at(-1)).toBe(texto(INICIO_DA_PROFISSAO))
})
