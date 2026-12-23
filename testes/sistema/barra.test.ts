import { describe, expect, it } from 'vitest'
import { daBarra, emOrdem } from '@/componentes/sistema/listas'
import { navegarNaGrade } from '@/componentes/sistema/navegarNaGrade'
import type { DefinicaoApp } from '@/tipos/aplicacoes'
import type { Janela } from '@/tipos/sistema'

const app = (id: string, fixoNaBarra = false) => ({ id, titulo: id, fixoNaBarra }) as DefinicaoApp
const janela = (id: string, fase = 'parada') => ({ id: `j-${id}`, app: id, fase }) as Janela
const ids = (apps: DefinicaoApp[]) => apps.map(({ id }) => id)
const apps = [app('a', true), app('x'), app('b', true), app('y')]

describe('itens da barra', () => {
  it('fixos sempre; os outros só abertos, no fim, pela ordem de abertura', () => {
    expect(ids(daBarra(apps, []))).toEqual(['a', 'b'])
    expect(ids(daBarra(apps, [janela('y'), janela('b'), janela('x')]))).toEqual(['a', 'b', 'y', 'x'])
  })

  it('a que está fechando e a que não está registrada não contam', () => {
    expect(ids(daBarra(apps, [janela('x', 'fechando'), janela('nada')]))).toEqual(['a', 'b'])
  })

  it('ordem guardada com id inventado, repetido e faltando', () => {
    expect(ids(emOrdem(['b', 'inventado', 'b', 'x'], apps))).toEqual(['b', 'x', 'a', 'y'])
  })
})

describe('navegarNaGrade (7 itens em 3 colunas)', () => {
  it.each([
    ['ArrowRight', 0, 1], ['ArrowRight', 6, 0], ['ArrowLeft', 0, 6],
    ['ArrowDown', 1, 4], ['ArrowDown', 4, 6], ['ArrowDown', 6, 0],
    ['ArrowUp', 4, 1], ['ArrowUp', 0, 6], ['ArrowUp', 2, 6],
    ['Home', 5, 0], ['End', 1, 6]
  ])('%s em %i vai a %i', (tecla, atual, destino) => {
    expect(navegarNaGrade(tecla, atual, 7, 3)).toBe(destino)
  })

  it('outra tecla ou lista vazia não anda', () => {
    expect(navegarNaGrade('a', 0, 7, 3)).toBeNull()
    expect(navegarNaGrade('ArrowDown', 0, 0, 0)).toBeNull()
  })
})
