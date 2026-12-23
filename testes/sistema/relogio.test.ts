import { effectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ateOProximoMinuto, useRelogio } from '@/composables/useRelogio'

const pagina = Object.assign(new EventTarget(), { hidden: false })

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 22, 20, 59, 58, 500) })
  vi.stubGlobal('document', pagina)
  pagina.hidden = false
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

function alternarAba(escondida: boolean) {
  pagina.hidden = escondida
  pagina.dispatchEvent(new Event('visibilitychange'))
}

describe('useRelogio', () => {
  it('vira no minuto certo', () => {
    expect(ateOProximoMinuto(new Date())).toBe(1500)
    const escopo = effectScope()
    const { hora, data, dataNumerica } = escopo.run(useRelogio)!
    expect([hora.value, data.value, dataNumerica.value]).toEqual(['20:59', 'terça-feira, 22 de dezembro', '22/12/2026'])
    vi.advanceTimersByTime(1499)
    expect(hora.value).toBe('20:59')
    vi.advanceTimersByTime(1)
    expect(hora.value).toBe('21:00')
    vi.advanceTimersByTime(60_000)
    expect(hora.value).toBe('21:01')
    escopo.stop()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('para com a aba escondida e acerta ao voltar', () => {
    const escopo = effectScope()
    const { hora } = escopo.run(useRelogio)!
    alternarAba(true)
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(600_000)
    expect(hora.value).toBe('20:59')
    alternarAba(false)
    expect(hora.value).toBe('21:09')
    escopo.stop()
  })
})
