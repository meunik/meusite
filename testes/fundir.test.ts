import { describe, expect, it } from 'vitest'
import { acompanhar, fundir } from '@/utilitarios/fundir'

describe('fundir', () => {
  it.each([
    ['só eu mudei', 'abc', 'abXc', 'abc', 'abXc'],
    ['só o outro mudou', 'abc', 'abc', 'Yabc', 'Yabc'],
    ['a mesma mudança não entra duas vezes', 'abc', 'abXc', 'abXc', 'abXc'],
    ['cada um numa linha', 'um\ndois\ntrês', 'UM\ndois\ntrês', 'um\ndois\ntrês!', 'UM\ndois\ntrês!'],
    ['o outro antes de mim', 'um\ndois', 'um\ndois mais', 'zero\num\ndois', 'zero\num\ndois mais'],
    ['um apaga, o outro escreve longe', 'aaa bbb ccc', 'bbb ccc', 'aaa bbb ccc ddd', 'bbb ccc ddd'],
    ['os dois no mesmo ponto: ficam os dois', 'ab', 'a1b', 'a2b', 'a12b'],
    ['no mesmo trecho, fica o meu', 'cor azul aqui', 'cor verde aqui', 'cor preta aqui', 'cor verde aqui'],
    ['de um texto vazio', '', 'oi', 'olá', 'oiolá']
  ])('%s', (_, base, meu, doOutro, junto) => {
    expect(fundir(base, meu, doOutro)).toBe(junto)
  })

  it('duas inserções em lugares diferentes sempre ficam, seja quem for que junta', () => {
    const base = 'abcdefghij'
    for (let i = 0; i <= base.length; i++) {
      for (let j = 0; j <= base.length; j++) {
        if (i === j) continue
        const [a, b] = [base.slice(0, i) + '1' + base.slice(i), base.slice(0, j) + '2' + base.slice(j)]
        expect(fundir(base, a, b)).toBe(fundir(base, b, a))
        expect(fundir(base, a, b).replace(/[12]/g, '')).toBe(base)
        expect(fundir(base, a, b)).toHaveLength(base.length + 2)
      }
    }
  })
})

describe('acompanhar', () => {
  it.each([
    ['texto novo antes do cursor empurra', 3, 'abcdef', 'XXabcdef', 5],
    ['texto novo depois não mexe', 3, 'abcdef', 'abcdefXX', 3],
    ['bem no cursor: ele fica antes', 3, 'abcdef', 'abcXXdef', 3],
    ['apagaram antes', 5, 'abcdef', 'cdef', 3],
    ['apagaram em volta', 3, 'abcdef', 'af', 1]
  ])('%s', (_, posicao, antes, depois, esperada) => {
    expect(acompanhar(posicao, antes, depois)).toBe(esperada)
  })
})
