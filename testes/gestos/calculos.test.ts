import { describe, expect, it } from 'vitest'
import {
  calcularDeslocamentos, calcularDestino, calcularVizinho, conter, distanciaAte, velocidadeNaBorda
} from '@/componentes/gestos/calculos'
import type { Orientacao, Retangulo } from '@/componentes/gestos/calculos'
import { mover } from '@/utilitarios/ordem'

const VAO = 4
/** Fila de itens com os tamanhos dados, um depois do outro. */
function fila(tamanhos: number[], orientacao: Orientacao, inicio = 10): Retangulo[] {
  let posicao = inicio
  return tamanhos.map((tamanho) => {
    const vaga = orientacao === 'horizontal'
      ? { x: posicao, y: 5, largura: tamanho, altura: 30 }
      : { x: 5, y: posicao, largura: 30, altura: tamanho }
    posicao += tamanho + VAO
    return vaga
  })
}
/** Grade de células 90x80 com vão 10: em fileiras ou, como a área de trabalho, em colunas. */
function grade(total: number, porFaixa: number, emColunas = false): Retangulo[] {
  return Array.from({ length: total }, (_, i) => {
    const [dentro, faixa] = [i % porFaixa, Math.floor(i / porFaixa)]
    const [coluna, linha] = emColunas ? [faixa, dentro] : [dentro, faixa]
    return { x: coluna * 100, y: linha * 90, largura: 90, altura: 80 }
  })
}
const andar = (r: Retangulo, dx: number, dy = 0): Retangulo => ({ ...r, x: r.x + dx, y: r.y + dy })

describe.each(['horizontal', 'vertical'] as const)('lista %s com tamanhos diferentes', (orientacao) => {
  const tamanhos = [200, 60, 120, 40]
  const vagas = fila(tamanhos, orientacao)
  const deslizar = (i: number, d: number) => (orientacao === 'horizontal' ? andar(vagas[i], d) : andar(vagas[i], 0, d))
  const destino = (i: number, d: number) => calcularDestino(vagas, i, deslizar(i, d), orientacao)

  it('troca quando a borda da frente passa do meio do vizinho, nos dois sentidos', () => {
    expect(destino(0, 0)).toBe(0)
    expect(destino(0, VAO + 30)).toBe(0)
    expect(destino(0, VAO + 31)).toBe(1)
    expect(destino(1, -(VAO + 100))).toBe(1)
    expect(destino(1, -(VAO + 101))).toBe(0)
  })

  it('todo item alcança as duas pontas sem sair do trilho', () => {
    for (let i = 0; i < vagas.length; i++) {
      for (const [d, esperado] of [[-9999, 0], [9999, vagas.length - 1]]) {
        const item = conter(deslizar(i, d), vagas, i, orientacao, false)
        expect(calcularDestino(vagas, i, item, orientacao)).toBe(esperado)
      }
    }
  })

  it('o item não sai do trilho no outro sentido', () => {
    const item = conter(andar(vagas[1], orientacao === 'vertical' ? 50 : 0, orientacao === 'horizontal' ? 50 : 0), vagas, 1, orientacao, false)
    expect(item).toEqual(vagas[1])
  })

  it('os vizinhos param exatamente onde a lista nova os desenha', () => {
    for (let de = 0; de < vagas.length; de++) {
      for (let para = 0; para < vagas.length; para++) {
        const passos = calcularDeslocamentos(vagas, de, para, orientacao)
        const novaOrdem = mover([0, 1, 2, 3], de, para)
        const novas = fila(novaOrdem.map((i) => tamanhos[i]), orientacao)
        novaOrdem.forEach((i, posicao) => {
          if (i !== de) expect(andar(vagas[i], passos[i].x, passos[i].y)).toEqual(novas[posicao])
        })
        expect(passos[de]).toEqual({ x: 0, y: 0 })
      }
    }
  })
})

