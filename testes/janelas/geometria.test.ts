import { describe, expect, it } from 'vitest'
import { posicaoInicial } from '@/sistema/cascata'
import { distanciaEntreCentros, encaixar, geometriaNaTela, minimoDe, redimensionar } from '@/sistema/geometria'
import type { Area, Direcao } from '@/tipos/sistema'
import { aplicacoes } from './registroDeProva'

/** As três da demanda e a área livre de cada pele em 1440x900 e 1024x768. */
const AREAS: Area[] = [
  { largura: 1024, altura: 700 }, { largura: 1440, altura: 852 }, { largura: 1920, altura: 1032 },
  { largura: 1440, altura: 796 }, { largura: 1376, altura: 868 },
  { largura: 1024, altura: 720 }, { largura: 1024, altura: 664 }, { largura: 960, altura: 736 }
]
/** `IconesDaArea`: 8 px de margem e uma coluna de 92. */
const ICONES = 100
const LADOS = ['esquerda', 'direita'] as const
const area = AREAS[1]
const minimo: Area = { largura: 400, altura: 300 }
const g = { x: 200, y: 100, largura: 600, altura: 400 }

describe.each(AREAS.flatMap((tela) => LADOS.map((lado) => ({ ...tela, lado }))))('cascata em $largura x $altura, ícones à $lado (CA-243)', ({ lado, ...tela }) => {
  // Toda ordem de abertura que começa numa aplicação diferente: os tamanhos variam, a regra não.
  it.each(aplicacoes.map((_, giro) => giro))('6 aberturas a partir da aplicação %i', (giro) => {
    const seis = Array.from({ length: 6 }, (_, n) => posicaoInicial(tela, aplicacoes[(giro + n) % aplicacoes.length], n, lado))
    expect(new Set(seis.map(({ x, y }) => `${x},${y}`)).size).toBe(6)
    seis.forEach((atual, n) => {
      const anterior = seis[n - 1]
      if (anterior) expect(Math.max(Math.abs(atual.x - anterior.x), Math.abs(atual.y - anterior.y))).toBeGreaterThanOrEqual(24)
      expect(atual.x).toBeGreaterThanOrEqual(lado === 'esquerda' ? ICONES : 0)
      expect(atual.y).toBeGreaterThanOrEqual(0)
      expect(atual.x + atual.largura).toBeLessThanOrEqual(tela.largura - (lado === 'direita' ? ICONES : 0))
      expect(atual.y + atual.altura).toBeLessThanOrEqual(tela.altura)
    })
  })

  it('duas seguidas nunca caem no mesmo ponto, por mais que se abra', () => {
    const muitas = Array.from({ length: 60 }, (_, n) => posicaoInicial(tela, aplicacoes[n % 7], n, lado))
    muitas.slice(1).forEach((atual, n) => expect([atual.x, atual.y]).not.toEqual([muitas[n].x, muitas[n].y]))
  })
})

