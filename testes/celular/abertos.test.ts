import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EM_REPOUSO, lugarDoCartao, parteDoGesto } from '@/componentes/celular/cartoes'
import { destinoDoGesto } from '@/componentes/celular/useGestoDaBarrinha'
import { criarVelocimetro } from '@/componentes/gestos/velocidade'
import { useAbertosStore } from '@/stores/abertos'
import { useJanelasStore } from '@/stores/janelas'

const tela = { largura: 400, altura: 800 }
const parado = { vx: 0, vy: 0 }

describe('lugar dos cartões', () => {
  it('antes de o dedo andar, o aplicativo ocupa a tela e o vizinho está todo fora dela', () => {
    const cena = { ...EM_REPOUSO, parte: 0 }
    expect(lugarDoCartao(0, cena, 'lado-a-lado', tela)).toEqual({ x: 0, y: 0, escala: 1, visivel: true })
    for (const forma of ['lado-a-lado', 'empilhados'] as const) expect(lugarDoCartao(1, cena, forma, tela).x).toBeLessThanOrEqual(-400)
  })

  it('lado a lado ninguém se cobre; empilhados, sim', () => {
    const vao = (forma: 'lado-a-lado' | 'empilhados') => {
      const [a, b] = [0, 1].map((indice) => lugarDoCartao(indice, EM_REPOUSO, forma, tela))
      return a.x - b.x - tela.largura * (a.escala + b.escala) / 2
    }
    expect(vao('lado-a-lado')).toBeGreaterThan(0)
    expect(vao('empilhados')).toBeLessThan(0)
  })

  it('quanto mais o dedo sobe, menor o aplicativo, até o tamanho do cartão', () => {
    const escalas = [0, -100, -200, -360, -700].map((dy) => lugarDoCartao(0, { ...EM_REPOUSO, dy, parte: parteDoGesto(dy, tela) }, 'lado-a-lado', tela).escala)
    expect(escalas).toEqual([...escalas].sort((a, b) => b - a))
    expect(escalas.at(-1)).toBe(lugarDoCartao(0, EM_REPOUSO, 'lado-a-lado', tela).escala)
  })
})

describe('soltar a barrinha', () => {
  it.each([
    ['lance para cima', 0, -150, { vx: 0, vy: -1.2 }, 'inicio'],
    ['parou no meio', 10, -200, parado, 'cartoes'],
    ['subiu quase nada', 0, -30, parado, 'fica'],
    ['desistiu e desceu', 0, -200, { vx: 0, vy: 1 }, 'fica'],
    ['arrastou para a direita', 180, -10, parado, 'anterior'],
    ['lance para a esquerda', -60, 0, { vx: -1, vy: 0 }, 'seguinte'],
    ['de lado, pouco', 60, 0, parado, 'fica']
  ])('%s', (_, dx, dy, velocidade, destino) => {
    expect(destinoDoGesto(dx, dy, velocidade, tela)).toBe(destino)
  })
})

it('a velocidade é a do fim do gesto, e dedo parado não tem nenhuma', () => {
  const medidor = criarVelocimetro()
  expect(medidor.ler()).toEqual(parado)
  for (const [dy, em] of [[0, 0], [-10, 400], [-60, 450], [-110, 500]]) medidor.anotar(0, dy, em)
  expect(medidor.ler().vy).toBeCloseTo(-1)
  medidor.anotar(0, -110, 700)
  expect(medidor.ler()).toEqual(parado)
})

describe('useAbertosStore', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setActivePinia(createPinia())
  })
  afterEach(() => { vi.useRealTimers() })

  const abrirTres = () => {
    const janelas = useJanelasStore()
    const ids = ['curriculo', 'vscode', 'fotos'].map((app) => janelas.abrir(app)!.id)
    return { janelas, abertos: useAbertosStore(), ids }
  }

  it('o mais recente vem primeiro, e escolher outro o traz para a frente', () => {
    const { janelas, abertos, ids } = abrirTres()
    abertos.abrir()
    expect(abertos.fila).toEqual([...ids].reverse())
    abertos.sair(ids[0])
    vi.runAllTimers()
    expect([janelas.ativa?.id, abertos.fase]).toEqual([ids[0], 'fora'])
  })

  it('trocas seguidas pela barrinha andam pela fila; depois de um tempo ela recomeça', () => {
    const { janelas, abertos, ids } = abrirTres()
    const anterior = () => { abertos.comecar(); abertos.sair(abertos.fila[abertos.cena.posicao + 1]); vi.advanceTimersByTime(500) }
    anterior()
    anterior()
    expect(janelas.ativa?.id).toBe(ids[0])
    vi.advanceTimersByTime(5000)
    abertos.comecar()
    expect(abertos.fila[0]).toBe(ids[0])
  })

  it('fechar um junta a fila; fechar tudo volta para a tela inicial', async () => {
    const { janelas, abertos, ids } = abrirTres()
    abertos.abrir()
    abertos.fechar(ids[2])
    await Promise.resolve()
    expect([abertos.fila, abertos.aberta]).toEqual([[ids[1], ids[0]], true])
    abertos.fecharTodos()
    await Promise.resolve()
    expect([janelas.emCena.length, abertos.aberta]).toEqual([0, false])
  })

  it('sem escolher nenhum, todos ficam guardados', () => {
    const { janelas, abertos } = abrirTres()
    abertos.abrir()
    abertos.sair(null)
    expect([janelas.ativa, janelas.emCena.length]).toEqual([null, 3])
  })
})