describe.each([['fileiras', false], ['colunas', true]] as const)('grade em %s, com quebra', (_nome, emColunas) => {
  const vagas = grade(7, 3, emColunas)

  it('o destino é a célula de centro mais próximo', () => {
    vagas.forEach((vaga, i) => {
      expect(calcularDestino(vagas, 0, andar(vaga, 30, -25), 'grade')).toBe(i)
    })
  })

  it('cada vizinho vai para a célula ao lado, inclusive na quebra', () => {
    for (let de = 0; de < 7; de++) {
      for (let para = 0; para < 7; para++) {
        const passos = calcularDeslocamentos(vagas, de, para, 'grade')
        mover([0, 1, 2, 3, 4, 5, 6], de, para).forEach((i, posicao) => {
          if (i !== de) expect(andar(vagas[i], passos[i].x, passos[i].y)).toEqual(vagas[posicao])
        })
      }
    }
  })

  it('segue livre, e só fica preso quando há rolagem', () => {
    const fora = andar(vagas[0], -500, -500)
    expect(conter(fora, vagas, 0, 'grade', false)).toEqual(fora)
    expect(conter(fora, vagas, 0, 'grade', true)).toEqual(vagas[0])
  })
})

describe('setas', () => {
  it('na lista anda uma posição e para nas pontas; a seta do outro sentido não faz nada', () => {
    const vagas = fila([50, 80, 20], 'horizontal')
    expect(calcularVizinho(vagas, 1, 'ArrowRight', 'horizontal')).toBe(2)
    expect(calcularVizinho(vagas, 2, 'ArrowRight', 'horizontal')).toBe(2)
    expect(calcularVizinho(vagas, 0, 'ArrowLeft', 'horizontal')).toBe(0)
    expect(calcularVizinho(vagas, 1, 'ArrowDown', 'horizontal')).toBe(1)
  })

  it('na grade em fileiras: lado segue a ordem, cima e baixo trocam de fileira', () => {
    const vagas = grade(7, 3) // 0 1 2 / 3 4 5 / 6
    expect(calcularVizinho(vagas, 2, 'ArrowRight', 'grade')).toBe(3)
    expect(calcularVizinho(vagas, 1, 'ArrowDown', 'grade')).toBe(4)
    expect(calcularVizinho(vagas, 5, 'ArrowDown', 'grade')).toBe(6)
    expect(calcularVizinho(vagas, 6, 'ArrowUp', 'grade')).toBe(3)
    expect(calcularVizinho(vagas, 1, 'ArrowUp', 'grade')).toBe(1)
  })

  it('na grade em colunas: cima e baixo seguem a ordem, lado troca de coluna', () => {
    const vagas = grade(7, 3, true)
    expect(calcularVizinho(vagas, 2, 'ArrowDown', 'grade')).toBe(3)
    expect(calcularVizinho(vagas, 1, 'ArrowRight', 'grade')).toBe(4)
    expect(calcularVizinho(vagas, 5, 'ArrowRight', 'grade')).toBe(6)
    expect(calcularVizinho(vagas, 0, 'ArrowLeft', 'grade')).toBe(0)
  })
})

it('distanciaAte é zero dentro e a menor distância fora', () => {
  const r = { x: 0, y: 0, largura: 100, altura: 50 }
  expect(distanciaAte({ x: 50, y: 20 }, r)).toBe(0)
  expect(distanciaAte({ x: 103, y: 54 }, r)).toBe(5)
})

it('velocidadeNaBorda: zero no meio, sinal do lado certo e teto fora da área', () => {
  expect(velocidadeNaBorda(200, 0, 400)).toBe(0)
  expect(velocidadeNaBorda(20, 0, 400)).toBeCloseTo(-0.4)
  expect(velocidadeNaBorda(380, 0, 400)).toBeCloseTo(0.4)
  expect(velocidadeNaBorda(900, 0, 400)).toBe(velocidadeNaBorda(400, 0, 400))
})