describe('posição inicial', () => {
  it('a primeira fica no centro, com até 78% por 82% da área', () => {
    const { x, y, largura, altura } = posicaoInicial({ largura: 1500, altura: 700 }, aplicacoes[1], 0)
    expect([largura, altura]).toEqual([1170, 574])
    expect([x, y]).toEqual([165, 63])
  })
  it('a ampla (o Currículo) nasce com até 95% da altura', () => {
    expect(posicaoInicial({ largura: 1920, altura: 1032 }, aplicacoes[2], 0)).toMatchObject({ largura: 1200, altura: 980 })
    expect(posicaoInicial({ largura: 1440, altura: 852 }, aplicacoes[2], 0)).toMatchObject({ altura: 809 })
  })
  it('a larga (Configurações) passa dos 78%, sem cobrir os ícones', () => {
    const larga = { ...aplicacoes[2], largura: 1560, larga: true }
    expect(posicaoInicial({ largura: 2560, altura: 1032 }, larga, 0)).toMatchObject({ largura: 1560, x: 500 })
    expect(posicaoInicial({ largura: 1920, altura: 1032 }, larga, 0)).toMatchObject({ largura: 1560, x: 180 })
    expect(posicaoInicial({ largura: 1440, altura: 852 }, larga, 0)).toMatchObject({ largura: 1296, x: 112 })
    expect(posicaoInicial({ largura: 1366, altura: 720 }, larga, 0).x).toBeGreaterThanOrEqual(112)
  })
  it('poupa a coluna de ícones, do lado da pele, quando cabe', () => {
    expect(posicaoInicial(area, aplicacoes[3], 1).x).toBe(112)
    expect(posicaoInicial(area, aplicacoes[3], 1, 'direita').x).toBe(16)
    expect(posicaoInicial({ largura: 800, altura: 600 }, aplicacoes[3], 1).x).toBe(16)
  })
  it('área menor que o mínimo da janela: a janela é a área', () => {
    expect(posicaoInicial({ largura: 300, altura: 200 }, aplicacoes[1], 3)).toEqual({ x: 0, y: 0, largura: 300, altura: 200 })
  })
  it('nenhuma janela tem mínimo menor que 360 x 240', () => {
    expect(minimoDe({ ...aplicacoes[0], larguraMinima: 10, alturaMinima: 10 })).toEqual({ largura: 360, altura: 240 })
  })
})

describe('encaixar', () => {
  it('a barra de título nunca sai da área', () => {
    expect(encaixar({ ...g, y: -50 }, area, minimo).y).toBe(0)
    expect(encaixar({ ...g, y: 5000 }, area, minimo).y).toBe(852 - 44)
  })
  it('sobram 200 px da barra de título dos dois lados', () => {
    expect(encaixar({ ...g, x: -5000 }, area, minimo).x).toBe(200 - 600)
    expect(encaixar({ ...g, x: 5000 }, area, minimo).x).toBe(1440 - 200)
  })
  it('respeita o mínimo e a área', () => {
    expect(encaixar({ ...g, largura: 10, altura: 10 }, area, minimo)).toMatchObject(minimo)
    expect(encaixar({ ...g, largura: 9999, altura: 9999 }, area, minimo)).toMatchObject(area)
  })
})

describe('redimensionar', () => {
  it.each<[Direcao, number, number, object]>([
    ['l', 50, 99, { x: 200, y: 100, largura: 650, altura: 400 }],
    ['o', 50, 99, { x: 250, y: 100, largura: 550, altura: 400 }],
    ['s', 99, 50, { x: 200, y: 100, largura: 600, altura: 450 }],
    ['n', 99, 50, { x: 200, y: 150, largura: 600, altura: 350 }],
    ['se', 10, 20, { x: 200, y: 100, largura: 610, altura: 420 }],
    ['no', 10, 20, { x: 210, y: 120, largura: 590, altura: 380 }],
    ['ne', 10, 20, { x: 200, y: 120, largura: 610, altura: 380 }],
    ['so', 10, 20, { x: 210, y: 100, largura: 590, altura: 420 }]
  ])('%s', (direcao, dx, dy, esperado) => {
    expect(redimensionar(g, direcao, dx, dy, area, minimo)).toEqual(esperado)
  })
  it('no mínimo, o lado oposto fica parado', () => {
    expect(redimensionar(g, 'no', 9999, 9999, area, minimo)).toEqual({ x: 400, y: 200, largura: 400, altura: 300 })
  })
  it('puxar para cima para no topo', () => {
    expect(redimensionar(g, 'n', 0, -9999, area, minimo)).toMatchObject({ y: 0, altura: 500 })
  })
})

it('área que encolhe traz a janela para dentro; ao crescer, ela volta', () => {
  const longe = { x: 800, y: 420, largura: 600, altura: 400 }
  expect(geometriaNaTela(longe, area, { largura: 900, altura: 600 }, minimo)).toEqual({ x: 300, y: 200, largura: 600, altura: 400 })
  expect(geometriaNaTela(longe, area, area, minimo)).toEqual(longe)
})

it('distância entre centros', () => {
  expect(distanciaEntreCentros(g, { x: 700, y: 852, largura: 40, altura: 48 })).toEqual({ x: 220, y: 576 })
})
