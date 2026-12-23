import { describe, expect, it } from 'vitest'
import { escolherCanto, posicaoInicial, posicaoNoCanto } from '@/sistema/cascata'
import type { Canto } from '@/sistema/cascata'
import type { Geometria } from '@/tipos/sistema'
import { aplicacoes } from './registroDeProva'

const [chat, , , setup] = aplicacoes
/** Área livre de cada pele em 1440x900 e 1920x1080, com o lado dos ícones. */
const CASOS = [
  { largura: 1440, altura: 852, lado: 'esquerda' }, { largura: 1440, altura: 796, lado: 'direita' },
  { largura: 1376, altura: 868, lado: 'esquerda' }, { largura: 1920, altura: 1032, lado: 'esquerda' },
  { largura: 1920, altura: 976, lado: 'direita' }, { largura: 1856, altura: 1048, lado: 'esquerda' },
  { largura: 1200, altura: 700, lado: 'esquerda' }, { largura: 1200, altura: 700, lado: 'direita' }
] as const
const CANTOS: Canto[] = ['topo-esquerda', 'topo-direita', 'pe-esquerda', 'pe-direita']

describe.each(CASOS)('em $largura x $altura, ícones à $lado', ({ lado, ...area }) => {
  it('com o chat no centro, vai para o topo do lado oposto ao dos ícones', () => {
    const foco = posicaoInicial(area, chat, 0, lado)
    const canto = escolherCanto(area, setup, foco, lado)
    expect(canto.startsWith('topo')).toBe(true)
    if (area.largura > 1200) expect(canto).toBe(lado === 'esquerda' ? 'topo-direita' : 'topo-esquerda')
  })
  it('foco encostado num canto manda a nova para longe dele', () => {
    const perto = { x: 0, y: 0, largura: 500, altura: 400 }
    expect(escolherCanto(area, setup, perto, lado)).toMatch(/direita/)
    expect(escolherCanto(area, setup, { ...perto, x: area.largura - 500 }, lado)).toMatch(/esquerda/)
  })
  it('foco em tudo (maximizada): empate, vale o primeiro da ordem', () => {
    expect(escolherCanto(area, setup, { x: 0, y: 0, ...area }, lado)).toBe('topo-esquerda')
  })
  it.each(CANTOS)('7 seguidas em %s: dentro da área, fora dos ícones, nenhuma sobre outra', (canto) => {
    const postas: Geometria[] = []
    for (const app of aplicacoes.slice(0, 7)) postas.push(posicaoNoCanto(area, app, canto, postas, lado))
    postas.forEach((g, n) => {
      expect(g.x).toBeGreaterThanOrEqual(lado === 'esquerda' ? 100 : 0)
      expect(g.x + g.largura).toBeLessThanOrEqual(area.largura - (lado === 'direita' ? 100 : 0))
      expect(g.y).toBeGreaterThanOrEqual(0)
      expect(g.y + g.altura).toBeLessThanOrEqual(area.altura)
      const anterior = postas[n - 1]
      if (anterior) expect(Math.max(Math.abs(g.x - anterior.x), Math.abs(g.y - anterior.y))).toBeGreaterThanOrEqual(24)
    })
    expect(new Set(postas.map(({ x, y }) => `${x},${y}`)).size).toBe(7)
  })
})

it('empate entre topo e pé fica com o topo: o pé da janela de trás continua à mostra', () => {
  const area = { largura: 1440, altura: 852 }
  const faixa = { x: 112, y: 300, largura: 300, altura: 100 }
  expect(escolherCanto(area, setup, { ...faixa, x: 1100 }, 'esquerda')).toMatch(/^topo/)
})
