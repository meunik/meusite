import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const passagem = vi.hoisted(() => ({ ms: 720 }))
vi.mock('@/composables/useAmbiente', () => ({ useAmbiente: () => ({ duracao: () => passagem.ms }) }))
const { useBloqueioStore } = await import('@/stores/bloqueio')

describe('useBloqueioStore', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    passagem.ms = 720
    setActivePinia(createPinia())
  })
  afterEach(() => { vi.useRealTimers() })

  it('nasce bloqueada; dez pedidos no meio não reiniciam a passagem', () => {
    const bloqueio = useBloqueioStore()
    expect(bloqueio.estado).toBe('bloqueada')
    bloqueio.destravar()
    for (let i = 0; i < 10; i++) {
      vi.advanceTimersByTime(80)
      bloqueio.destravar()
      expect(bloqueio.estado).toBe('destravando')
    }
    vi.advanceTimersByTime(100)
    expect(bloqueio.estado).toBe('livre')
    bloqueio.destravar()
    expect(bloqueio.estado).toBe('livre')
  })

  it('aoDestravar espera o fim, na ordem e uma vez só; livre, chama na hora', () => {
    const bloqueio = useBloqueioStore()
    const chamadas: string[] = []
    bloqueio.aoDestravar(() => { chamadas.push('a') })
    bloqueio.aoDestravar(() => { throw new Error('de propósito') })
    bloqueio.aoDestravar(() => { chamadas.push('b') })
    bloqueio.destravar()
    expect(chamadas).toEqual([])
    bloqueio.concluir()
    vi.runAllTimers()
    expect(chamadas).toEqual(['a', 'b'])
    bloqueio.aoDestravar(() => { chamadas.push('c') })
    expect(chamadas).toEqual(['a', 'b', 'c'])
  })

  it('sem movimento, a troca é imediata', () => {
    passagem.ms = 0
    const bloqueio = useBloqueioStore()
    bloqueio.destravar()
    expect(bloqueio.estado).toBe('livre')
  })
})
