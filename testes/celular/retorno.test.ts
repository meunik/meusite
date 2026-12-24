import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { criarRetorno } from '@/componentes/celular/retorno'

/** Histórico de mentira: `andar` só responde quando o teste chama `responder`, como o navegador. */
function montar() {
  const entradas = [0]
  let atual = 0
  let pedido = 0
  let camadas = 0
  const fechadas = vi.fn(() => { camadas-- })
  const retorno = criarRetorno({
    profundidade: () => entradas[atual],
    empurrar: (nivel) => { entradas.splice(++atual, Infinity, nivel) },
    andar: (passos) => { pedido = passos }
  }, () => camadas, fechadas)
  const andar = (passos: number) => { atual += passos; retorno.aoVoltar() }
  return {
    fechadas, retorno,
    abertas: (quantas: number) => { camadas = quantas; retorno.acertar() },
    voltar: () => andar(-1), avancar: () => andar(1),
    responder: () => { const passos = pedido; pedido = 0; andar(passos) },
    pedido: () => pedido, camadas: () => camadas, nivel: () => entradas[atual], noInicio: () => atual === 0
  }
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('voltar do aparelho', () => {
  it('cada camada aberta é uma entrada, e voltar fecha uma por vez', () => {
    const t = montar()
    t.abertas(1); t.abertas(2)
    expect(t.nivel()).toBe(2)
    t.voltar()
    expect([t.camadas(), t.nivel()]).toEqual([1, 1])
    t.voltar()
    expect([t.camadas(), t.noInicio(), t.fechadas.mock.calls.length]).toEqual([0, true, 2])
    expect(t.pedido()).toBe(0)
  })

  it('fechar pela tela tira as entradas que sobraram, sem fechar mais nada', () => {
    const t = montar()
    t.abertas(3); t.abertas(0)
    expect(t.pedido()).toBe(-3)
    t.responder()
    expect([t.noInicio(), t.fechadas.mock.calls.length]).toEqual([true, 0])
  })

  it('o que abre enquanto o navegador ainda volta ganha a entrada depois', () => {
    const t = montar()
    t.abertas(1); t.abertas(0); t.abertas(1)
    expect(t.pedido()).toBe(-1)
    t.responder()
    expect([t.nivel(), t.camadas()]).toEqual([1, 1])
  })

  it('avançar para o que já fechou volta para onde estava', () => {
    const t = montar()
    t.abertas(1); t.voltar(); t.avancar()
    expect(t.pedido()).toBe(-1)
    t.responder()
    expect([t.noInicio(), t.camadas()]).toEqual([true, 0])
  })

  it('volta gasta por um site embutido: insiste, mas não para sempre', () => {
    const t = montar()
    t.abertas(1); t.abertas(0)
    vi.advanceTimersByTime(400)
    expect(t.pedido()).toBe(-1)
    vi.advanceTimersByTime(10_000)
    expect(vi.getTimerCount()).toBe(0)
  })
})
